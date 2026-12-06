import { test, expect } from '@playwright/test';
import { waitForLoaderState, LoaderState, DiscAnim, discAnimSelector } from './helpers/state';

// Live-site bug, reproduced on production about 1 in 3 `?intro` loads:
// motion/engine.ts's idle() used requestIdleCallback with no timeout —
// on a busy page (the TV clip, the marquee) it can be starved
// indefinitely, so GSAP never loads at all. Every motion/index.tsx
// reveal (discs, the Case studies title and tiles) then stays hidden
// at its pre-paint CSS state forever, and ScrollTheme's crossfade never
// wires up either.
//
// Fixed two ways: idle() itself now bounds the wait to 300ms and starts
// immediately on the visitor's first scroll/wheel/touch/keydown
// (whichever comes first); and motion/failsafe.ts is an independent
// safety net that forces every reveal into its final, visible state (by
// removing the one `html.js` class every pre-paint hidden/ghost rule in
// globals.css is scoped under) and re-syncs ScrollTheme's theme from
// plain JS, if motion still hasn't initialised 2.5s after the loader
// reports done — or immediately, on a GSAP import that outright fails
// (a network error), rather than waiting out the full 2.5s.
//
// The two tests below force each of those failure paths directly
// (a starved idle callback with no interaction to rescue it; a GSAP
// chunk that never arrives) and assert the fail-safe — not the normal
// reveal path — is what saves the page. The 30-run reliability harness
// after them exercises the actual fix (eager-start on a real wheel
// scroll) under realistic, repeated conditions instead.

function caseStudiesTitle(page: import('@playwright/test').Page) {
  return page.locator('#case-studies [data-anim="title"]');
}

function caseStudiesTiles(page: import('@playwright/test').Page) {
  return page.locator('#case-studies [data-anim="tile"]');
}

async function expectEverythingRevealed(page: import('@playwright/test').Page, timeout: number) {
  await expect(caseStudiesTitle(page)).toHaveCSS('opacity', '1', { timeout });

  const tiles = caseStudiesTiles(page);
  const tileCount = await tiles.count();
  expect(tileCount, 'no case-study tiles found on the page').toBeGreaterThan(0);
  for (let i = 0; i < tileCount; i++) {
    await expect(tiles.nth(i)).not.toHaveCSS('clip-path', 'inset(0% 0% 100% 0%)', { timeout });
  }

  const discs = page.locator(discAnimSelector(DiscAnim.Disc));
  const discCount = await discs.count();
  expect(discCount, 'no discs found on the page').toBeGreaterThan(0);
  for (let i = 0; i < discCount; i++) {
    await expect(discs.nth(i)).toHaveCSS('opacity', '1', { timeout });
  }

  const htmlHasJsClass = await page.evaluate(() => document.documentElement.classList.contains('js'));
  expect(htmlHasJsClass, 'the fail-safe should have removed html.js').toBe(false);

  // Nothing scrolled in either test below, so the only "correct" theme
  // at rest is the Hero's own (Light/ink) — ScrollTheme's plain-JS
  // recomputeTheme(), re-run by the fail-safe, should land on exactly
  // that, not whatever it happened to be frozen at.
  const pageTheme = await page.evaluate(() => document.body.dataset.pageTheme);
  expect(pageTheme).toBe('ink');
}

test.describe('motion fail-safe: content never stays hidden because motion failed', () => {
  test('a starved requestIdleCallback still reveals everything within 3s', async ({ page }) => {
    await page.addInitScript(() => {
      // A page that's never genuinely idle (a busy TV clip, a scrolling
      // marquee, in production) — the callback this receives is simply
      // never called. Nothing in this test ever scrolls, types or
      // touches either, so idle()'s own eager-start listeners have
      // nothing to rescue it with — only the independent 2.5s watchdog
      // in motion/failsafe.ts can save this page.
      window.requestIdleCallback = () => 0;
    });
    await page.goto('./?intro');
    await waitForLoaderState(page, LoaderState.Done, 10_000);

    await expectEverythingRevealed(page, 3_000);
  });

  test('a GSAP chunk that fails to load still reveals everything', async ({ page }) => {
    // Turbopack names chunks by content hash, never literally "gsap"
    // (motion/engine.ts's own comment on this) — and matching by what's
    // inside a chunk isn't reliable either: a first attempt matched
    // page content for the literal string "ScrollTrigger" and ended up
    // ALSO blocking the eager chunk motion/engine.ts and
    // motion/failsafe.ts themselves ship in, because Turbopack's own
    // chunk-loading manifest records "gsap/ScrollTrigger" as a string
    // there too, to know which lazy chunk to fetch for it — blocking
    // the fail-safe mechanism along with the thing it's supposed to
    // recover from. Exact instead: let GSAP load for real once first,
    // then read back exactly which network request(s) started at or
    // after motion/engine.ts's own __gsapImportStartedAt marker, via
    // performance.getEntriesByType('resource') — the same in-page
    // performance.now() timeline the marker itself uses, so no
    // cross-process timing correlation is needed. Only those exact
    // URLs get blocked on the real, second load below.
    await page.goto('./?intro');
    await waitForLoaderState(page, LoaderState.Done, 10_000);
    await page.waitForFunction(() => document.documentElement.dataset.gsapLoaded === '1', { timeout: 10_000 });
    const gsapChunkUrls = await page.evaluate(() => {
      const startedAt = (window as unknown as { __gsapImportStartedAt?: number }).__gsapImportStartedAt;
      if (startedAt == null) return [];
      return performance
        .getEntriesByType('resource')
        .filter((e) => e.startTime >= startedAt - 5 && /\.js(\?|$)/.test(e.name))
        .map((e) => e.name);
    });
    expect(gsapChunkUrls.length, 'could not identify the real GSAP chunk request(s) for this build').toBeGreaterThan(0);

    const failedUrls = new Set<string>();
    const consoleWarnings: string[] = [];
    page.on('requestfailed', (req) => {
      // The chunk-loading runtime retries a failed dynamic-import
      // request at least once before giving up, so the same URL can
      // fail more than once — a Set counts distinct URLs, not events.
      if (gsapChunkUrls.includes(req.url())) failedUrls.add(req.url());
    });
    page.on('console', (msg) => {
      if (msg.type() === 'warning') consoleWarnings.push(msg.text());
    });

    await page.route('**/*', async (route) => {
      if (gsapChunkUrls.includes(route.request().url())) {
        await route.abort('failed');
        return;
      }
      await route.continue();
    });
    await page.goto('./?intro');
    await waitForLoaderState(page, LoaderState.Done, 10_000);

    // The import rejecting triggers motion/failsafe.ts's recovery
    // immediately (engine.ts's own .catch()), not after the full 2.5s
    // watchdog window — some margin over that regardless.
    await expectEverythingRevealed(page, 5_000);

    // Proof this is the actual GSAP-import-failed path, not just
    // content happening to look fine for some other reason (or the
    // unrelated 2.5s watchdog coincidentally also having elapsed by
    // now): every one of the identified chunk requests genuinely
    // failed at the network level, the import itself never completed
    // (gsapLoaded never becomes '1', regardless of how long we wait),
    // and the fail-safe's own console warning names the real reason.
    expect(failedUrls.size, 'the identified GSAP chunk request(s) should have failed at the network level').toBe(
      gsapChunkUrls.length
    );
    const gsapLoaded = await page.evaluate(() => document.documentElement.dataset.gsapLoaded);
    expect(gsapLoaded, 'the GSAP import must never have actually completed').toBeUndefined();
    expect(
      consoleWarnings.some((w) => w.includes('GSAP import failed')),
      `expected a "GSAP import failed" fail-safe warning; saw: ${JSON.stringify(consoleWarnings)}`
    ).toBe(true);
  });
});

