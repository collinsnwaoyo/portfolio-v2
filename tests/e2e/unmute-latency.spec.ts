import { test, expect, type Page } from '@playwright/test';

// MOTION_AUDIT.md requirement 7: unmuting the TV is near-instant (under
// 150ms) and never restarts the clip. Split out of motion-regression.spec.ts
// into its own file and into the serial motion gate (regression-safety
// request #1): check:motion's --repeat-each=10 caught this failing 2/10
// times when it ran as part of motion-regression.spec.ts's parallel
// group, confirmed to be contention — a clean 10/10 once re-run alone —
// the same character as every other sub-150ms timing budget this pass
// moved into playwright.config.ts's motion-serial-1440 project.

function isDesktop(page: Page) {
  const vp = page.viewportSize();
  return !!vp && vp.width > 640;
}

test('unmuting the TV is near-instant and never restarts the clip', async ({ page }) => {
  test.skip(!isDesktop(page), 'TV placement is desktop-only');
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#work').scrollIntoViewIfNeeded();

  // The TV's audio used to live on a dedicated <audio> element synced
  // alongside a canvas-rendered clip (NestwellClip, the old rAF-driven
  // renderer). VideoClip (components/Clip/VideoClip.tsx) replaced that
  // with a single real <video>, encoded clip + audio track together —
  // there is no separate <audio> element to find any more, so this now
  // reads the same muted/paused/currentTime state off the <video> itself.
  const clip = page.locator('#work video');
  await expect.poll(() => clip.evaluate((el: HTMLVideoElement) => el.paused), { timeout: 5000 }).toBe(false);
  await page.waitForTimeout(1500); // let it play forward a bit so currentTime > 0

  const before = await clip.evaluate((el: HTMLVideoElement) => el.currentTime);
  expect(before).toBeGreaterThan(0.3);

  // Measured in-page (rAF polling) rather than round-tripping through
  // Playwright's own expect.poll, which adds Node<->browser IPC latency to
  // every check and would overstate the real unmute delay.
  const measurePromise = page.evaluate(() => {
    return new Promise<number>((resolve) => {
      const videoEl = document.querySelector('#work video') as HTMLVideoElement;
      const t0 = performance.now();
      function check() {
        if (!videoEl.muted) {
          resolve(performance.now() - t0);
        } else {
          requestAnimationFrame(check);
        }
      }
      requestAnimationFrame(check);
    });
  });
  await page.getByRole('button', { name: 'Turn sound on' }).click();
  const elapsed = await measurePromise;

  const after = await clip.evaluate((el: HTMLVideoElement) => el.currentTime);
  expect(after).toBeGreaterThanOrEqual(before - 0.05); // continuous, not reset to 0
  expect(elapsed).toBeLessThan(150);
});
