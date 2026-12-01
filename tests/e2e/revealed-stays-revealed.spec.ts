import { test, expect } from '@playwright/test';
import { DiscAnim } from './helpers/state';

// Part 3 regression-safety insurance (BEHAVIOURS.md's new "revealed
// elements never return to hidden" line): every pre-paint rule in
// globals.css is now guarded with :not([data-revealed]), and every
// reveal in motion/reveal.ts sets data-revealed the moment it completes
// — so a future change that clearProps's (or otherwise removes) an
// inline end-state can't silently let the unconditional rule re-match
// and re-hide an already-revealed element, the way it once did for
// discs (Part 3, Step 10). This scrolls everything into view, waits,
// then scrolls back up and down again — the scenario that would expose
// a "done" marker that didn't actually stick — and checks every reveal
// type at once, not just discs.

test('revealed elements never return to hidden, even after scrolling back up and down again', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.waitForTimeout(300);

  await page.evaluate(async () => {
    const step = Math.max(300, window.innerHeight * 0.5);
    let y = 0;
    const max = document.documentElement.scrollHeight;
    while (y < max) {
      y += step;
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
  });
  await page.waitForTimeout(2000);

  // Scroll back up, then down again — if a reveal's data-revealed marker
  // didn't actually stick, this is what would expose it.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(300);

  const stuck = await page.evaluate((discAttrs) => {
    const bad: string[] = [];
    const selectors = [
      '[data-anim="title"]',
      '[data-anim="label"]',
      '[data-anim="body"]',
      '[data-anim="card"]',
      '[data-anim="tile"]',
      '[data-anim="tile-cover"]',
      '[data-anim="row"]',
      `[data-anim="${discAttrs.disc}"]`,
      `[data-anim="${discAttrs.outcome}"]`,
      '[data-reveal="image"]',
    ];
    document.querySelectorAll<HTMLElement>(selectors.join(',')).forEach((el) => {
      // offsetParent is null for a display:none element (or ancestor) —
      // e.g. the desktop disc row on a narrow viewport, or vice versa —
      // "not on screen here" is not "stuck hidden".
      if (el.offsetParent === null) return;
      const cs = getComputedStyle(el);
      const opacity = Number(cs.opacity);
      const hidden = opacity < 0.9 || cs.clipPath.includes('100%');
      if (hidden) {
        const kind = el.getAttribute('data-anim') ?? el.getAttribute('data-reveal');
        bad.push(`${kind}: ${el.tagName}.${el.className} opacity=${opacity} clip-path=${cs.clipPath}`);
      }
    });
    return bad;
  }, { disc: DiscAnim.Disc, outcome: DiscAnim.Outcome });

  expect(
    stuck,
    `elements returned to a hidden state after scrolling back up and down: ${JSON.stringify(stuck, null, 2)}`
  ).toEqual([]);
});
