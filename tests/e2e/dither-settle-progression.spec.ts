import { test, expect, type Page } from '@playwright/test';

// Part 3, Step 10 follow-up: in production the dither settle snapped
// straight from the photo to the fully-settled dither instead of
// animating. Cause: waitForHeroPhotoLanding (motion/engine.ts) treated
// any data-loader value other than 'pending' as "no loader", but
// Loader.tsx sets 'running' at mount — and motion/dither.ts's start()
// awaits img.decode() and document.fonts.ready before ever checking, so
// by the time it asked, data-loader already read 'running' and the gate
// resolved animate:false, skipping the whole animation. A late
// subscriber could also simply miss the landing event. Fixed with a
// stored promise (motion/engine.ts) subscribed to before the
// decode/fonts await (motion/dither.ts), and — for paths with no
// landing to wait for at all (a return visit, a reload) — the settle
// still plays, just starting 600ms after the portrait itself is
// visible instead of from a landing signal.
//
// This samples canvas.dataset.progress (motion/dither.ts's own
// plain-DOM read of its settle progress) at +100ms, +500ms and +900ms
// after the settle visibly starts (the first moment progress reads
// above 0) and asserts it climbs across the three samples — the bug's
// signature was 0, 0, then 1 all at once, not a gradual increase.

async function waitForSettleStartThenSample(page: Page) {
  // Poll for the first non-zero progress reading rather than assuming
  // a fixed delay from navigation — decode()/fonts.ready timing varies
  // enough across runs that a guessed absolute timestamp would be
  // fragile; the moment progress first leaves 0 is itself the actual
  // "the settle started" signal this test needs.
  const settleStartedAt = await page.evaluate(() => {
    return new Promise<number>((resolve) => {
      const t0 = performance.now();
      const poll = () => {
        const canvas = document.querySelector('#hero-photo canvas') as HTMLCanvasElement | null;
        const p = canvas ? parseFloat(canvas.dataset.progress ?? '0') : 0;
        if (p > 0) {
          resolve(performance.now() - t0);
          return;
        }
        if (performance.now() - t0 > 15000) {
          resolve(-1);
          return;
        }
        setTimeout(poll, 10);
      };
      poll();
    });
  });
  expect(settleStartedAt, 'the dither settle never started (progress stayed at 0)').toBeGreaterThan(0);

  const readings: number[] = [];
  const t0 = Date.now();
  for (const offset of [100, 500, 900]) {
    const elapsed = Date.now() - t0;
    const wait = Math.max(0, offset - elapsed);
    await page.waitForTimeout(wait);
    const progress = await page.evaluate(() => {
      const canvas = document.querySelector('#hero-photo canvas') as HTMLCanvasElement | null;
      return canvas ? parseFloat(canvas.dataset.progress ?? '0') : 0;
    });
    readings.push(progress);
  }
  return readings;
}

test.describe('Step 10: the dither settle animates, it never snaps', () => {
  test('on /?intro (forced loader play-through)', async ({ page }) => {
    test.setTimeout(30_000);
    await page.goto('./?intro');
    const [p1, p2, p3] = await waitForSettleStartThenSample(page);

    expect(p1, `progress readings were [${p1}, ${p2}, ${p3}]`).toBeLessThan(1);
    expect(p2, `progress didn't increase from +100ms to +500ms: [${p1}, ${p2}, ${p3}]`).toBeGreaterThan(p1);
    expect(p3, `progress didn't increase from +500ms to +900ms: [${p1}, ${p2}, ${p3}]`).toBeGreaterThanOrEqual(p2);
  });

  test('on a fresh visit (no ?intro, loader plays normally)', async ({ page }) => {
    test.setTimeout(30_000);
    await page.goto('./');
    const [p1, p2, p3] = await waitForSettleStartThenSample(page);

    expect(p1, `progress readings were [${p1}, ${p2}, ${p3}]`).toBeLessThan(1);
    expect(p2, `progress didn't increase from +100ms to +500ms: [${p1}, ${p2}, ${p3}]`).toBeGreaterThan(p1);
    expect(p3, `progress didn't increase from +500ms to +900ms: [${p1}, ${p2}, ${p3}]`).toBeGreaterThanOrEqual(p2);
  });

  test('on a reload (no loader play-through to land from)', async ({ page }) => {
    test.setTimeout(30_000);
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    await page.waitForTimeout(300);
    await page.reload();

    const [p1, p2, p3] = await waitForSettleStartThenSample(page);

    expect(p1, `progress readings were [${p1}, ${p2}, ${p3}]`).toBeLessThan(1);
    expect(p2, `progress didn't increase from +100ms to +500ms: [${p1}, ${p2}, ${p3}]`).toBeGreaterThan(p1);
    expect(p3, `progress didn't increase from +500ms to +900ms: [${p1}, ${p2}, ${p3}]`).toBeGreaterThanOrEqual(p2);
  });
});
