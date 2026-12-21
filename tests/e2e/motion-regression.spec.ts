import { test, expect, type Page } from '@playwright/test';
import { LoaderState, PageTheme, DiscAnim } from './helpers/state';

// Part 2 of the motion audit: encodes every behaviour agreed in the audit
// (MOTION_AUDIT.md) as a Playwright test. Run at 1440x900 and 390x844 via
// playwright.config.ts's desktop-1440 / mobile-390 projects. These are a
// report, not yet a deploy gate — see check.mjs for that wiring, which is
// Part 3's job, not this file's.

// Resolves once `read()` (run in the page, once per frame) has returned the
// same value for 12 frames in a row. A real settle signal for scroll and
// entrance motion, in place of a fixed sleep.
async function waitUntilStill(page: Page, read: () => string) {
  await page.evaluate(
    ([src]) =>
      new Promise<void>((resolve) => {
        const fn = new Function(`return (${src})`)() as () => string;
        let last = fn();
        let still = 0;
        const tick = () => {
          const v = fn();
          still = v === last ? still + 1 : 0;
          last = v;
          if (still >= 12) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    [read.toString()],
  );
}

function isDesktop(page: Page) {
  const vp = page.viewportSize();
  return !!vp && vp.width > 640;
}

type LoaderOverlayState = {
  loaderState?: string;
  overlayExists: boolean;
  position?: string;
  inset: string | null;
  zIndex?: string;
  bg?: string;
  display?: string;
};

// ---- 1. Loader shows nothing of the page on frame one ----

test('loader overlay structurally covers the whole page before data-loader flips to done', async ({
  page,
  context,
}) => {
  await context.clearCookies();

  // Everything this test checks is captured from inside the page, at the
  // earliest possible animation frame — not by waiting for page.goto to
  // return and then round-tripping a page.evaluate() to read it live.
  // Found necessary once the loader became independent of hydration
  // (Part 3, architectural follow-up): loaderDriver.ts's own rAF now
  // flips data-loader to 'running' within about one frame of the parser
  // reaching it, well before the head script's own setting of 'pending'
  // — fast enough that Playwright's own goto()+evaluate() round trip
  // (two separate CDP round trips, not free even with nothing else
  // running) can lose the race and observe 'running' already, 10/30
  // times in true isolation, not contention.
  //
  // This addInitScript is guaranteed to run before any script the page
  // itself contains (Playwright's own contract for addInitScript), so a
  // requestAnimationFrame registered here queues strictly before
  // loaderDriver's own — rAF callbacks always fire in registration
  // order — guaranteeing this one's callback runs first, while
  // data-loader is still whatever the head script set it to initially,
  // and well after #loader-overlay itself has been parsed (it's the
  // very first element in <body>, long before loaderDriver's own
  // <script> tag further down).
  await page.addInitScript(() => {
    requestAnimationFrame(() => {
      const overlay = document.getElementById('loader-overlay');
      const cs = overlay ? getComputedStyle(overlay) : null;
      (window as unknown as { __loaderOverlayState?: unknown }).__loaderOverlayState = {
        loaderState: document.documentElement.dataset.loader,
        overlayExists: !!overlay,
        position: cs?.position,
        inset: cs ? `${cs.top} ${cs.right} ${cs.bottom} ${cs.left}` : null,
        zIndex: cs?.zIndex,
        bg: cs?.backgroundColor,
        display: cs?.display,
      };
    });
  });

  await page.goto('./', { waitUntil: 'commit' });
  await page.waitForFunction(
    () => (window as unknown as { __loaderOverlayState?: unknown }).__loaderOverlayState !== undefined,
    { timeout: 2000 }
  );

  const state = await page.evaluate(
    () => (window as unknown as { __loaderOverlayState?: unknown }).__loaderOverlayState as LoaderOverlayState
  );

  // Fresh visitor: nothing played yet, loader is pending.
  expect(state.loaderState).toBe(LoaderState.Pending);
  expect(state.overlayExists).toBe(true);
  expect(state.display).not.toBe('none');
  expect(state.position).toBe('fixed');
  expect(state.inset).toBe('0px 0px 0px 0px');
  expect(Number(state.zIndex)).toBeGreaterThanOrEqual(500);
  // Opaque — alpha channel of rgba(...) must be 1, never translucent.
  expect(state.bg).toMatch(/rgba?\(.*\)/);
  const alphaMatch = state.bg?.match(/rgba?\([^)]*,\s*([\d.]+)\)/);
  const alpha = alphaMatch ? Number(alphaMatch[1]) : 1; // rgb() with no alpha term = opaque
  expect(alpha).toBeGreaterThanOrEqual(1);
});

// ---- 2. Reload lands at top ----

test('reloading a scrolled page lands back at scrollY 0', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

  await page.reload();
  await page.waitForLoadState('load');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

// ---- 3. #case-studies and back-from-case-study land on the grid, dark theme ----

test('a direct #case-studies load lands on the grid with the dark theme applied', async ({ page }) => {
  await page.goto('./#case-studies');
  await page.waitForTimeout(300);

  // The grid section is taller than the viewport, so a correct landing
  // (scrolled exactly to its top) still only shows a fraction of the whole
  // section — check the top edge is at the top of the viewport, not an
  // intersection-ratio of the entire (tall) element.
  const box = await page.locator('#case-studies').boundingBox();
  expect(box).not.toBeNull();
  if (box) expect(box.y).toBeGreaterThan(-40);
  if (box) expect(box.y).toBeLessThan(150);

  const theme = await page.evaluate(() => document.body.dataset.pageTheme);
  expect(theme).toBe(PageTheme.Paper); // dark section => light (paper) text on body
});

test('browser back from a case study returns to the grid with the dark theme applied', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#case-studies').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);

  const nestwellLink = page.locator('#case-studies').getByRole('link', { name: /Nestwell/ }).first();
  // Bring the link into view and let it stop moving before the click. The
  // tiles animate in as they arrive, so on a slower machine Playwright's own
  // pre-click scroll caught the link mid-entrance and the scroll position
  // saved for the return trip landed a few hundred px away from run to run.
  await nestwellLink.scrollIntoViewIfNeeded();
  await waitUntilStill(page, () => {
    const el = [...document.querySelectorAll('#case-studies a')].find((a) => /Nestwell/.test(a.textContent || ''));
    return el ? `${Math.round(el.getBoundingClientRect().top * 10)}|${Math.round(window.scrollY)}` : '';
  });
  const yBeforeClick = await page.evaluate(() => window.scrollY);
  await nestwellLink.click();
  await expect(page).toHaveURL(/\/work\/nestwell\/?$/);

  await page.goBack();
  // Wait for the restore itself (the page leaves the top) and for scroll to
  // stop, rather than a fixed 400ms that a slow runner can miss. A restore
  // that never happens still fails here, by timeout.
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 8000 }).toBeGreaterThan(0);
  await waitUntilStill(page, () => String(Math.round(window.scrollY)));

  // The restore has to put the page back where the click left it. The click
  // position is now a settled one (see above), so this is compared directly
  // against it, which is tighter than the absolute band this used to assert:
  // that band tracked wherever Playwright's pre-click scroll happened to
  // land, which moved with the tiles' entrance animation and the runner's
  // speed. A restore that does not happen leaves the grid roughly 1900px
  // below the viewport top and fails both checks.
  const yAfter = await page.evaluate(() => window.scrollY);
  expect(Math.abs(yAfter - yBeforeClick)).toBeLessThanOrEqual(120);
  const box = await page.locator('#case-studies').boundingBox();
  expect(box).not.toBeNull();
  if (box) expect(box.y).toBeLessThan(500);
  const theme = await page.evaluate(() => document.body.dataset.pageTheme);
  expect(theme).toBe(PageTheme.Paper);
});

