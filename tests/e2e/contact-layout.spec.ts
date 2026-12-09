import { test, expect } from '@playwright/test';

// Email and LinkedIn used to overlap at some widths between 390 and 1100
// (Contact.module.css's .links used to be a fixed 4-column grid with no
// minimum column width, so a long email address could overflow its own
// cell into the next one). Sweeps every 20px step from 320 to 1440 and
// asserts no two link boxes ever share any pixels — offsetLeft/Top/Width/
// Height, not getBoundingClientRect, so a reveal animation's transform
// (cosmetic only, doesn't move the underlying layout box) can't produce a
// false positive here.
test('Contact: no two link boxes overlap from 320px to 1440px wide', async ({ page }) => {
  await page.goto('./');

  for (let width = 320; width <= 1440; width += 20) {
    await page.setViewportSize({ width, height: 900 });
    const boxes = await page
      .locator('#contact [data-anim="card"]')
      .evaluateAll((els) =>
        els.map((el) => {
          const e = el as HTMLElement;
          return {
            left: e.offsetLeft,
            top: e.offsetTop,
            right: e.offsetLeft + e.offsetWidth,
            bottom: e.offsetTop + e.offsetHeight,
          };
        })
      );

    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlaps = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        expect(overlaps, `link cards ${i} and ${j} overlap at ${width}px wide`).toBe(false);
      }
    }
  }
});
