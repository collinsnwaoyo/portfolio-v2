import { test, expect } from '@playwright/test';

// Polish round 1, part 5: a real-WebKit mobile audit across every case
// page (not Chromium told to use a small viewport — see webkit-375/
// webkit-390 in playwright.config.ts, added for this). Four checks per
// page: no element renders far taller than one screen, no horizontal
// overflow, no image shipped at a wastefully larger size than it is
// ever displayed at, and no scroll-snap/pin region that makes the page
// jump under the user's own scroll input.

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

async function scrollWholePage(page: import('@playwright/test').Page) {
  for (let i = 0; i < 80; i++) {
    const atBottom = await page.evaluate(
      () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
    );
    if (atBottom) break;
    await page.mouse.wheel(0, 220);
    await page.waitForTimeout(90);
  }
  await page.waitForTimeout(400);
}

for (const slug of SLUGS) {
  test(`${slug}: no element far taller than one screen, except contained/scrollable ones`, async ({ page }) => {
    await page.goto(`./work/${slug}/`);
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    await scrollWholePage(page);

    const offenders = await page.evaluate((maxRatio: number) => {
      const vh = window.innerHeight;
      const limit = vh * maxRatio;
      const found: string[] = [];
      const candidates = document.querySelectorAll(
        'img, picture, [class*="phone"], [class*="browser" i], [class*="frame" i], [class*="screen" i], [class*="glance" i], [class*="plain" i]'
      );
      for (const el of candidates) {
        const r = el.getBoundingClientRect();
        if (r.height <= limit) continue;
        // Contained by a clipping ancestor shorter than the element's own
        // box (TallScroll's scrolling phone screen, the fullBleed
        // zoomable image) — visually bounded, not a layout bug.
        let contained = false;
        for (let a = el.parentElement; a; a = a.parentElement) {
          const cs = getComputedStyle(a);
          const ar = a.getBoundingClientRect();
          const clips = cs.overflow === 'hidden' || cs.overflowY === 'hidden' || cs.overflowY === 'clip';
          const scrolls = cs.overflowX === 'auto' || cs.overflowX === 'scroll';
          if ((clips && ar.height <= limit) || scrolls) {
            contained = true;
            break;
          }
        }
        if (contained) continue;
        const cls = typeof el.className === 'string' ? el.className : '';
        found.push(`${el.tagName}.${cls} [h:${Math.round(r.height)} vs limit:${Math.round(limit)}]`);
      }
      return found.slice(0, 10);
    }, 1.2);

    expect(offenders, `elements taller than 1.2x viewport: ${offenders.join(', ')}`).toEqual([]);
  });

  test(`${slug}: no horizontal overflow (webkit)`, async ({ page }) => {
    await page.goto(`./work/${slug}/`);
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    await scrollWholePage(page);

    const overflow = await page.evaluate(() => ({
      docScrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      overflow.docScrollWidth,
      `documentElement.scrollWidth was ${overflow.docScrollWidth}, viewport is ${overflow.innerWidth}`
    ).toBeLessThanOrEqual(overflow.innerWidth);
  });

  test(`${slug}: images aren't shipped far larger than they ever render`, async ({ page }) => {
    await page.goto(`./work/${slug}/`);
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    await scrollWholePage(page);

    const offenders = await page.evaluate(() => {
      const found: string[] = [];
      for (const img of Array.from(document.querySelectorAll('img'))) {
        if (!img.complete || img.naturalWidth === 0) continue;
        const r = img.getBoundingClientRect();
        if (r.width === 0) continue;
        // A deliberately oversized source for a zoomable/scrolling frame
        // (TallScroll, the fullBleed wireframe gallery) is the point —
        // skip anything inside a horizontally- or vertically-scrolling
        // ancestor.
        let scrollable = false;
        for (let a: Element | null = img; a; a = a.parentElement) {
          const cs = getComputedStyle(a);
          if (cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflowY === 'auto' || cs.overflowY === 'scroll') {
            scrollable = true;
            break;
          }
        }
        if (scrollable) continue;
        const ratio = img.naturalWidth / r.width;
        if (ratio > 4) {
          found.push(`${img.src.split('/').pop()} [natural:${img.naturalWidth} rendered:${Math.round(r.width)} ratio:${ratio.toFixed(1)}]`);
        }
      }
      return found.slice(0, 10);
    });

    expect(offenders, `images shipped far larger than their rendered size: ${offenders.join(', ')}`).toEqual([]);
  });

  test(`${slug}: no page-level scroll-snap, and no pin region that outruns the content revealed in it`, async ({ page }) => {
    await page.goto(`./work/${slug}/`);
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    await page.waitForTimeout(500);

    const snapType = await page.evaluate(() =>
      [getComputedStyle(document.documentElement).scrollSnapType, getComputedStyle(document.body).scrollSnapType].join(' / ')
    );
    expect(snapType, `html/body scroll-snap-type: ${snapType}`).toBe('none / none');

    await scrollWholePage(page);
    const oversizedPinSpacers = await page.evaluate((vh: number) => {
      const found: string[] = [];
      for (const el of document.querySelectorAll('[class*="pin-spacer" i]')) {
        const h = el.getBoundingClientRect().height;
        if (h > vh * 3) found.push(`pin-spacer height ${Math.round(h)} vs viewport ${vh}`);
      }
      return found;
    }, (page.viewportSize()?.height ?? 844));
    expect(oversizedPinSpacers, oversizedPinSpacers.join(', ')).toEqual([]);
  });
}
