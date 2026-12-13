import { test, expect } from '@playwright/test';

// Part 3, Step 10: the five-disc row used a fixed 170px per disc
// (~954px total with gaps), overflowing the viewport at narrow desktop
// widths — roughly 700 to 1100px — with discs and labels cut off at
// both edges. Fixed by making .discItem take an equal flex share of
// the row (never wider than its container) and capping each disc at
// its old 180px ideal size only once there's actually room for it.

const WIDTHS = [768, 900, 1024, 1280, 1440];

for (const width of WIDTHS) {
  test(`no element extends past the viewport at ${width}px wide`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    await page.locator('#work').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);

    const overflow = await page.evaluate(() => {
      // Name the actual offending element(s), not just the aggregate
      // scrollWidth: the culprit can differ by rendering environment, and
      // "something somewhere is 12px too wide" isn't actionable on its own.
      const vw = window.innerWidth;
      // An element whose own right edge exceeds the viewport is only a real
      // contributor to document.scrollWidth if no ancestor between it and
      // <body> clips the x-axis (overflow hidden/clip/auto/scroll) — a wide
      // marquee track sitting inside such an ancestor is deliberately wider
      // than the viewport and gets visually clipped, so it's noise here.
      const isClipped = (el: Element) => {
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const ox = getComputedStyle(p).overflowX;
          if (ox === 'hidden' || ox === 'clip' || ox === 'auto' || ox === 'scroll') return true;
        }
        return false;
      };
      const offenders: { over: number; desc: string }[] = [];
      document.querySelectorAll('body *').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.right > vw + 0.5 && !isClipped(el)) {
          const tag = el.tagName.toLowerCase();
          const cls = typeof el.className === 'string' ? el.className.split(' ').slice(0, 2).join('.') : '';
          offenders.push({
            over: r.right - vw,
            desc: `${tag}.${cls} right=${r.right.toFixed(1)} width=${r.width.toFixed(1)} text="${(el.textContent || '').slice(0, 40)}"`,
          });
        }
      });
      offenders.sort((a, b) => a.over - b.over);
      return {
        bodyScrollWidth: document.body.scrollWidth,
        docScrollWidth: document.documentElement.scrollWidth,
        innerWidth: vw,
        offenders: offenders.slice(0, 8).map((o) => o.desc),
      };
    });
    expect(
      overflow.bodyScrollWidth,
      `body.scrollWidth was ${overflow.bodyScrollWidth}, viewport is ${overflow.innerWidth}. Offenders: ${JSON.stringify(overflow.offenders, null, 2)}`
    ).toBeLessThanOrEqual(overflow.innerWidth);
    expect(
      overflow.docScrollWidth,
      `documentElement.scrollWidth was ${overflow.docScrollWidth}, viewport is ${overflow.innerWidth}`
    ).toBeLessThanOrEqual(overflow.innerWidth);

    // All five discs genuinely present and sized, not just "no overflow
    // because they collapsed to nothing" (Step 10's other bug, caught
    // while fixing this one — the naive responsive-sizing attempt first
    // tried collapsed every disc to 0x0).
    const discs = page.locator('#work [class*="bodyDesktop"] [class*="myworkDiscCase"]');
    await expect(discs).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      const box = await discs.nth(i).boundingBox();
      expect(box, `disc ${i} has no box`).not.toBeNull();
      expect(box!.width, `disc ${i} has near-zero width at ${width}px`).toBeGreaterThan(20);
      expect(box!.x + box!.width, `disc ${i} extends past the ${width}px viewport`).toBeLessThanOrEqual(width + 1);
      expect(box!.x, `disc ${i} starts before the viewport's left edge`).toBeGreaterThanOrEqual(-1);
    }

    await context.close();
  });
}
