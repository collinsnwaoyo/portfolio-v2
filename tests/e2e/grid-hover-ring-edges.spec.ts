import { test, expect, type Page, type Locator } from '@playwright/test';

// Found via BEHAVIOURS.md item 10 (grid hover ring): revealTiles
// (motion/reveal.ts) left `clip-path: inset(0% 0% 0% 0%)` inline on each
// tile after its reveal — a clip box sized exactly to the tile's own
// (un-transformed) edges, not "no clip". The cover's hover lift
// (translateY(-4px), Everything.module.css) and the ring itself
// (.tileCover::after, an inset box-shadow) both move with it, so the
// lifted cover's top 4px — and the ring's own top line — rendered
// outside that clip box and got cut off. Fixed by dropping the
// clip-path to 'none' once the reveal completes (also applied to
// revealImage, which ends on the same inset(0) non-fix). This tests
// every edge, not just the one that broke, and across the cover types
// that actually appear in the grid.

const ACCENT = { r: 36, g: 64, b: 255 }; // var(--accent), #2440ff — never themed per-section.

function colorDistance(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }) {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

async function samplePixel(page: Page, box: { x: number; y: number; width: number; height: number }, px: number, py: number) {
  const buffer = await page.screenshot({ clip: box });
  const base64 = buffer.toString('base64');
  return page.evaluate(
    async ({ data, px, py }) => {
      const img = new Image();
      const loaded = new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('image decode failed'));
      });
      img.src = `data:image/png;base64,${data}`;
      await loaded;
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const [r, g, b] = ctx.getImageData(px, py, 1, 1).data;
      return { r, g, b };
    },
    { data: base64, px, py }
  );
}

async function assertRingPaintedOnAllEdges(page: Page, tileButton: Locator, label: string) {
  const cover = tileButton.locator('[class*="tileCover"]').first();
  await cover.scrollIntoViewIfNeeded();
  await tileButton.hover();
  await page.waitForTimeout(400); // the ring's own 300ms opacity transition

  const box = await cover.boundingBox();
  expect(box, `${label}: cover has no box`).not.toBeNull();
  const { x, y, width, height } = box!;
  const cx = Math.round(width / 2);
  const cy = Math.round(height / 2);

  // The ring is a 2px inset box-shadow — pixel-sampled, it only renders
  // solidly accent-coloured at the very outermost row/column; the row
  // just inside that is already anti-aliased toward the cover's own
  // background (confirmed by sampling every row of a real failure: y=580
  // of 581 was pure accent, y=579 was already the cover's #1a1a1a). So
  // "1px inside the edge" samples the outermost pixel, not one further
  // in, which is where the inset shadow actually paints.
  const edges: Record<string, [number, number]> = {
    top: [cx, 0],
    bottom: [cx, Math.round(height) - 1],
    left: [0, cy],
    right: [Math.round(width) - 1, cy],
  };

  for (const [edge, [px, py]] of Object.entries(edges)) {
    const pixel = await samplePixel(page, { x, y, width, height }, px, py);
    const distance = colorDistance(pixel, ACCENT);
    expect(
      distance,
      `${label}: ${edge} edge of the ring was not painted — sampled rgb(${pixel.r},${pixel.g},${pixel.b}), expected close to accent rgb(${ACCENT.r},${ACCENT.g},${ACCENT.b})`
    ).toBeLessThan(60);
  }

  await page.mouse.move(0, 0);
}

test.describe('grid hover ring: every edge paints on every cover type', () => {
  // `[data-cover="..."]` never existed on DeviceCover.tsx (confirmed against
  // main — this was already stale before the clay cover build-out), and the
  // clay cover migration also means no grid tile renders DeviceCover's own
  // "browser" variant at all any more (content/clayCovers.ts's 'browser'
  // entries, e.g. liveable, are ClayBrowser instead). Selecting by
  // DeviceCover.tsx's real classes instead, against whichever of the 4 kept
  // DeviceCover tiles (content/clayCovers.ts's keptCoverShapes) actually
  // still renders each one: trade-pre-clearance (phone) and voice-synced-clip
  // (plain image, the closest surviving equivalent to the old "browser"
  // case — a flat image cover, not a device frame).
  test('image cover', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    const tile = page.locator('[class*="coverImageTag"]').first().locator('xpath=ancestor::*[contains(@class,"tileButton")]').first();
    await assertRingPaintedOnAllEdges(page, tile, 'image cover');
  });

  test('phone cover', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    const tile = page.locator('[class*="coverPhoneOuter"]').first().locator('xpath=ancestor::*[contains(@class,"tileButton")]').first();
    await assertRingPaintedOnAllEdges(page, tile, 'phone cover');
  });

  // These two used to be found by their LockTag/kind badge text ("Under
  // NDA" / "SNIPPET"), both removed from the grid (case-studies branch:
  // industry chip + read time replaced the confidentiality/kind labels).
  // Selecting by title instead, pinned to the same two projects/cover
  // shapes these tests always exercised — reporting-system (confidentiality:
  // 'anonymised', a laptop cover) and sirjhoe (kind: 'snippet', a
  // monitor+phone cover) — so this still covers the cover types the other
  // two tests in this file don't.
  test('NDA tile', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    const tile = page.locator('a[class*="tileButton"]', { hasText: 'Project reporting system' }).first();
    await assertRingPaintedOnAllEdges(page, tile, 'NDA tile');
  });

  test('snippet tile', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    const tile = page.locator('a[class*="tileButton"]', { hasText: 'Sirjhoe, Shopify build' }).first();
    await assertRingPaintedOnAllEdges(page, tile, 'snippet tile');
  });
});
