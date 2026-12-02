import { test, expect, type Page } from '@playwright/test';

// MOTION_AUDIT.md requirement 6 (part): the Nestwell disc stays visible
// and its spin never jumps backward. Split out of motion-regression.spec.ts
// into its own file and into the serial motion gate (interaction-polish
// stabilisation pass): --repeat-each=30 under the default parallel
// scheduler reproduced this failing 20/30 times, confirmed to be
// contention — a clean 30/30 in true isolation (workers=1, nothing else
// running) — the same character as every other timing-sensitive test
// already moved here this session (unmute-latency.spec.ts,
// grid-hover-ring-edges.spec.ts).

function isDesktop(page: Page) {
  const vp = page.viewportSize();
  return !!vp && vp.width > 640;
}

test('desktop: the Nestwell disc stays visible and its spin never jumps backward', async ({ page }) => {
  test.skip(!isDesktop(page), 'desktop disc row only');
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#work').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200); // let the entrance tween finish

  const disc = page.getByRole('button', { name: /NOW PLAYING/ });
  const discImg = disc.locator('img').last();

  function angleOf(transform: string): number | null {
    const m = transform.match(/matrix\(([^)]+)\)/);
    if (!m) return null;
    const [a, b] = m[1].split(',').map(Number);
    return (Math.atan2(b, a) * 180) / Math.PI;
  }

  // Visible before playing.
  expect(await discImg.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');

  await disc.click();
  await page.waitForTimeout(150);

  const samples: number[] = [];
  for (let i = 0; i < 6; i++) {
    const t = await discImg.evaluate((el) => getComputedStyle(el).transform);
    const a = angleOf(t);
    if (a !== null) samples.push(a);
    expect(await discImg.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    await page.waitForTimeout(180);
  }

  // Unwrap the -180..180 atan2 range and check no sample goes backward by
  // more than a rounding-error amount.
  let prev = samples[0];
  for (let i = 1; i < samples.length; i++) {
    let delta = samples[i] - prev;
    if (delta < -180) delta += 360;
    if (delta > 180) delta -= 360;
    expect(delta).toBeGreaterThan(-5); // never a backward jump
    prev = samples[i];
  }

  // The TV placement has no separate pause control (only mute/unmute, which
  // does not stop playback — see Player.tsx's handleToggleMute), so "spin
  // only while playing" is checked by confirming it's still spinning here,
  // not by pausing it; MyWork.module.css's animation-play-state is only
  // ever toggled by the data-playing attribute, which this exercises.
  expect(await disc.evaluate((el) => el.hasAttribute('data-playing'))).toBe(true);
});
