import { test, expect } from '@playwright/test';

// One test per conflict flagged in MOTION_AUDIT.md §3 (A-F), each written
// to fail today and pass once Part 3 fixes it — except where noted, since
// not every conflict has an observable runtime symptom (see the report
// sent alongside this file for which ones don't, and why).

// ---- A. Two owners of scroll position on `pageshow` ----

test('A: a bfcache-style pageshow does not blindly reset scroll to 0', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  // Let the scroll-save listener (ScrollTheme) persist this position.
  await page.waitForTimeout(150);

  // Simulate a bfcache restore: dispatch the same event browsers fire when
  // a page is served from the back/forward cache. app/layout.tsx's inline
  // script listens for this and calls toTop() unconditionally; ScrollTheme
  // only sets a flag on it and does not itself re-run its restore effect
  // from a bare pageshow (only from a pathname change).
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pageshow'));
  });
  await page.waitForTimeout(100);

  const scrollY = await page.evaluate(() => window.scrollY);
  // Today: layout.tsx's handler always wins and this is 0. Once fixed,
  // a pageshow with no accompanying navigation should leave scroll alone
  // (or restore the saved position), never force it to 0.
  expect(scrollY).toBeGreaterThan(0);
});

// ---- B. Entrance and exit tweens both own y/opacity on the same elements ----

test('B: a card never sits at a mid-flight opacity after both its entrance and exit windows have passed', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});

  // Scroll straight to the bottom in one jump, forcing every section's
  // entrance (top 85%) and exit (bottom 90% -> bottom 30%) windows to be
  // crossed in rapid succession, then settle.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
  await page.waitForTimeout(800);

  const offenders = await page.evaluate(() => {
    const bad: string[] = [];
    document.querySelectorAll<HTMLElement>('[data-anim="card"], [data-anim="body"]').forEach((el) => {
      const op = Number(getComputedStyle(el).opacity);
      // Valid resting values are the entrance's final 1 or the exit's
      // final 0.4 — anything strictly between (and not actively
      // mid-scrub, since we've stopped scrolling and waited) means two
      // tweens left it in a value neither one intended as a rest state.
      if (op > 0.02 && op < 0.98 && Math.abs(op - 0.4) > 0.05) {
        bad.push(`${el.className}: opacity=${op}`);
      }
    });
    return bad;
  });

  expect(offenders).toEqual([]);
});

// ---- F. NestwellClip's camera system never touches anything outside its own canvas ----

test('F: the clip\'s rAF-driven camera never writes inline styles outside its own screen element', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.locator('#work').scrollIntoViewIfNeeded();

  const outsideWrites = await page.evaluate(async () => {
    // Scope to the TV placement's own root, not document.body — MyWork's
    // disc row and the rest of the page sit entirely outside this root, so
    // nothing there can ever be mistaken for a camera-system write. The
    // caption band (Player.tsx's captionsRef) is a documented, deliberate
    // exception: NestwellClip.render() writes into it directly because the
    // caller places it outside the picture on purpose (see NestwellClip.tsx's
    // own comment on captionsRef) — it's a caption concern, not the camera.
    const tvRoot = document.querySelector('#work [class*="tvWrap"]') ?? document.querySelector('#work');
    const screenEl = document.querySelector('#work [class*="screen"]');
    const captionsEl = document.querySelector('#work [class*="captionText"]');
    if (!tvRoot || !screenEl) return ['setup-failed: tvRoot or screenEl not found'];

    const offenders = new Set<string>();
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        const target = m.target as HTMLElement;
        if (screenEl.contains(target)) continue;
        if (captionsEl && (target === captionsEl || captionsEl.contains(target))) continue;
        offenders.add(target.tagName + '.' + target.className);
      }
    });
    observer.observe(tvRoot, {
      attributes: true,
      attributeFilter: ['style', 'class'],
      subtree: true,
    });
    await new Promise((r) => setTimeout(r, 1500));
    observer.disconnect();
    return Array.from(offenders);
  });

  expect(outsideWrites).toEqual([]);
});

// ---- D. GSAP is fetched once per page regardless of how many sections trigger it ----
// Not "fails today" (loadMotion()'s cached promise already dedupes this),
// but worth locking in as a regression guard given six independent call
// sites each capable of triggering the import.

test('D: the GSAP bundle is only ever fetched once per page load', async ({ page }) => {
  const gsapRequests: string[] = [];
  page.on('request', (req) => {
    if (/gsap/i.test(req.url())) gsapRequests.push(req.url());
  });

  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.evaluate(async () => {
    const step = Math.max(400, window.innerHeight * 0.8);
    let y = 0;
    const max = document.documentElement.scrollHeight;
    while (y < max) {
      y += step;
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 100));
    }
  });
  await page.waitForTimeout(500);

  const uniqueChunks = new Set(gsapRequests.map((u) => u.split('?')[0]));
  // Each distinct GSAP submodule (core/ScrollTrigger/SplitText) is its own
  // chunk and is expected once; none should appear twice.
  const counts = new Map<string, number>();
  for (const u of gsapRequests.map((u) => u.split('?')[0])) {
    counts.set(u, (counts.get(u) ?? 0) + 1);
  }
  const duplicated = Array.from(counts.entries()).filter(([, n]) => n > 1);
  expect(duplicated).toEqual([]);
  void uniqueChunks;
});
