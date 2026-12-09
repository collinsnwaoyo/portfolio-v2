import { test, expect, type Page } from '@playwright/test';
import { waitForLoaderState, LoaderState, DOM_FLAG_SET, HeroReveal } from './helpers/state';

// Step 7 (Part 3): the loader is a precise port of the prototype's
// version B — every frame-change timestamp and the curtain/handover
// start are a contract, not a vibe, down to the specific millisecond
// values in MOTION_AUDIT's follow-up (first frame at 150ms, one every
// 300ms, handover at 2500ms — seven frames, case-studies branch —
// 1100ms curtain duration). Measured relative
// to the loader's own first observed milestone rather than to page
// navigation: hydration time varies run to run (dev server, CI machine,
// throttling), but the *choreography* between the loader's own
// milestones — each one scheduled off the same internal setTimeout
// clock inside Loader.tsx's run() — does not, and that internal
// choreography is what's actually being specified here.
//
// Instrumented via an addInitScript MutationObserver installed before
// navigation even starts, so no attribute/class change can be missed —
// watching the loader window's child slide elements for the `on` class
// (a frame becoming visible) and <html> for data-handover/data-loader.

type LogEntry = { t: number; label: string };
type HandoffSample = { t: number; curtainBottom: number | null; kickerTy: number | null; kickerHeight: number | null };
type FlipSample = { t: number; dist: number };

declare global {
  interface Window {
    __t0: number;
    __loaderLog: LogEntry[];
    __handoffLog: HandoffSample[];
    __flipLog: FlipSample[];
  }
}

async function traceLoader(page: Page) {
  await page.addInitScript(() => {
    window.__t0 = performance.now();
    window.__loaderLog = [];
    const rec = (label: string) => window.__loaderLog.push({ t: Math.round(performance.now() - window.__t0), label });

    const attachHtml = () => {
      const html = document.documentElement;
      const mo = new MutationObserver((muts) => {
        for (const m of muts) rec(`${m.attributeName}=${html.getAttribute(m.attributeName!)}`);
      });
      mo.observe(html, { attributes: true, attributeFilter: ['data-loader', 'data-handover'] });
    };
    if (document.documentElement) attachHtml();
    else document.addEventListener('DOMContentLoaded', attachHtml);

    const tryAttachWin = () => {
      const win = document.querySelector('[class*="win"]:not([class*="window"])');
      if (!win || win.children.length === 0) {
        requestAnimationFrame(tryAttachWin);
        return;
      }
      const mo = new MutationObserver((muts) => {
        for (const m of muts) {
          if (m.type === 'attributes' && m.attributeName === 'class') {
            const target = m.target as Element;
            const isOn = target.className.split(' ').some((c) => c.endsWith('_on'));
            if (isOn) {
              const idx = Array.from(win.children).indexOf(target);
              rec(`frame[${idx}]-on`);
            }
          }
        }
      });
      Array.from(win.children).forEach((child) => mo.observe(child, { attributes: true, attributeFilter: ['class'] }));
    };
    requestAnimationFrame(tryAttachWin);
  });
}

function entry(log: LogEntry[], label: string): LogEntry | undefined {
  return log.find((e) => e.label === label);
}

