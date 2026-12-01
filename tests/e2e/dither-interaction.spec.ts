import { test, expect, type Page } from '@playwright/test';
import { DOM_FLAG_SET } from './helpers/state';

// Part 3 regression-safety gap (BEHAVIOURS.md item 14): motion/dither.ts
// implements a hover spotlight (72px-radius greyscale circle + ink ring
// under the cursor), a touch tap-toggle (full photo for 1.5s), a keyboard
// focus reveal, and a reduced-motion path that shows the dither directly
// with no settle animation — none of these had a Playwright test.

async function waitForSettled(page: Page) {
  await page.waitForFunction(
    (flagSet) => (document.querySelector('#hero-photo canvas') as HTMLElement | null)?.dataset.settled === flagSet,
    DOM_FLAG_SET,
    { timeout: 10_000 }
  );
}

function isPureInkOrWhite([r, g, b]: number[]): boolean {
  const isInk = r < 40 && g < 40 && b < 40;
  const isWhite = r > 240 && g > 240 && b > 240;
  return isInk || isWhite;
}

async function pixelAt(page: Page, x: number, y: number): Promise<number[]> {
  return page.evaluate(
    ({ x, y }) => {
      const canvas = document.querySelector('#hero-photo canvas') as HTMLCanvasElement;
      const ctx = canvas.getContext('2d')!;
      const rect = canvas.getBoundingClientRect();
      const dpr = canvas.width / rect.width;
      const px = Math.round((x - rect.left) * dpr);
      const py = Math.round((y - rect.top) * dpr);
      return Array.from(ctx.getImageData(px, py, 1, 1).data);
    },
    { x, y }
  );
}

async function centreAlpha(page: Page): Promise<number> {
  return page.evaluate(() => {
    const canvas = document.querySelector('#hero-photo canvas') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    return ctx.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data[3];
  });
}

test.describe('Step 9: settled-portrait hover/touch/keyboard interaction', () => {
  test('hovering the settled portrait shows the live photo under the cursor, dithered elsewhere', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    await waitForSettled(page);

    const box = await page.locator('#hero-photo canvas').boundingBox();
    expect(box).not.toBeNull();
    const cx = box!.x + box!.width / 2;
    const cy = box!.y + box!.height / 2;
    const corner = { x: box!.x + 6, y: box!.y + 6 };

    const before = await pixelAt(page, cx, cy);
    expect(isPureInkOrWhite(before), `pixel before hover was ${JSON.stringify(before)}`).toBe(true);

    await page.mouse.move(cx, cy);
    await page.waitForTimeout(150);

    const during = await pixelAt(page, cx, cy);
    expect(
      isPureInkOrWhite(during),
      `pixel under the cursor during hover was ${JSON.stringify(during)} — expected a greyscale photo pixel, not pure ink/white`
    ).toBe(false);

    const outside = await pixelAt(page, corner.x, corner.y);
    expect(isPureInkOrWhite(outside), `pixel far from the cursor was ${JSON.stringify(outside)} — expected it to stay dithered`).toBe(
      true
    );

    await page.mouse.move(0, 0);
    await page.waitForTimeout(150);
    const after = await pixelAt(page, cx, cy);
    expect(isPureInkOrWhite(after), `pixel at the old cursor position after moving away was ${JSON.stringify(after)}`).toBe(true);
  });

  test('a touch tap reveals the full photo for ~1.5s, then returns to the dither', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    await waitForSettled(page);

    expect(await centreAlpha(page)).toBeGreaterThan(0);

    await page.evaluate(() => {
      document
        .getElementById('hero-photo')!
        .dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
    });
    await page.waitForTimeout(80);
    expect(await centreAlpha(page), 'canvas should be cleared right after a touch tap, exposing the live photo underneath').toBe(0);

    await page.waitForTimeout(1700);
    expect(await centreAlpha(page), 'canvas should have repainted the dither pattern ~1.5s after the tap').toBeGreaterThan(0);
  });

  test('focusing the portrait via keyboard reveals the full photo; blurring restores the dither', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    await waitForSettled(page);

    expect(await centreAlpha(page)).toBeGreaterThan(0);

    await page.evaluate(() => document.getElementById('hero-photo')!.focus());
    await page.waitForTimeout(80);
    expect(await centreAlpha(page), 'canvas should be cleared on focus, exposing the full photo').toBe(0);

    await page.evaluate(() => document.getElementById('hero-photo')!.blur());
    await page.waitForTimeout(80);
    expect(await centreAlpha(page), 'canvas should have repainted the dither pattern on blur').toBeGreaterThan(0);
  });
});

test.describe('Step 9: reduced motion skips the settle animation', () => {
  test('the canvas settles immediately (no animated reveal), and hover still works', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    // Under reduced motion the blocking head script sets data-loader to
    // 'done' before Loader.tsx even mounts, so its own mount effect
    // returns early and never renders the dialog — there is no "Skip
    // intro" button to click here, unlike every other test in this file.
    await page.goto('./');

    // The animated path's shortest possible delay before its settle even
    // starts is 600ms (no-landing case) or 350ms (landing case), each
    // plus the 950ms settle itself — so settling well under that combined
    // floor proves no animation ran; reduced motion sets settled=1
    // synchronously, right after decode/fonts.
    await page.waitForFunction(
      (flagSet) => (document.querySelector('#hero-photo canvas') as HTMLElement | null)?.dataset.settled === flagSet,
      DOM_FLAG_SET,
      { timeout: 1300 }
    );
    const progress = await page.evaluate(
      () => (document.querySelector('#hero-photo canvas') as HTMLElement).dataset.progress
    );
    expect(progress).toBe('1');

    const box = await page.locator('#hero-photo canvas').boundingBox();
    expect(box).not.toBeNull();
    const cx = box!.x + box!.width / 2;
    const cy = box!.y + box!.height / 2;
    await page.mouse.move(cx, cy);
    await page.waitForTimeout(150);
    const pixel = await pixelAt(page, cx, cy);
    expect(
      isPureInkOrWhite(pixel),
      `pixel under the cursor was ${JSON.stringify(pixel)} — expected hover to still show a greyscale photo pixel under reduced motion`
    ).toBe(false);

    await context.close();
  });
});
