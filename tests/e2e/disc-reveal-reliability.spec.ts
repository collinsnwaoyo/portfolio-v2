import { test, expect } from '@playwright/test';
import { DiscAnim, discAnimSelector } from './helpers/state';

// Part 3, Step 10: discs intermittently stayed invisible after a cold
// load (labels visible — plain text, never hidden — discs not). 60 cold
// loads (30 at 1440x900, 30 at 740x900), each scrolled past the disc
// row and logged, found the real, 100%-reproducing cause: wireDiscRow's
// entrance timeline calls gsap.set(discs/outcomes, {clearProps:
// 'opacity,transform'}) on completion, to hand `transform` back to the
// disc's own :hover CSS rule — but globals.css's
// [data-anim='disc']/[data-anim='disc-outcome'] pre-paint rule was
// unconditional (html.js never leaves <html>), so the instant that
// inline override was removed, the rule matched again and silently
// re-hid every disc, every single time. Fixed with a data-revealed
// marker, set just before clearProps runs, that the CSS rule now
// excludes (:not([data-revealed])).
//
// This file is that 30-cold-load reproduction, kept as a permanent
// regression test — it must pass 30/30 at both widths from here on.
// Each case gets Playwright's own fresh context/page per test (true
// cold loads, no shared state), generated in a loop rather than one
// test with an internal loop so a single bad run is reported on its
// own, not just "the suite failed."

const RUNS = 30;
const WIDTHS: Array<{ width: number; height: number }> = [
  { width: 1440, height: 900 },
  { width: 740, height: 900 },
];

for (const size of WIDTHS) {
  test.describe(`disc reveal reliability at ${size.width}x${size.height}`, () => {
    for (let run = 0; run < RUNS; run++) {
      test(`cold load ${run + 1}/${RUNS}`, async ({ browser }) => {
        test.setTimeout(20_000);
        const context = await browser.newContext({ viewport: size });
        const page = await context.newPage();
        await page.goto('./');
        await page.waitForTimeout(400);

        await page.evaluate(async () => {
          // Scroll well past the disc row itself, not just to #work's
          // own top — a visitor scrolling "to My work" keeps going
          // until the discs are actually on screen.
          const row = document.querySelector('[class*="discRow"]');
          const target = row || document.getElementById('work');
          if (!target) return;
          const destY = target.getBoundingClientRect().top + window.scrollY - 300;
          const start = window.scrollY;
          const steps = 40;
          for (let i = 0; i <= steps; i++) {
            window.scrollTo(0, start + ((destY - start) * i) / steps);
            await new Promise((r) => setTimeout(r, 40));
          }
        });
        await page.waitForTimeout(1500);

        const discs = page.locator(discAnimSelector(DiscAnim.Disc));
        const count = await discs.count();
        expect(count, 'no discs found on the page').toBeGreaterThan(0);

        for (let i = 0; i < count; i++) {
          const opacity = await discs.nth(i).evaluate((el) => getComputedStyle(el).opacity);
          expect(Number(opacity), `disc ${i} opacity was ${opacity} (still hidden) after scrolling past it`).toBeGreaterThan(
            0.9
          );
        }

        await context.close();
      });
    }
  });
}
