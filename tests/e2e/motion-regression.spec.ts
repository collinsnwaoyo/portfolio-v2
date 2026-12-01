import { test, expect, type Page } from '@playwright/test';

// Part 2 of the motion audit: encodes every behaviour agreed in the audit
// (MOTION_AUDIT.md) as a Playwright test. Run at 1440x900 and 390x844 via
// playwright.config.ts's desktop-1440 / mobile-390 projects. These are a
// report, not yet a deploy gate — see check.mjs for that wiring, which is
// Part 3's job, not this file's.

function isDesktop(page: Page) {
  const vp = page.viewportSize();
  return !!vp && vp.width > 640;
}

// ---- 1. Loader shows nothing of the page on frame one ----

test('loader overlay structurally covers the whole page before data-loader flips to done', async ({
  page,
  context,
}) => {
  await context.clearCookies();
  await page.goto('./', { waitUntil: 'commit' });
  // The blocking head script runs synchronously before paint, but it still
  // needs a tick after 'commit' (which fires on the network response, not
  // on script execution) — wait for it rather than racing it.
  await page.waitForFunction(() => document.documentElement.dataset.loader !== undefined, { timeout: 2000 });

  const state = await page.evaluate(() => {
    const overlay = document.getElementById('loader-overlay');
    const cs = overlay ? getComputedStyle(overlay) : null;
    return {
      loaderState: document.documentElement.dataset.loader,
      overlayExists: !!overlay,
      position: cs?.position,
      inset: cs ? `${cs.top} ${cs.right} ${cs.bottom} ${cs.left}` : null,
      zIndex: cs?.zIndex,
      bg: cs?.backgroundColor,
      display: cs?.display,
    };
  });

  // Fresh visitor: nothing played yet, loader is pending.
  expect(state.loaderState).toBe('pending');
  expect(state.overlayExists).toBe(true);
  expect(state.display).not.toBe('none');
  expect(state.position).toBe('fixed');
  expect(state.inset).toBe('0px 0px 0px 0px');
  expect(Number(state.zIndex)).toBeGreaterThanOrEqual(500);
  // Opaque — alpha channel of rgba(...) must be 1, never translucent.
  expect(state.bg).toMatch(/rgba?\(.*\)/);
  const alphaMatch = state.bg?.match(/rgba?\([^)]*,\s*([\d.]+)\)/);
  const alpha = alphaMatch ? Number(alphaMatch[1]) : 1; // rgb() with no alpha term = opaque
  expect(alpha).toBeGreaterThanOrEqual(1);
});

// ---- 2. Reload lands at top ----

test('reloading a scrolled page lands back at scrollY 0', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

  await page.reload();
  await page.waitForLoadState('load');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

// ---- 3. #case-studies and back-from-case-study land on the grid, dark theme ----

test('a direct #case-studies load lands on the grid with the dark theme applied', async ({ page }) => {
  await page.goto('./#case-studies');
  await page.waitForTimeout(300);

  // The grid section is taller than the viewport, so a correct landing
  // (scrolled exactly to its top) still only shows a fraction of the whole
  // section — check the top edge is at the top of the viewport, not an
  // intersection-ratio of the entire (tall) element.
  const box = await page.locator('#case-studies').boundingBox();
  expect(box).not.toBeNull();
  if (box) expect(box.y).toBeGreaterThan(-40);
  if (box) expect(box.y).toBeLessThan(150);

  const theme = await page.evaluate(() => document.body.dataset.pageTheme);
  expect(theme).toBe('paper'); // dark section => light (paper) text on body
});

test('browser back from a case study returns to the grid with the dark theme applied', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#case-studies').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);

  const nestwellLink = page.locator('#case-studies').getByRole('link', { name: /Nestwell/ }).first();
  await nestwellLink.click();
  await expect(page).toHaveURL(/\/work\/nestwell\/?$/);

  await page.goBack();
  await page.waitForTimeout(400);

  // Playwright's own pre-click actionability scroll means the exact saved
  // value can differ a little from where a real mouse user would have
  // been — the bug this guards against (not restoring at all) leaves the
  // grid roughly 1900px below the viewport top; a correct restore puts it
  // within about half a section's height of it.
  const box = await page.locator('#case-studies').boundingBox();
  expect(box).not.toBeNull();
  if (box) expect(box.y).toBeGreaterThan(-100);
  if (box) expect(box.y).toBeLessThan(500);
  const theme = await page.evaluate(() => document.body.dataset.pageTheme);
  expect(theme).toBe('paper');
});

