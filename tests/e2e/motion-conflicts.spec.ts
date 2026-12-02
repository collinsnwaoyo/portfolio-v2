import { test, expect } from '@playwright/test';
import { DiscAnim } from './helpers/state';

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

// ---- G. An instant jump past every reveal target still reveals all of them ----
// Not one of MOTION_AUDIT.md's original six — found while producing Part
// 3's approval recording. ScrollTrigger (plain create and batch alike)
// and an IntersectionObserver are both edge-triggered: a scroll made of
// a few large, discrete jumps can move an element from "below the fold"
// to "already scrolled past" without either one ever sampling the
// crossing in between, leaving the reveal stuck at its pre-paint hidden
// state forever. motion/reveal.ts's revealOnEnter now caches each
// pending reveal's absolute trigger-Y once (at setup and on
// ScrollTrigger's own `refresh` event) and compares it against
// window.scrollY on every ScrollTrigger tick — a level check, not an
// edge detector — so this must hold however abruptly the scroll happens.

test('G: an instant jump to the bottom of the page reveals every tile, card and row', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.waitForTimeout(300);

  // A single, instant jump — not a gradual scroll — straight past every
  // reveal target on the page in one go.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1200);

  const stuck = await page.evaluate((discAttr) => {
    const bad: string[] = [];
    // offsetParent is null for a display:none element (or ancestor) — on
    // narrow viewports the desktop disc row is display:none (the mobile
    // card rail replaces it), which is "not actually on screen here," not
    // "stuck hidden," so it's excluded everywhere below.
    document.querySelectorAll<HTMLElement>('[data-anim="tile"]').forEach((el) => {
      if (el.offsetParent === null) return;
      if (getComputedStyle(el).clipPath.includes('100%')) bad.push(`tile: ${el.className}`);
    });
    document.querySelectorAll<HTMLElement>('[data-anim="card"], [data-anim="body"]').forEach((el) => {
      if (el.offsetParent === null) return;
      if (Number(getComputedStyle(el).opacity) < 0.9) bad.push(`card/body: ${el.className}`);
    });
    document.querySelectorAll<HTMLElement>('[data-anim="row"]').forEach((el) => {
      if (el.offsetParent === null) return;
      if (Number(getComputedStyle(el).opacity) < 0.9) bad.push(`row: ${el.className}`);
    });
    document.querySelectorAll<HTMLElement>(`[data-anim="${discAttr}"]`).forEach((el) => {
      if (el.offsetParent === null) return;
      if (Number(getComputedStyle(el).opacity) < 0.9) bad.push(`disc: ${el.className}`);
    });
    return bad;
  }, DiscAnim.Disc);

  expect(stuck).toEqual([]);
});

// ---- D. GSAP is fetched once per page regardless of how many sections trigger it ----
// Not "fails today" (loadMotion()'s cached promise already dedupes this),
// but worth locking in as a regression guard given six independent call
// sites each capable of triggering the import. Checked via
// motion/engine.ts's own debug counters, not a network-request URL
// match — Turbopack names chunks by content hash, never "gsap", so a
// request-URL filter can silently match nothing and pass trivially
// (confirmed: that's exactly what this test used to do).

test('D: the GSAP bundle is only ever fetched once per page load, however many call sites ask', async ({
  page,
}) => {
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
  await page.waitForFunction(() => document.documentElement.dataset.gsapLoaded === '1', { timeout: 8_000 });
  await page.waitForTimeout(500);

  const counts = await page.evaluate(() => {
    const w = window as unknown as { __loadMotionCallCount?: number; __gsapImportCount?: number };
    return { loadMotionCalls: w.__loadMotionCallCount ?? 0, gsapImports: w.__gsapImportCount ?? 0 };
  });

  expect(counts.loadMotionCalls, 'loadMotion() was never called by any component').toBeGreaterThan(1);
  expect(counts.gsapImports, `GSAP's import() block ran ${counts.gsapImports} times, expected exactly once`).toBe(1);
});
