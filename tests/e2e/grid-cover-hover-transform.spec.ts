import { test, expect } from '@playwright/test';

// Moved from motion-regression.spec.ts (item 8) into the serial motion
// gate, the same character as disc-spin.spec.ts and unmute-latency.spec.ts
// in this same directory: --repeat-each=10 under the default parallel
// scheduler reproduced this failing on both desktop-1440 and mobile-390
// (10/20 runs) — confirmed by a clean run once isolated. A contended
// worker leaves the first tile's hover transition still mid-flight (or
// not yet started) at the 700ms mark, not a real failure to respond.

test('a hovered grid tile shows a complete, unclipped focus ring, and its cover image zooms', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#case-studies').scrollIntoViewIfNeeded();
  const firstTileButton = page.locator('#case-studies li a, #case-studies li button').first();
  const cover = firstTileButton.locator('[class*="tileCover"]').first();
  // Everything.module.css: the cover's own device mock responds to hover
  // separately from the tile's own lift — a GAP found while writing
  // BEHAVIOURS.md (only the ring was tested). The old flat DeviceCover
  // placeholders zoom their screen <img> (browserImg/coverImageTag/
  // coverDiscDisc); the clay cover system (content/clayCovers.ts) instead
  // rotates/lifts its own device frame (phone/lt/mn/bw/pack/stack/card,
  // Clay.module.css's `.cover:hover …` rules) — either way, the element
  // inside the frame has a different computed transform once hovered.
  const coverImg = firstTileButton
    .locator(
      '[class*="browserImg"], [class*="coverImageTag"], [class*="coverDiscDisc"], [class*="phone"], [class*="lt"], [class*="mn"], [class*="bw"], [class*="pack"], [class*="stack"], [class*="card"]'
    )
    .first();

  const before = await cover.evaluate((el) => getComputedStyle(el, '::after').opacity);
  const transformBefore = await coverImg.evaluate((el) => getComputedStyle(el).transform);
  await firstTileButton.hover();
  // The clay cover system's own 3D transforms (Clay.module.css's
  // `.cover:hover` rules) make the first tile's hover state noticeably
  // heavier to render than the old flat DeviceCover placeholders —
  // 400ms was enough headroom for the ring's 300ms CSS transition there,
  // not always here.
  await page.waitForTimeout(700);
  const after = await cover.evaluate((el) => {
    const cs = getComputedStyle(el, '::after');
    return { opacity: cs.opacity, boxShadow: cs.boxShadow, overflowAncestorHidden: getComputedStyle(el).overflow };
  });
  const transformAfter = await coverImg.evaluate((el) => getComputedStyle(el).transform);

  expect(Number(before)).toBeLessThan(1);
  expect(Number(after.opacity)).toBe(1);
  expect(after.boxShadow).toMatch(/inset/);

  expect(
    transformAfter,
    `cover's device mock did not visibly respond to hover — before: ${transformBefore}, after: ${transformAfter}`
  ).not.toBe(transformBefore);
});