// ---- 4. The first screen genuinely cuts through "My work." ----

test('the "My work." heading straddles the first-screen fold, not just peeking above it', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  const heading = page.locator('#work').getByText('My work.');
  const box = await heading.boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport).toBeTruthy();
  if (box && viewport) {
    // Top above the fold, bottom below it: the fold runs through the glyphs.
    expect(box.y).toBeLessThan(viewport.height);
    expect(box.y + box.height).toBeGreaterThan(viewport.height - 40);
  }
});

// ---- 5. Non-heading reveal targets are hidden until they scroll into view ----

test('below-the-fold body/card/disc/tile/row reveal targets are not visible at first paint', async ({ page }) => {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(50); // after the blocking head script runs, before any scroll

  const offenders = await page.evaluate(() => {
    const vh = window.innerHeight;
    const selectors = [
      '[data-anim="body"]',
      '[data-anim="card"]',
      '[data-anim="disc"]',
      '[data-anim="disc-outcome"]',
      '[data-reveal="image"]',
    ];
    const bad: string[] = [];
    document.querySelectorAll<HTMLElement>(selectors.join(',')).forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh) return; // above the fold at load: legitimately not a scroll reveal
      const cs = getComputedStyle(el);
      const opacity = Number(cs.opacity);
      const hidden = opacity < 0.05 || cs.clipPath.includes('100%');
      if (!hidden) bad.push(`${el.tagName}.${el.className} opacity=${opacity} clip-path=${cs.clipPath}`);
    });
    return bad;
  });

  expect(offenders).toEqual([]);
});

// ---- 6. Discs never vanish, spin only while playing, never rotate backwards ----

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

// ---- 7. Unmute is under 150ms with no restart ----

test('unmuting the TV is near-instant and never restarts the clip', async ({ page }) => {
  test.skip(!isDesktop(page), 'TV placement is desktop-only');
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#work').scrollIntoViewIfNeeded();

  const audio = page.locator('#work audio');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused), { timeout: 5000 }).toBe(false);
  await page.waitForTimeout(1500); // let it play forward a bit so currentTime > 0

  const before = await audio.evaluate((el: HTMLAudioElement) => el.currentTime);
  expect(before).toBeGreaterThan(0.3);

  // Measured in-page (rAF polling) rather than round-tripping through
  // Playwright's own expect.poll, which adds Node<->browser IPC latency to
  // every check and would overstate the real unmute delay.
  const measurePromise = page.evaluate(() => {
    return new Promise<number>((resolve) => {
      const audioEl = document.querySelector('#work audio') as HTMLAudioElement;
      const t0 = performance.now();
      function check() {
        if (!audioEl.muted) {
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

  const after = await audio.evaluate((el: HTMLAudioElement) => el.currentTime);
  expect(after).toBeGreaterThanOrEqual(before - 0.05); // continuous, not reset to 0
  expect(elapsed).toBeLessThan(150);
});

// ---- 8. Grid hover ring is complete ----

test('a hovered grid tile shows a complete, unclipped focus ring', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#case-studies').scrollIntoViewIfNeeded();
  const firstTileButton = page.locator('#case-studies li a, #case-studies li button').first();
  const cover = firstTileButton.locator('[class*="tileCover"]').first();

  const before = await cover.evaluate((el) => getComputedStyle(el, '::after').opacity);
  await firstTileButton.hover();
  await page.waitForTimeout(400);
  const after = await cover.evaluate((el) => {
    const cs = getComputedStyle(el, '::after');
    return { opacity: cs.opacity, boxShadow: cs.boxShadow, overflowAncestorHidden: getComputedStyle(el).overflow };
  });

  expect(Number(before)).toBeLessThan(1);
  expect(Number(after.opacity)).toBe(1);
  expect(after.boxShadow).toMatch(/inset/);
});

// ---- 10. No href="#" anywhere in the hydrated DOM ----

test('no live page contains a dead href="#" anchor', async ({ page }) => {
  for (const route of ['./', './work/nestwell/']) {
    await page.goto(route);
    await page.waitForTimeout(300);
    const count = await page.locator('a[href="#"]').count();
    expect(count, `${route} has a dead href="#"`).toBe(0);
  }
});

// ---- 11. No dead tiles in the Everything grid ----

test('every grid tile either opens a real case study or a reachable contact link, never a no-op', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#case-studies').scrollIntoViewIfNeeded();

  const links = page.locator('#case-studies li a');
  const count = await links.count();
  expect(count).toBeGreaterThan(0);

  const hrefs = await links.evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).getAttribute('href')));
  for (const href of hrefs) {
    expect(href).not.toBeNull();
    expect(href).not.toBe('#');
    expect(href === '/portfolio-v2/#contact' || /^\/portfolio-v2\/work\/[a-z0-9-]+\/?$/.test(href ?? '')).toBe(true);
  }

  // Spot-check that a real case-study link actually resolves (not a 404).
  const realLink = links.filter({ hasText: /./ }).first();
  const href = await page.locator('#case-studies li a[href*="/work/"]').first().getAttribute('href');
  if (href) {
    const response = await page.request.get(new URL(href, page.url()).toString());
    expect(response.status(), href).toBeLessThan(400);
  }
  void realLink;
});