test.describe('Step 7: loader sequence timing', () => {
  test('frames land ~300ms apart, first 150ms after the loader starts, handover at 2500ms', async ({ page }) => {
    test.setTimeout(30_000);
    await traceLoader(page);
    await page.goto('./?intro');
    await waitForLoaderState(page, LoaderState.Done, 10_000);

    const log = await page.evaluate(() => window.__loaderLog);

    const frameTimes = [0, 1, 2, 3, 4, 5, 6].map((i) => entry(log, `frame[${i}]-on`)?.t);
    frameTimes.forEach((t, i) => expect(t, `frame[${i}] was never shown — log: ${JSON.stringify(log)}`).toBeDefined());

    // Consecutive frames are 300ms apart, ±50ms.
    for (let i = 1; i < frameTimes.length; i++) {
      const gap = frameTimes[i]! - frameTimes[i - 1]!;
      expect(gap, `frame[${i}] - frame[${i - 1}] gap was ${gap}ms, expected ~300ms`).toBeGreaterThan(250);
      expect(gap, `frame[${i}] - frame[${i - 1}] gap was ${gap}ms, expected ~300ms`).toBeLessThan(350);
    }

    // frame[0] fires 150ms after run() itself starts — back out run()'s
    // own start time from it, since that's not independently observable.
    const runStart = frameTimes[0]! - 150;

    const handoverAt = entry(log, `data-handover=${DOM_FLAG_SET}`)?.t;
    expect(handoverAt, `data-handover=${DOM_FLAG_SET} was never recorded — log: ${JSON.stringify(log)}`).toBeDefined();

    // end = 150 + 7*300 + 250 = 2500ms after run() starts (seven frames —
    // six project screens plus the portrait — not the original five).
    const expectedHandover = runStart + 2500;
    expect(
      Math.abs(handoverAt! - expectedHandover),
      `handover fired ${handoverAt}ms after run() start, expected ~2500ms (±50ms)`
    ).toBeLessThan(50);
  });

  // Replaces an earlier test of the same name's spirit ("GSAP is
  // signalled to load during the portrait hold, strictly before the
  // handover starts") — that signal (data-motion-go, fired at end-250)
  // is gone. motion/engine.ts's loadMotion() gates the import on the
  // handover actually starting (data-handover), not the loader's full
  // end: a stricter version of this test (wait for data-loader='done')
  // was tried and reverted along with the gate it was checking — it
  // measured no benefit to the loader's own frame budget, while leaving
  // every scroll-reveal, the disc row's entrance, and parallax
  // unrevealed for the whole ~3.8-4.8s a non-skipped loader plays for
  // (confirmed via disc-reveal-reliability.spec.ts failing 60/60 — see
  // KNOWN_ISSUES.md #3). Confirmed via window.__gsapImportStartedAt (set
  // right before the import() call fires), not a network-request URL
  // match — Turbopack names chunks by content hash (e.g.
  // "310vm2bl3xxpt.js"), never "gsap", so a test can't tell which
  // request was GSAP from its URL.
  test('the GSAP import never starts before the loader handover begins', async ({ page }) => {
    test.setTimeout(30_000);
    // handoverAt is sampled from inside the page itself, via a
    // MutationObserver installed before navigation — not by waiting for
    // data-handover via Playwright's own page.waitForFunction and then
    // round-tripping a separate page.evaluate() for performance.now().
    // Found necessary once the loader became independent of hydration
    // (Part 3, architectural follow-up): the handover now fires so early
    // that Playwright's own polling can still be spinning up when it
    // happens, observing it a few ms late — which inflates handoverAt by
    // exactly that much and eats into the 50ms slack below (the same
    // observation-race the mask-currentTime test above hit, just smaller
    // in magnitude since this margin is 50ms wide rather than the whole
    // budget). Sampling inside the page removes the race entirely.
    await page.addInitScript((flagSet) => {
      const attach = () => {
        const html = document.documentElement;
        const mo = new MutationObserver(() => {
          if (html.dataset.handover === flagSet) {
            mo.disconnect();
            (window as unknown as { __handoverAt?: number }).__handoverAt = performance.now();
          }
        });
        mo.observe(html, { attributes: true, attributeFilter: ['data-handover'] });
      };
      if (document.documentElement) attach();
      else document.addEventListener('DOMContentLoaded', attach);
    }, DOM_FLAG_SET);

    await page.goto('./?intro');
    await page.waitForFunction((flagSet) => document.documentElement.dataset.handover === flagSet, DOM_FLAG_SET, {
      timeout: 10_000,
    });
    await waitForLoaderState(page, LoaderState.Done, 10_000);
    // Give the idle-scheduled import a real window to actually fire.
    await page.waitForFunction(() => document.documentElement.dataset.gsapLoaded === '1', { timeout: 8_000 });

    const { handoverAt, importStartedAt } = await page.evaluate(() => {
      const w = window as unknown as { __handoverAt?: number; __gsapImportStartedAt?: number };
      return { handoverAt: w.__handoverAt, importStartedAt: w.__gsapImportStartedAt };
    });
    expect(handoverAt, 'handover was never observed').not.toBeUndefined();
    expect(importStartedAt, 'GSAP import never started at all').not.toBeUndefined();
    expect(
      importStartedAt!,
      `the GSAP import started ${handoverAt! - importStartedAt!}ms before the handover even began — it must wait for at least that`
    ).toBeGreaterThanOrEqual(handoverAt! - 50); // 50ms slack for IPC/event-loop ordering, not a real early start
  });

  test('the curtain starts lifting right as the handover begins and takes ~1100ms', async ({ page }) => {
    test.setTimeout(30_000);
    await page.goto('./?intro');
    await page.waitForFunction((flagSet) => document.documentElement.dataset.handover === flagSet, DOM_FLAG_SET, {
      timeout: 10_000,
    });

    const curtain = page.locator('[class*="curtain"]');
    const startBox = await curtain.boundingBox();
    // Just started lifting — within a few px of fully down (y=0), not
    // mid-flight and not still at rest.
    expect(startBox, 'curtain element not found').not.toBeNull();
    expect(Math.abs(startBox!.y)).toBeLessThan(40);

    const t0 = await page.evaluate(() => performance.now());
    await page.waitForFunction(
      () => {
        const el = document.querySelector('[class*="curtain"]') as HTMLElement | null;
        return !!el && el.getBoundingClientRect().bottom <= 2;
      },
      { timeout: 3000 }
    );
    const t1 = await page.evaluate(() => performance.now());
    const duration = t1 - t0;
    expect(duration, `curtain lift took ${duration}ms, expected ~1100ms (±150ms)`).toBeGreaterThan(950);
    expect(duration, `curtain lift took ${duration}ms, expected ~1100ms (±150ms)`).toBeLessThan(1250);
  });

  // Found via frame-by-frame analysis of a recording: the SSR cobalt
  // overlay (app/layout.tsx — only hidden at data-loader='done') used to
  // sit on top of the curtain for the whole sequence, so everything
  // below — the curtain lift, the FLIP, the hero reveal — played
  // invisibly underneath it, and the viewer only ever saw a hard cut
  // from solid blue straight to the finished hero the instant it lifted.
  // Fixed with a 'running' hand-off (one rAF after Loader.tsx mounts);
  // this proves the handover is now genuinely continuous on screen, not
  // just correct in the DOM.
  test('the handover is visually continuous: the curtain lifts smoothly, never a single-frame jump to the finished hero', async ({
    page,
  }) => {
    test.setTimeout(30_000);
    await page.addInitScript(
      (args) => {
      const { flagSet, kickerAttr } = args;
      window.__handoffLog = [];
      const sampleFor = (ms: number) => {
        const t0 = performance.now();
        const tick = () => {
          const curtain = document.querySelector('[class*="curtain"]') as HTMLElement | null;
          const kicker = document.querySelector(`[data-reveal="${kickerAttr}"]`) as HTMLElement | null;
          const curtainBottom = curtain ? curtain.getBoundingClientRect().bottom : null;
          let kickerTy: number | null = null;
          let kickerHeight: number | null = null;
          if (kicker) {
            const m = getComputedStyle(kicker).transform.match(/matrix\(([^)]+)\)/);
            kickerTy = m ? parseFloat(m[1].split(',')[5]) : 0;
            kickerHeight = kicker.offsetHeight;
          }
          window.__handoffLog.push({ t: Math.round(performance.now() - t0), curtainBottom, kickerTy, kickerHeight });
          if (performance.now() - t0 < ms) setTimeout(tick, 50);
        };
        tick();
      };
      // document.documentElement can still be null at this very first,
      // pre-parse tick (addInitScript runs at document creation) — guard
      // with a DOMContentLoaded fallback, same as the other instrumented
      // specs in this file, or mo.observe(html, ...) throws on a null
      // target and silently kills the whole init script.
      const attach = () => {
        const html = document.documentElement;
        const mo = new MutationObserver(() => {
          if (html.dataset.handover === flagSet) {
            mo.disconnect();
            sampleFor(1250);
          }
        });
        mo.observe(html, { attributes: true, attributeFilter: ['data-handover'] });
      };
      if (document.documentElement) attach();
      else document.addEventListener('DOMContentLoaded', attach);
      },
      { flagSet: DOM_FLAG_SET, kickerAttr: HeroReveal.Kicker }
    );

    await page.goto('./?intro');
    await waitForLoaderState(page, LoaderState.Done, 10_000);
    await page.waitForTimeout(100);

    const log = await page.evaluate(() => window.__handoffLog);
    expect(log.length, `too few samples captured — log: ${JSON.stringify(log)}`).toBeGreaterThan(15);

    const bottoms = log.map((s) => s.curtainBottom).filter((b): b is number => b !== null);
    expect(bottoms.length, 'curtain element never found during the handover').toBeGreaterThan(15);

    // Continuous and monotonic (allowing a couple of px of sub-pixel
    // jitter): every sample's bottom edge is at or above the next one —
    // it only ever moves up, never jumps back down, and never — the bug
    // this test exists for — leaps straight from full height to ~0 in a
    // single 50ms tick.
    let maxSingleStepJump = 0;
    for (let i = 1; i < bottoms.length; i++) {
      expect(bottoms[i], `curtain bottom moved down (${bottoms[i - 1]} -> ${bottoms[i]}) at sample ${i}`).toBeLessThanOrEqual(bottoms[i - 1] + 2);
      maxSingleStepJump = Math.max(maxSingleStepJump, bottoms[i - 1] - bottoms[i]);
    }
    const totalTravel = bottoms[0] - bottoms[bottoms.length - 1];
    expect(totalTravel, `curtain barely moved across the whole window (${totalTravel}px) — log: ${JSON.stringify(log)}`).toBeGreaterThan(300);
    // No single 50ms tick accounts for more than half the total travel —
    // a real animation, not one frame of "still full" then one frame of
    // "already gone".
    expect(maxSingleStepJump, `one 50ms tick moved the curtain ${maxSingleStepJump}px of ${totalTravel}px total — looks like a jump, not a lift`).toBeLessThan(totalTravel * 0.5);

    // ~3200ms absolute = ~700ms after the handover starts (curtain lines
    // up with "at 2500ms the blue lifts") — the hero kicker (starts at
    // handover+560ms, 1000ms duration) should be mid-rise: partway
    // between its fully-hidden start and fully-settled end, not at
    // either extreme.
    const midRise = log.reduce((closest, s) =>
      Math.abs(s.t - 700) < Math.abs(closest.t - 700) ? s : closest
    );
    expect(midRise.kickerTy, `no kicker transform sample near t=700ms — log: ${JSON.stringify(log)}`).not.toBeNull();
    expect(midRise.kickerHeight, `no kicker height captured — log: ${JSON.stringify(log)}`).not.toBeNull();
    // The hidden start is translateY(110%) of the kicker's own height —
    // "mid-rise" means genuinely between that and 0, not at either end.
    const fullyHidden = midRise.kickerHeight! * 1.1;
    expect(
      midRise.kickerTy!,
      `kicker ty was ${midRise.kickerTy}px (of ${fullyHidden}px hidden) at t=${midRise.t}ms — expected mid-rise, not still at the start`
    ).toBeGreaterThan(fullyHidden * 0.05);
    expect(
      midRise.kickerTy!,
      `kicker ty was ${midRise.kickerTy}px (of ${fullyHidden}px hidden) at t=${midRise.t}ms — expected mid-rise, not already settled`
    ).toBeLessThan(fullyHidden * 0.95);
  });

  // Frame-analysis follow-up: found ~500ms of empty blue before the
  // window appeared (useLayoutEffect now starts run() in the same
  // commit as mount, before the first paint — no wasted frame), the
  // portrait read as holding far longer than the formal 550ms the
  // schedule gives it (HOP's own slow start, compounded by the FLIP's
  // old linear opacity fade making win visibly translucent well before
  // it had moved — fixed below, not here), and the FLIP itself read as
  // a fade rather than a flight (opacity decoupled from transform, now
  // holding at 1 for the first 70% of the 1100ms).
  // Sampled from inside the page itself via a MutationObserver installed
  // before navigation, not by waiting for data-loader via Playwright's
  // own page.waitForFunction and then round-tripping a separate
  // page.evaluate() — found necessary once the loader became independent
  // of hydration (Part 3, architectural follow-up): the 'running' flip
  // now happens so early (often within the first couple of frames of the
  // page's life, no longer waiting on React to hydrate first) that
  // Playwright's own polling infrastructure can still be spinning up
  // when it happens, observing it several frames late — every failure
  // this produced read suspiciously close to a multiple of ~16.7ms
  // (66.6, 83.3, 100ms), the signature of a late *observation*, not a
  // late animation. Sampling inside the page removes that race
  // entirely: the observer fires in the same microtask the attribute
  // changes in, synchronously reading the mask's own WAAPI currentTime
  // (its own clock, immune to how long anything downstream took) right
  // then.
  test('the window starts opening within 50ms of the loader taking over from the SSR overlay', async ({
    page,
  }) => {
    test.setTimeout(30_000);
    await page.addInitScript((runningState) => {
      const attach = () => {
        const html = document.documentElement;
        const mo = new MutationObserver(() => {
          if (html.dataset.loader === runningState) {
            mo.disconnect();
            const mask = document.querySelector('[class*="winMask"]') as HTMLElement | null;
            const anim = mask?.getAnimations()[0];
            (window as unknown as { __maskCurrentTimeAtRunning?: number | null }).__maskCurrentTimeAtRunning =
              anim ? (anim.currentTime as number) : null;
          }
        });
        mo.observe(html, { attributes: true, attributeFilter: ['data-loader'] });
      };
      if (document.documentElement) attach();
      else document.addEventListener('DOMContentLoaded', attach);
    }, LoaderState.Running);

    await page.goto('./?intro');
    await waitForLoaderState(page, LoaderState.Running, 10_000);

    const currentTime = await page.evaluate(
      () => (window as unknown as { __maskCurrentTimeAtRunning?: number | null }).__maskCurrentTimeAtRunning
    );

    // 'running' itself only fires one rAF after the mask has already
    // painted its open animation — so at the exact moment it fires, the
    // mask's own WAAPI currentTime should already read well under 50ms,
    // proving the open began at mount, not sometime after.
    expect(currentTime, 'mask has no running animation at data-loader="running"').not.toBeNull();
    expect(currentTime, `mask animation currentTime was ${currentTime}ms — expected well under 50ms`).not.toBeUndefined();
    expect(currentTime!, `mask animation currentTime was ${currentTime}ms — expected well under 50ms`).toBeLessThan(50);
  });

  test('the FLIP window centre moves toward the hero portrait centre during the handover', async ({ page }) => {
    test.setTimeout(30_000);
    await page.addInitScript((flagSet) => {
      window.__flipLog = [];
      const attach = () => {
        const html = document.documentElement;
        const mo = new MutationObserver(() => {
          if (html.dataset.handover === flagSet) {
            mo.disconnect();
            sample();
          }
        });
        mo.observe(html, { attributes: true, attributeFilter: ['data-handover'] });
      };
      if (document.documentElement) attach();
      else document.addEventListener('DOMContentLoaded', attach);

      function sample() {
        const heroPhoto = document.getElementById('hero-photo');
        const target = heroPhoto ? heroPhoto.getBoundingClientRect() : null;
        const targetCentre = target ? { x: target.left + target.width / 2, y: target.top + target.height / 2 } : null;
        const t0 = performance.now();
        const tick = () => {
          const win = document.querySelector('[class*="win"]:not([class*="window"])') as HTMLElement | null;
          const r = win ? win.getBoundingClientRect() : null;
          if (r && targetCentre) {
            const cx = r.left + r.width / 2;
            const cy = r.top + r.height / 2;
            const dist = Math.hypot(cx - targetCentre.x, cy - targetCentre.y);
            window.__flipLog.push({ t: Math.round(performance.now() - t0), dist: Math.round(dist) });
          }
          if (performance.now() - t0 < 850) setTimeout(tick, 50);
        };
        tick();
      }
    }, DOM_FLAG_SET);

    await page.goto('./?intro');
    await waitForLoaderState(page, LoaderState.Done, 10_000);
    await page.waitForTimeout(100);

    const log = await page.evaluate(() => window.__flipLog);
    expect(log.length, `too few FLIP samples captured — log: ${JSON.stringify(log)}`).toBeGreaterThan(10);

    // 2500ms (handover start) to 3300ms is the first 800ms of the FLIP's
    // own 1100ms, measured from data-handover=1 itself (t=0 here) — the
    // window's distance from the portrait's centre should have shrunk
    // meaningfully across it, not stayed flat or grown.
    const distAt0 = log[0].dist;
    const distAt800 = log[log.length - 1].dist;
    expect(
      distAt800,
      `window centre was ${distAt0}px from the portrait at handover start and ${distAt800}px by t=${log[log.length - 1].t}ms — expected real progress toward it`
    ).toBeLessThan(distAt0 * 0.5);
  });
});