// ---- 4. The first screen genuinely cuts through "My work." ----

test('the "My work." heading straddles the first-screen fold, not just peeking above it', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  const heading = page.locator('#work').getByText('My work.');
  const box = await heading.boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport).toBeTruthy();
  if (box && viewport) {
    // Top above the fold, bottom below it: the fold runs through the glyphs.
    expect(box.y).toBeLessThan(viewport.height);
    expect(box.y + box.height).toBeGreaterThan(viewport.height - 40);
  }
});

// ---- 5. Non-heading reveal targets are hidden until they scroll into view ----

test('below-the-fold body/card/disc/tile/row reveal targets are not visible at first paint', async ({ page }) => {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(50); // after the blocking head script runs, before any scroll

  const offenders = await page.evaluate((discAttrs) => {
    const vh = window.innerHeight;
    const selectors = [
      '[data-anim="body"]',
      '[data-anim="card"]',
      `[data-anim="${discAttrs.disc}"]`,
      `[data-anim="${discAttrs.outcome}"]`,
      '[data-reveal="image"]',
    ];
    const bad: string[] = [];
    document.querySelectorAll<HTMLElement>(selectors.join(',')).forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh) return; // above the fold at load: legitimately not a scroll reveal
      const cs = getComputedStyle(el);
      const opacity = Number(cs.opacity);
      const hidden = opacity < 0.05 || cs.clipPath.includes('100%');
      if (!hidden) bad.push(`${el.tagName}.${el.className} opacity=${opacity} clip-path=${cs.clipPath}`);
    });
    return bad;
  }, { disc: DiscAnim.Disc, outcome: DiscAnim.Outcome });

  expect(offenders).toEqual([]);
});

// ---- 6. Discs never vanish, spin only while playing, never rotate backwards ----
// Moved to its own file, tests/e2e/disc-spin.spec.ts, and into the serial
// motion gate (interaction-polish stabilisation pass): --repeat-each=30
// under the default parallel scheduler reproduced this failing 20/30
// times — confirmed by a clean 30/30 in true isolation (workers=1, no
// other test running) that it's contention, not a real backward jump in
// the spin itself, the same character as every other timing-sensitive
// test already moved here this session.

// ---- 7. Unmute is under 150ms with no restart ----
// Moved to its own file, tests/e2e/unmute-latency.spec.ts, and into the
// serial motion gate (regression-safety request #1): check:motion's
// --repeat-each=10 caught this failing 2/10 times here, under the same
// multi-worker contention as every other sub-150ms budget in this
// pass — confirmed by a clean 10/10 once run alone.