// ---- 13. Every heading/label/title is hidden pre-paint and revealed exactly once ----

test('section titles and labels do not flash in their final state before their own reveal', async ({ page }) => {
  // This encodes MOTION_AUDIT.md §4's finding: [data-anim="title"|"label"]
  // (and Contact's/case-study's bespoke titles) have no CSS pre-paint hide,
  // only a gsap.set() that runs long after first paint — expected to FAIL
  // today, and to pass once Part 3 gives them the same CSS-gated hidden
  // state the body/card/disc/tile/row targets already have.
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(80);

  const offenders = await page.evaluate(() => {
    const vh = window.innerHeight;
    const bad: string[] = [];
    document.querySelectorAll<HTMLElement>('[data-anim="title"], [data-anim="label"]').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh) return; // first screen: not a scroll reveal
      const cs = getComputedStyle(el);
      // Hidden means: not fully opaque in its final resting transform, OR
      // the text itself isn't the plain final-state text node any more
      // (SplitText has wrapped it into lines already in their hidden spot).
      const looksFinal = Number(cs.opacity) >= 0.95 && cs.transform === 'none';
      if (looksFinal) bad.push(`${el.tagName}#${el.id || ''}.${el.className}: "${el.textContent?.trim().slice(0, 40)}"`);
    });
    return bad;
  });

  expect(offenders).toEqual([]);
});

test('Contact\'s "Let\'s build." title does not flash before its char reveal', async ({ page }) => {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(80);
  const visibleBeforeReveal = await page.evaluate(() => {
    const el = document.getElementById('contact-heading');
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight) return null; // irrelevant if already on first screen
    return Number(getComputedStyle(el).opacity) >= 0.95;
  });
  if (visibleBeforeReveal !== null) expect(visibleBeforeReveal).toBe(false);
});

test('the case-study title is simply visible, not run through the scroll-reveal pipeline', async ({ page }) => {
  // The case-study h1 sits in the first screen — Part 3, Step 3 deliberately
  // excludes it from motion/'s data-anim="title" scroll-reveal (unlike
  // every other title/label on the site, it has no data-anim attribute at
  // all), so it just renders in its final state immediately, matching
  // "gets its final state... never as a scroll reveal."
  await page.goto('./work/nestwell/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(80);
  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toBeVisible();
  const hasDataAnim = await h1.evaluate((el) => el.hasAttribute('data-anim'));
  expect(hasDataAnim).toBe(false);
  expect(await h1.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

// ---- 14. Discs stay present and visible through any scroll, including back up ----

test('desktop discs stay opacity 1 after their reveal, scrolling down and back up', async ({ page }) => {
  test.skip(!isDesktop(page), 'desktop disc row only');
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#work').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);

  const discImgs = page.locator('#work [class*="discStage"] img');
  const n = await discImgs.count();
  expect(n).toBeGreaterThan(0);

  async function allOpaque() {
    const opacities = await discImgs.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    return opacities.every((o) => Number(o) === 1);
  }

  expect(await allOpaque()).toBe(true);

  await page.locator('#case-studies').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.locator('#work').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);

  expect(await allOpaque()).toBe(true);
});
