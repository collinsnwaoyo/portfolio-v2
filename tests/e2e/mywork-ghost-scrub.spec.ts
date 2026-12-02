import { test, expect } from '@playwright/test';
import { waitForLoaderState, LoaderState, ScrubTarget, scrubSelector } from './helpers/state';

// Step 8 (Part 3): My work's title and explainer sit below the fold as a
// "ghost" on load (opacity 0.46 for the title, 0.66 for the desc,
// translateY(60px) — globals.css's [data-scrub="mywork-title"] /
// [data-scrub="mywork-desc"] rules) and are scrubbed, not triggered, up
// to full opacity/position as the page scrolls (motion/reveal.ts's
// scrubGhostReveal): from scrollY 0 to the moment the heading's own top
// reaches 30% of the viewport. Scroll back up and they return to the
// ghost state, unlike every other once:true reveal on the page.
// Raised from the original, shared 0.2 for a real color-contrast fix
// (see motion/reveal.ts's scrubGhostReveal comment) — this ghost state
// is on screen, readable, for a real stretch of scroll before the
// scrub's own end point, not only while off-screen — each element to
// its own measured WCAG floor (title needs 3:1, desc needs 4.5:1) plus
// margin, not a value shared across both.

function readOpacityAndY(sel: string) {
  const el = document.querySelector(sel) as HTMLElement | null;
  if (!el) return null;
  const style = getComputedStyle(el);
  const opacity = parseFloat(style.opacity);
  const transform = style.transform;
  let y = 0;
  if (transform && transform !== 'none') {
    // matrix(a, b, c, d, e, f) — f is the Y translation.
    const match = transform.match(/matrix\(([^)]+)\)/);
    if (match) {
      const parts = match[1].split(',').map((n) => parseFloat(n.trim()));
      y = parts[5] ?? 0;
    }
  }
  return { opacity, y };
}

async function readScrubState(page: import('@playwright/test').Page, selector: string) {
  return page.evaluate(readOpacityAndY, selector);
}

test.describe('Step 8: My work ghost-scrub entrance', () => {
  test('at scroll 0 the heading is a ghost: opacity 0.46, translateY 60px', async ({ page }) => {
    await page.goto('./');
    await waitForLoaderState(page, LoaderState.Done, 10_000);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);

    const state = await readScrubState(page, scrubSelector(ScrubTarget.MyworkTitle));
    expect(state, 'mywork-title not found').not.toBeNull();
    expect(state!.opacity).toBeGreaterThan(0.41);
    expect(state!.opacity).toBeLessThan(0.51);
    expect(state!.y).toBeGreaterThan(55);
    expect(state!.y).toBeLessThan(65);
  });

  test('at the scrub end point the heading is fully revealed: opacity 1, translateY 0', async ({ page }) => {
    await page.goto('./');
    await waitForLoaderState(page, LoaderState.Done, 10_000);

    // Matches scrubGhostReveal's own endY formula: the title's top (at
    // scroll 0) plus scrollY, minus 30% of the viewport height.
    const endY = await page.evaluate((sel) => {
      const el = document.querySelector(sel) as HTMLElement;
      return Math.max(1, el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3);
    }, scrubSelector(ScrubTarget.MyworkTitle));

    await page.evaluate((y) => window.scrollTo(0, y), endY);
    // scrub: 0.6 — let the smoothing catch up to the new scroll position.
    await page.waitForTimeout(600);

    const title = await readScrubState(page, scrubSelector(ScrubTarget.MyworkTitle));
    expect(title!.opacity).toBeGreaterThan(0.95);
    expect(Math.abs(title!.y)).toBeLessThan(2);

    const desc = await readScrubState(page, scrubSelector(ScrubTarget.MyworkDesc));
    expect(desc, 'mywork-desc not found').not.toBeNull();
    expect(desc!.opacity).toBeGreaterThan(0.95);
    expect(Math.abs(desc!.y)).toBeLessThan(2);
  });

  test('scrolling back up restores the ghost state', async ({ page }) => {
    await page.goto('./');
    await waitForLoaderState(page, LoaderState.Done, 10_000);

    const endY = await page.evaluate((sel) => {
      const el = document.querySelector(sel) as HTMLElement;
      return Math.max(1, el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3);
    }, scrubSelector(ScrubTarget.MyworkTitle));

    await page.evaluate((y) => window.scrollTo(0, y), endY);
    await page.waitForTimeout(600);
    let state = await readScrubState(page, scrubSelector(ScrubTarget.MyworkTitle));
    expect(state!.opacity).toBeGreaterThan(0.95);

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);
    state = await readScrubState(page, scrubSelector(ScrubTarget.MyworkTitle));
    expect(state!.opacity).toBeGreaterThan(0.41);
    expect(state!.opacity).toBeLessThan(0.51);
    expect(state!.y).toBeGreaterThan(55);
    expect(state!.y).toBeLessThan(65);
  });
});