// Step 7/8's eager-start fix itself (not the fail-safe above): a real
// `?intro` load, a real wheel scroll starting at exactly 4.5s — by
// which point every prior run found the loader already done — must
// reliably get GSAP loaded and every reveal wired up, every time, not
// just when the browser happens to have an idle slice free. 30 cold
// loads, same reasoning and shape as disc-reveal-reliability.spec.ts:
// a single bad run is reported on its own, not just "the suite failed."
const RELIABILITY_RUNS = 30;

test.describe('motion fail-safe: 30x ?intro with a wheel scroll at 4.5s, at 4x CPU throttle', () => {
  for (let run = 0; run < RELIABILITY_RUNS; run++) {
    test(`run ${run + 1}/${RELIABILITY_RUNS}`, async ({ page, context }) => {
      test.setTimeout(45_000);
      // 4x CPU throttle alone (confirmed empirically: 30/30 passed
      // against the pre-fix engine.ts too, proving this alone does not
      // reproduce the bug) just makes everything uniformly slower —
      // the browser can still find a genuine gap to run an idle
      // callback in, it just takes longer in wall-clock terms to reach
      // one. A rAF-chained busy loop and a zero-delay setTimeout chain
      // (also tried, also empirically confirmed insufficient: two more
      // clean 30/30s against pre-fix) still leave the scheduler room —
      // setTimeout(fn, 0) is spec-clamped to ~4ms once nested a few
      // levels deep, and that clamp turned out to be enough of a gap
      // for Chromium to still slot a no-timeout idle callback into.
      // MessageChannel's postMessage has no such clamp (the same
      // technique task schedulers use specifically because it starves
      // lower-priority work) — this is the first thing that actually,
      // reliably keeps the task queue from ever genuinely emptying.
      await page.addInitScript(() => {
        const channel = new MessageChannel();
        function keepBusy() {
          const start = performance.now();
          while (performance.now() - start < 12) {
            /* busy */
          }
          channel.port2.postMessage(null);
        }
        channel.port1.onmessage = keepBusy;
        channel.port2.postMessage(null);
      });

      const client = await context.newCDPSession(page);
      await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });

      await page.goto('./?intro');
      await page.waitForTimeout(4_500);

      // A real wheel scroll, not window.scrollTo — far enough, over
      // enough steps, to carry past both MyWork's disc row and the
      // Case studies grid, exactly like a visitor scrolling down.
      for (let i = 0; i < 20; i++) {
        await page.mouse.wheel(0, 250);
        await page.waitForTimeout(50);
      }

      // Generous margins (6s, not 3s) — everything, including GSAP's
      // own parsing, genuinely takes longer at 4x CPU throttle; this is
      // checking the eager-start fix actually gets GSAP loaded at all,
      // not re-asserting a tight timing budget.
      await expect(caseStudiesTitle(page)).toHaveCSS('opacity', '1', { timeout: 10_000 });

      const tiles = caseStudiesTiles(page);
      const tileCount = await tiles.count();
      expect(tileCount, 'no case-study tiles found on the page').toBeGreaterThan(0);
      for (let i = 0; i < tileCount; i++) {
        await expect(tiles.nth(i)).not.toHaveCSS('clip-path', 'inset(0% 0% 100% 0%)', { timeout: 10_000 });
      }

      const discs = page.locator(discAnimSelector(DiscAnim.Disc));
      const discCount = await discs.count();
      expect(discCount, 'no discs found on the page').toBeGreaterThan(0);
      for (let i = 0; i < discCount; i++) {
        await expect(discs.nth(i)).toHaveCSS('opacity', '1', { timeout: 10_000 });
      }
    });
  }
});
