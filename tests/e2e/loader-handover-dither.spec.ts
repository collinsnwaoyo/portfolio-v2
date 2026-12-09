import { test, expect, type Page } from '@playwright/test';
import { waitForLoaderState, LoaderState, DOM_FLAG_SET } from './helpers/state';

// Step 9 (Part 3), ported from docs/prototypes/handover-dither-prototype.html:
// the loader window is square so the handover FLIP is a single uniform
// scale (never scaleX/scaleY separately — a non-square window flying
// into a square portrait would otherwise visibly stretch), the window
// and the hero portrait are never both visible at once (a hard swap at
// landing, no crossfade), and the landed portrait settles from a photo
// into a 1-bit Atkinson dither over motion/dither.ts's own canvas.

type HandoverSample = { t: number; winTransform: string | null; winVisible: boolean; heroVisible: boolean };

declare global {
  interface Window {
    __handoverSamples: HandoverSample[];
    __t0: number;
    __handoverAt?: number;
  }
}

async function instrumentHandover(page: Page) {
  await page.addInitScript((flagSet) => {
    window.__handoverSamples = [];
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
      const t0 = performance.now();
      const tick = () => {
        const win = document.querySelector('[class*="win"]:not([class*="window"])') as HTMLElement | null;
        const heroPhoto = document.getElementById('hero-photo');
        const winCs = win ? getComputedStyle(win) : null;
        const heroCs = heroPhoto ? getComputedStyle(heroPhoto) : null;
        window.__handoverSamples.push({
          t: Math.round(performance.now() - t0),
          winTransform: winCs ? winCs.transform : null,
          winVisible: winCs ? winCs.display !== 'none' && parseFloat(winCs.opacity) > 0.05 : false,
          heroVisible: heroCs ? heroCs.display !== 'none' && parseFloat(heroCs.opacity) > 0.05 : false,
        });
        if (performance.now() - t0 < 1300) setTimeout(tick, 20);
      };
      tick();
    }
  }, DOM_FLAG_SET);
}

test.describe('Step 9: handover FLIP and dither settle', () => {
  test('the window never scales non-uniformly during the FLIP', async ({ page }) => {
    test.setTimeout(30_000);
    await instrumentHandover(page);
    await page.goto('./?intro');
    await waitForLoaderState(page, LoaderState.Done, 10_000);
    await page.waitForTimeout(100);

    const log = await page.evaluate(() => window.__handoverSamples);
    const withTransform = log.filter((s) => s.winTransform && s.winTransform !== 'none');
    expect(withTransform.length, `no transform samples captured — log: ${JSON.stringify(log)}`).toBeGreaterThan(5);

    for (const s of withTransform) {
      const m = s.winTransform!.match(/matrix\(([^)]+)\)/);
      if (!m) continue;
      const [a, , , d] = m[1].split(',').map(Number);
      // matrix(a,b,c,d,e,f) for translate()+scale(s) alone has a===d
      // (both axes scaled by the same factor) — any meaningful
      // difference means X and Y were scaled separately.
      expect(
        Math.abs(a - d),
        `win's transform at t=${s.t}ms was non-uniform: a=${a}, d=${d} (${s.winTransform})`
      ).toBeLessThan(0.01);
    }
  });

  test('the window and the hero portrait are never both visible after the handover starts', async ({ page }) => {
    test.setTimeout(30_000);
    await instrumentHandover(page);
    await page.goto('./?intro');
    await waitForLoaderState(page, LoaderState.Done, 10_000);
    await page.waitForTimeout(100);

    const log = await page.evaluate(() => window.__handoverSamples);
    expect(log.length, `too few samples — log: ${JSON.stringify(log)}`).toBeGreaterThan(10);

    const both = log.filter((s) => s.winVisible && s.heroVisible);
    expect(both, `window and hero portrait were both visible: ${JSON.stringify(both)}`).toEqual([]);

    // Sanity: the hero portrait does become visible at some point in the
    // sampled window (the hard swap at handover+1100), or this test
    // would trivially pass by never showing anything.
    expect(log.some((s) => s.heroVisible), `hero portrait never became visible — log: ${JSON.stringify(log)}`).toBe(
      true
    );
  });

  test('the dither canvas exists and has finished settling by 5000ms', async ({ page }) => {
    test.setTimeout(30_000);
    await page.addInitScript((flagSet) => {
      window.__t0 = performance.now();
      const attach = () => {
        const html = document.documentElement;
        const mo = new MutationObserver(() => {
          if (html.dataset.handover === flagSet) {
            mo.disconnect();
            window.__handoverAt = performance.now() - window.__t0;
          }
        });
        mo.observe(html, { attributes: true, attributeFilter: ['data-handover'] });
      };
      if (document.documentElement) attach();
      else document.addEventListener('DOMContentLoaded', attach);
    }, DOM_FLAG_SET);

    await page.goto('./?intro');
    await waitForLoaderState(page, LoaderState.Done, 10_000);

    const canvas = page.locator('#hero-photo canvas');
    await expect(canvas).toHaveCount(1);

    const handoverAt = await page.evaluate(() => window.__handoverAt);
    expect(handoverAt, 'data-handover was never observed').not.toBeUndefined();

    await page.waitForFunction(
      (flagSet) => (document.querySelector('#hero-photo canvas') as HTMLElement | null)?.dataset.settled === flagSet,
      DOM_FLAG_SET,
      { timeout: 10_000 }
    );
    const settledAt = await page.evaluate(() => performance.now() - window.__t0);

    // 5000ms is budgeted from the loader's own mount (end=2500 — seven
    // frames, case-studies branch — + the handover's own 1100ms flight =
    // landing at 3600, +350ms hold, +950ms settle = 4900ms, with 100ms
    // slack) — reconstruct "mount" from the observed handover timestamp
    // (handover fires at mount+2500).
    const runStart = handoverAt! - 2500;
    const settledSinceMount = settledAt - runStart;
    expect(
      settledSinceMount,
      `dither settled ${settledSinceMount}ms after the loader's own mount — expected by 5000ms`
    ).toBeLessThan(5000);
  });
});

test.describe('Step 9: skills band centred on the portrait', () => {
  const sizes: Array<{ width: number; height: number }> = [
    { width: 1440, height: 900 },
    { width: 1280, height: 720 },
    { width: 1920, height: 1080 },
    { width: 390, height: 844 },
  ];

  for (const size of sizes) {
    test(`band centre is within 4px of the portrait centre at ${size.width}x${size.height}`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ viewport: size });
      const page = await context.newPage();
      await page.goto('./');
      await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
      await page.waitForTimeout(300);

      const { photoCentre, bandCentre } = await page.evaluate(() => {
        const photo = document.getElementById('hero-photo')!;
        const band = document.querySelector('[class*="marquee"]') as HTMLElement;
        const pr = photo.getBoundingClientRect();
        const br = band.getBoundingClientRect();
        return {
          photoCentre: pr.top + pr.height / 2,
          bandCentre: br.top + br.height / 2,
        };
      });

      expect(
        Math.abs(photoCentre - bandCentre),
        `portrait centre y=${photoCentre}, band centre y=${bandCentre}`
      ).toBeLessThanOrEqual(4);

      await context.close();
    });
  }
});
