import { test, expect } from '@playwright/test';

// Design System phone fix: the specimen's device frame ignored its own
// aspect-ratio because a flex item's automatic minimum size defaults to its
// content's min-content width. Fixed in Specimen.module.css. This guards
// every case page against the same class of bug at narrow widths.

const SLUGS = [
  'nestwell',
  'liveable',
  'ai-scoping-workbench',
  'stradha',
  'design-system',
  'race-day-companion',
  'employee-relocation',
  'reporting-system',
  'bible-match',
  'alphagaps',
  'agency-rebrand',
];

const WIDTHS = [320, 375, 390];

for (const slug of SLUGS) {
  for (const width of WIDTHS) {
    test(`${slug} has no horizontal overflow at ${width}px wide`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 844 } });
      const page = await context.newPage();
      await page.goto(`./work/${slug}/`);
      await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});

      // Small, repeated wheel deltas (rather than a few large jumps) so that
      // scroll-triggered lazy mounts (IntersectionObserver) reliably fire —
      // large synthetic jumps can skip past a trigger threshold entirely.
      for (let i = 0; i < 60; i++) {
        const atBottom = await page.evaluate(
          () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
        );
        if (atBottom) break;
        await page.mouse.wheel(0, 200);
        await page.waitForTimeout(100);
      }
      await page.waitForTimeout(500);

      const overflow = await page.evaluate(() => ({
        docScrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        overflow.docScrollWidth,
        `documentElement.scrollWidth was ${overflow.docScrollWidth}, viewport is ${overflow.innerWidth}`
      ).toBeLessThanOrEqual(overflow.innerWidth);

      // document.scrollWidth misses an element that bleeds past the
      // viewport edge but is itself clipped by an ancestor's overflow —
      // that ancestor keeps the page from growing a scrollbar, but the
      // element inside it is still visually cut off. Walk every element
      // and flag any whose own box extends past either edge, skipping
      // anything inside a deliberately horizontal-scrolling row (e.g. the
      // specimen's KPI tiles), where sitting partly off-screen is the point.
      const offenders = await page.evaluate((vw) => {
        const found: string[] = [];
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          if (r.right > vw + 1 || r.left < -1) {
            let insideScroller = false;
            for (let a: Element | null = el; a; a = a.parentElement) {
              const overflowX = getComputedStyle(a).overflowX;
              if (overflowX === 'auto' || overflowX === 'scroll') {
                insideScroller = true;
                break;
              }
            }
            if (insideScroller) continue;
            const cls = typeof el.className === 'string' ? el.className : '';
            found.push(`${el.tagName}.${cls} [left:${Math.round(r.left)} right:${Math.round(r.right)}]`);
          }
        }
        return found.slice(0, 10);
      }, width);
      expect(offenders, `elements extending past the ${width}px viewport: ${offenders.join(', ')}`).toEqual([]);

      await context.close();
    });
  }
}
