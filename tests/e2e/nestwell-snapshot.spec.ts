import { test, expect } from '@playwright/test';

// Split out of motion-snapshots.spec.ts into its own file and into the
// serial motion gate (post-merge follow-up): this is the one visual
// snapshot that measures real elapsed time to settle (not just a
// static layout at a fixed scroll position, like every other test in
// that file) — a fullPage capture of a page whose [data-parallax] is a
// live scrub, confirmed clean 10/10 and 30/30 in true isolation but
// occasionally flaking under full 6-worker parallel contention even
// after KNOWN_ISSUES.md #1's scrub-kill fix, the same character as
// every other test already living here (disc-spin.spec.ts,
// grid-hover-ring-edges.spec.ts, unmute-latency.spec.ts).

test('snapshot: Nestwell case study', async ({ page }) => {
  // A fullPage screenshot of a page with scroll-triggered (once:true)
  // reveals and count-ups is only stable once every one of them has
  // already fired — otherwise Playwright's own internal scrolling while
  // stitching the fullPage capture can trigger some of them mid-shot,
  // nondeterministically. Scroll all the way through first, then back to
  // the top, so every reveal has already settled before capturing.
  await page.goto('./work/nestwell/');
  // GSAP (and with it, every reveal wire-up in motion/index.tsx) loads
  // asynchronously and only starts once idle/first-scroll fires — wait
  // for it before scrolling through, so the scroll-through below
  // actually has something listening for each target's intersection
  // instead of racing it.
  await page.waitForFunction(() => document.documentElement.dataset.gsapLoaded === '1', { timeout: 10_000 });
  await page.evaluate(async () => {
    const step = Math.max(400, window.innerHeight * 0.8);
    let y = 0;
    const max = document.documentElement.scrollHeight;
    while (y < max) {
      y += step;
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  // This page's gallery and card images are real decoded AVIF/WebP
  // files (not the inert placeholder divs this snapshot used to
  // capture) — the scroll-through above has already brought every
  // lazy-loaded image into view; wait for all of them to actually
  // finish decoding before anything else.
  await page.waitForFunction(() =>
    Array.from(document.images).every((img) => img.complete && img.naturalWidth > 0)
  );
  // A fixed settle wait is a floor, not a guarantee: this page now
  // carries more [data-anim="row"]/[data-reveal="image"] targets (the
  // new gallery image and the four card images) than it did when that
  // margin was tuned, and a reveal's own CSS transition finishing a
  // frame after a fixed wait shows up as antialiasing noise on
  // whatever text sits nearby — not a layout shift, just enough to
  // trip the screenshot's pixel match. Wait for every reveal target
  // this page actually uses to report itself complete (set by
  // motion/reveal.ts's revealRows/revealFadeUp/revealImage) rather
  // than guessing a longer fixed delay.
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll('[data-anim="row"], [data-anim="body"], [data-reveal="image"]')).every(
      (el) => (el as HTMLElement).dataset.revealed === '1'
    )
  );

  // [data-parallax] is a scrub, not a one-shot reveal — it continuously
  // tracks live scroll position, so Playwright's own internal
  // re-scrolling while stitching a fullPage capture nudges it a sub-pixel
  // or two between the two "stability" screenshots the assertion takes,
  // even with it masked (KNOWN_ISSUES.md #1). Kill its own ScrollTrigger
  // outright, right before capturing, rather than relying on a mask —
  // nothing left to move, so nothing left to flake on. motion/engine.ts's
  // __motionDebug exposes the live ScrollTrigger class for exactly this
  // (test-only; production code never reads it).
  await page.evaluate(() => {
    type STInstance = { vars: { trigger?: unknown }; kill: () => void };
    type MotionDebug = { ScrollTrigger: { getAll: () => STInstance[] } };
    const debug = (window as unknown as { __motionDebug?: MotionDebug }).__motionDebug;
    const parallaxEl = document.querySelector('[data-parallax]');
    debug?.ScrollTrigger.getAll().forEach((st) => {
      if (st.vars.trigger === parallaxEl) st.kill();
    });
  });

  await expect(page).toHaveScreenshot('nestwell-case-study.png', {
    fullPage: true,
    // Still masked too, belt-and-suspenders: kill() stops further
    // updates but doesn't guarantee reverting to a pristine untransformed
    // state, and this page's layout — not this element's exact frozen
    // offset — is what the snapshot is for (same reasoning as the TV
    // mask in motion-snapshots.spec.ts's "My work" snapshot).
    mask: [page.locator('[data-parallax]')],
  });
});
