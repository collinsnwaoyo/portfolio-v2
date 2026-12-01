import { test, expect } from '@playwright/test';
import { nestwellCaseStudy, stubCaseStudies } from '../../content/caseStudies';
import { thinkPieces } from '../../content/content';
import { waitForLoaderState, LoaderState } from './helpers/state';

// Every route that renders an h1 or h2: the homepage (all six sections),
// every case study (the full Nestwell page and the four stub pages),
// every think piece, and the 404. Scrolling through the whole page first
// gives GSAP/SplitText a chance to process every section (reveals are
// lazy, gated on scroll proximity) before the check runs, so a heading
// below the fold is checked in its real, split, clip-path-masked form,
// not its pre-hydration plain-text one.
const ROUTES = [
  './',
  `./work/${nestwellCaseStudy.slug}/`,
  ...stubCaseStudies.map((s) => `./work/${s.slug}/`),
  ...thinkPieces.map((p) => `./writing/${p.slug}/`),
  './this-page-does-not-exist/',
];

async function scrollThroughPage(page: import('@playwright/test').Page) {
  await page.evaluate(async () => {
    const step = Math.max(400, window.innerHeight * 0.8);
    let y = 0;
    const max = document.documentElement.scrollHeight;
    while (y < max) {
      y += step;
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
  });
  await page.waitForTimeout(500);
}

// Finds every h1/h2 and, for each, walks itself plus every descendant
// looking for an element that could be clipping its own content:
// - overflow hidden/clip whose scrollHeight/Width exceeds its own
//   client box (the element has more content than its clip box allows)
// - a clip-path whose inset() offsets are positive, i.e. the clip box is
//   smaller than the element's own box rather than matching or exceeding
//   it (our own masks use negative insets specifically so the clip box
//   is always a little larger than the line, never cutting an ascender
//   or descender)
function findClippingHeadings() {
  function parseInsetOffsets(clipPath: string): number[] | null {
    const match = clipPath.match(/^inset\(([^)]*)\)/);
    if (!match) return null;
    const parts = match[1].trim().split(/\s+/);
    const toPx = (v: string) => {
      if (v.endsWith('px')) return parseFloat(v);
      if (v.endsWith('%')) return NaN; // relative to the box itself; treat as unknown, not a violation
      if (v.endsWith('em')) return parseFloat(v); // sign is what matters here, not the absolute unit
      return parseFloat(v) || 0;
    };
    return parts.map(toPx);
  }

  const results: { heading: string; tag: string; offender: string; reason: string }[] = [];

  document.querySelectorAll('h1, h2').forEach((heading) => {
    const headingText = (heading.textContent || '').trim().slice(0, 80);
    const candidates = [heading, ...Array.from(heading.querySelectorAll<HTMLElement>('*'))];
    candidates.forEach((el) => {
      // The standard visually-hidden recipe (1x1px, clipped, absolutely
      // positioned) is deliberately "clipping" its own, much longer, text
      // — that's the feature (sighted users never see it, screen readers
      // still read the DOM text), not a bug. Nothing meant to be read on
      // screen is ever this small.
      if (el.clientWidth <= 2 || el.clientHeight <= 2) return;
      const cs = getComputedStyle(el);
      const overflowClips = cs.overflow === 'hidden' || cs.overflow === 'clip' || cs.overflowY === 'hidden';
      if (overflowClips) {
        const vClip = el.scrollHeight - el.clientHeight > 1;
        const hClip = el.scrollWidth - el.clientWidth > 1;
        if (vClip || hClip) {
          results.push({
            heading: headingText,
            tag: el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ').join('.') : ''),
            offender: el.outerHTML.slice(0, 120),
            reason: `overflow:${cs.overflow} clips content (scrollHeight ${el.scrollHeight} > clientHeight ${el.clientHeight}, scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth})`,
          });
        }
      }
      if (cs.clipPath && cs.clipPath !== 'none') {
        const offsets = parseInsetOffsets(cs.clipPath);
        if (offsets && offsets.some((v) => !Number.isNaN(v) && v > 0)) {
          results.push({
            heading: headingText,
            tag: el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ').join('.') : ''),
            offender: el.outerHTML.slice(0, 120),
            reason: `clip-path ${cs.clipPath} has a positive inset — the clip box is smaller than the element, not larger`,
          });
        }
      }
    });
  });

  return results;
}

for (const route of ROUTES) {
  test(`no heading clips its content: ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    // The 404 route is expected to 404; everything else should load fine.
    if (route !== './this-page-does-not-exist/') {
      expect(response?.ok()).toBe(true);
    }

    // Fonts load asynchronously — Playwright's 'load' event doesn't wait
    // for them, so without this a webfont swap mid-measurement can
    // render the kicker in a wider fallback font that wraps to a second
    // line, clipping against its single-line box: a real flake, not a
    // real bug. The homepage also has the intro loader, whose own
    // WAAPI-driven reveal (Loader.tsx's heroIn()) needs to have actually
    // finished — not just be timed to have finished by now — before its
    // revealed text is in its final, measurable layout; skipping it
    // forces that completion deterministically rather than racing it.
    await page.evaluate(() => document.fonts.ready);
    if (route === './') {
      await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
      await waitForLoaderState(page, LoaderState.Done, 5000).catch(() => {});
    }

    await scrollThroughPage(page);

    const headingCount = await page.locator('h1, h2').count();
    expect(headingCount).toBeGreaterThan(0);

    const violations = await page.evaluate(findClippingHeadings);
    if (violations.length > 0) {
      console.log(`Clipping violations on ${route}:`, JSON.stringify(violations, null, 2));
    }
    expect(violations).toEqual([]);

    const headingTexts = await page.locator('h1, h2').allTextContents();
    console.log(`Checked ${route}: ${headingTexts.map((t) => t.trim()).join(' | ')}`);
  });
}