// ---- 8. Grid hover ring is complete, and the cover responds to hover ----
// Moved to its own file, tests/e2e/grid-cover-hover-transform.spec.ts, and
// into the serial motion gate: --repeat-each=10 under the default
// parallel scheduler reproduced this failing on both desktop-1440 and
// mobile-390 (10/20 runs) — confirmed by a clean run in isolation, the
// same contention character as every other test already moved here.

// ---- 10. No href="#" anywhere in the hydrated DOM ----

test('no live page contains a dead href="#" anchor', async ({ page }) => {
  for (const route of ['./', './work/nestwell/']) {
    await page.goto(route);
    await page.waitForTimeout(300);
    const count = await page.locator('a[href="#"]').count();
    expect(count, `${route} has a dead href="#"`).toBe(0);
  }
});

// ---- 11. No dead tiles in the Everything grid ----

test('every grid tile either opens a real case study or a reachable contact link, never a no-op', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#case-studies').scrollIntoViewIfNeeded();

  const links = page.locator('#case-studies li a');
  const count = await links.count();
  expect(count).toBeGreaterThan(0);

  const hrefs = await links.evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).getAttribute('href')));
  for (const href of hrefs) {
    expect(href).not.toBeNull();
    expect(href).not.toBe('#');
    expect(href === '/portfolio-v2/#contact' || /^\/portfolio-v2\/work\/[a-z0-9-]+\/?$/.test(href ?? '')).toBe(true);
  }

  // Spot-check that a real case-study link actually resolves (not a 404).
  const realLink = links.filter({ hasText: /./ }).first();
  const href = await page.locator('#case-studies li a[href*="/work/"]').first().getAttribute('href');
  if (href) {
    const response = await page.request.get(new URL(href, page.url()).toString());
    expect(response.status(), href).toBeLessThan(400);
  }
  void realLink;
});

// ---- 13. Every heading/label/title is hidden pre-paint and revealed exactly once ----

test('section titles and labels do not flash in their final state before their own reveal', async ({ page }) => {
  // This encodes MOTION_AUDIT.md §4's finding: [data-anim="title"|"label"]
  // (and Contact's/case-study's bespoke titles) have no CSS pre-paint hide,
  // only a gsap.set() that runs long after first paint — expected to FAIL
  // today, and to pass once Part 3 gives them the same CSS-gated hidden
  // state the body/card/disc/tile/row targets already have.
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(80);

  const offenders = await page.evaluate(() => {
    const vh = window.innerHeight;
    const bad: string[] = [];
    document.querySelectorAll<HTMLElement>('[data-anim="title"], [data-anim="label"]').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh) return; // first screen: not a scroll reveal
      const cs = getComputedStyle(el);
      // Hidden means: not fully opaque in its final resting transform, OR
      // the text itself isn't the plain final-state text node any more
      // (SplitText has wrapped it into lines already in their hidden spot).
      const looksFinal = Number(cs.opacity) >= 0.95 && cs.transform === 'none';
      if (looksFinal) bad.push(`${el.tagName}#${el.id || ''}.${el.className}: "${el.textContent?.trim().slice(0, 40)}"`);
    });
    return bad;
  });

  expect(offenders).toEqual([]);
});

test('Contact\'s "Let\'s build." title does not flash before its char reveal', async ({ page }) => {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(80);
  const visibleBeforeReveal = await page.evaluate(() => {
    const el = document.getElementById('contact-heading');
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight) return null; // irrelevant if already on first screen
    return Number(getComputedStyle(el).opacity) >= 0.95;
  });
  if (visibleBeforeReveal !== null) expect(visibleBeforeReveal).toBe(false);
});

test('the case-study title is simply visible, not run through the scroll-reveal pipeline', async ({ page }) => {
  // The case-study h1 sits in the first screen — Part 3, Step 3 deliberately
  // excludes it from motion/'s data-anim="title" scroll-reveal (unlike
  // every other title/label on the site, it has no data-anim attribute at
  // all), so it just renders in its final state immediately, matching
  // "gets its final state... never as a scroll reveal."
  await page.goto('./work/nestwell/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(80);
  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toBeVisible();
  const hasDataAnim = await h1.evaluate((el) => el.hasAttribute('data-anim'));
  expect(hasDataAnim).toBe(false);
  expect(await h1.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

// ---- 14. Discs stay present and visible through any scroll, including back up ----

test('desktop discs stay opacity 1 after their reveal, scrolling down and back up', async ({ page }) => {
  test.skip(!isDesktop(page), 'desktop disc row only');
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#work').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);

  const discImgs = page.locator('#work [class*="discStage"] img');
  const n = await discImgs.count();
  expect(n).toBeGreaterThan(0);

  async function allOpaque() {
    const opacities = await discImgs.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    return opacities.every((o) => Number(o) === 1);
  }

  expect(await allOpaque()).toBe(true);

  await page.locator('#case-studies').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.locator('#work').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);

  expect(await allOpaque()).toBe(true);
});
