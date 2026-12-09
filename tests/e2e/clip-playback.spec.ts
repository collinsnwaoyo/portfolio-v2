import { test, expect } from '@playwright/test';
import { clips } from '../../content/clipCaptions';

// The old clip.webm files were full-range yuvj420p, which Chromium's VP9
// decoder rejects outright (PIPELINE_ERROR_DECODE) — the element existed
// and had a source, but never actually produced a frame. Checking for the
// element isn't enough; this checks currentTime genuinely advances.
for (const { slug } of Object.values(clips)) {
  for (const format of ['webm', 'mp4'] as const) {
    test(`${slug} clip.${format} actually plays past 0.5s in Chromium`, async ({ page }) => {
      await page.goto('./');
      await page.setContent(`<video id="v" muted playsinline autoplay>
        <source src="clips/${slug}/clip.${format}" type="video/${format === 'webm' ? 'webm' : 'mp4'}" />
      </video>`);

      const video = page.locator('#v');
      await expect(video).toHaveJSProperty('error', null);

      await expect
        .poll(
          async () => video.evaluate((el: HTMLVideoElement) => el.currentTime),
          { timeout: 10_000, message: `${slug} clip.${format} never advanced past 0.5s` },
        )
        .toBeGreaterThan(0.5);
    });
  }
}
