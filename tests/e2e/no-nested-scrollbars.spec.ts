import { test, expect, type Page } from '@playwright/test';

// A real bug: My work's disc row (globals.css's [data-anim='disc']
// entrance — translateY(140px) rotate(-14deg) scale(0.8)) overflowed
// .bodyDesktop, whose overflow-x:auto (meant only to let the TV/disc
// row scroll horizontally rather than force the page wider on narrow
// desktop widths) also computes overflow-y to auto per the CSS spec —
// one axis auto, the other left at its default 'visible', isn't a real
// state, so the visible one becomes auto too. The result: a vertical
// scroll bar nobody asked for, with every disc scrolled out of view
// behind it (only the labels, laid out separately, stayed visible).
// Fixed with overflow:visible instead (MyWork.module.css).
//
// No element on the page may ever create its own scroll bar — every
// scroll happens at the document level (ScrollTheme.tsx's job) — except
// a small, explicit allowlist of genuinely swipeable rails, marked with
// data-scroll-ok so this scan doesn't flag intentional horizontal
// scrolling: My work's mobile card rail and the full-screen player's
// disc strip, both touch-swipe UI with their own scroll-snap, visible
// scroll bar or not.

function isDesktop(page: Page) {
  const vp = page.viewportSize();
  return !!vp && vp.width > 640;
}

test('no element on the page has an unexpected scroll bar', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  // Scroll all the way through so every scroll-reveal entrance (and its
  // own temporary overflow, if any) has actually run, not just the
  // above-the-fold ones.
  await page.evaluate(async () => {
    const step = Math.max(400, window.innerHeight * 0.8);
    let y = 0;
    const max = document.documentElement.scrollHeight;
    while (y < max) {
      y += step;
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(500);

  const offenders = await page.evaluate(() => {
    const found: Array<{ selector: string; scrollWidth: number; clientWidth: number; scrollHeight: number; clientHeight: number }> = [];
    document.querySelectorAll<HTMLElement>('*').forEach((el) => {
      // The document's own scroll (html/body) is the one allowed
      // scrollbar on the whole page — ScrollTheme.tsx's job, not a bug.
      if (el === document.documentElement || el === document.body) return;
      if (el.closest('[data-scroll-ok]')) return;
      const cs = getComputedStyle(el);
      const scrollable = (axis: string) => axis === 'auto' || axis === 'scroll';
      const overflowsX = el.scrollWidth > el.clientWidth + 1 && scrollable(cs.overflowX);
      const overflowsY = el.scrollHeight > el.clientHeight + 1 && scrollable(cs.overflowY);
      if (overflowsX || overflowsY) {
        const id = el.id ? `#${el.id}` : '';
        const cls = el.className && typeof el.className === 'string' ? `.${el.className.split(' ').join('.')}` : '';
        found.push({
          selector: `${el.tagName.toLowerCase()}${id}${cls}`,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
        });
      }
    });
    return found;
  });

  expect(offenders, `element(s) with an unexpected scroll bar: ${JSON.stringify(offenders, null, 2)}`).toEqual([]);
});

test('all five discs are visible after their reveal', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#work').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200); // let the entrance tween settle

  // .myworkDiscCase is rendered twice — once in the desktop disc row
  // (.bodyDesktop) and once per mobile card (.bodyMobile's .cardArt) —
  // both always in the DOM, one hidden by a media query, not
  // conditionally unmounted, so the selector has to pick the active one
  // explicitly or it'd match all 10.
  const discSelector = isDesktop(page)
    ? '#work [class*="bodyDesktop"] [class*="myworkDiscCase"]'
    : '#work [class*="bodyMobile"] [class*="myworkDiscCase"]';
  const discs = page.locator(discSelector);
  await expect(discs).toHaveCount(5);

  for (let i = 0; i < 5; i++) {
    const box = await discs.nth(i).boundingBox();
    expect(box, `disc ${i} has no box (display:none or detached)`).not.toBeNull();
    expect(box!.width, `disc ${i} has zero width`).toBeGreaterThan(10);
    expect(box!.height, `disc ${i} has zero height`).toBeGreaterThan(10);
    const opacity = await discs.nth(i).evaluate((el) => getComputedStyle(el).opacity);
    expect(Number(opacity), `disc ${i} opacity is ${opacity}`).toBeGreaterThan(0.9);
  }
});
