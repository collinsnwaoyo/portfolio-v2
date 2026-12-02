import { test, expect } from '@playwright/test';

// Visual snapshots at fixed scroll positions, so a motion-layer rebuild
// (Part 3) that accidentally changes layout gets caught even though this
// audit's other tests are behavioural, not visual. These are layout
// snapshots, not motion snapshots — MOTION_AUDIT.md's own tests cover the
// motion itself — so each one waits for its section's entrance to settle
// rather than emulating reduced motion: emulateMedia({reducedMotion}) was
// tried first but crashes the browser context in this environment
// (Playwright 1.65.1 / win32 — reproduced in isolation, not an app bug),
// so settling is done the plain way, by waiting after scrolling in.
//
// First run creates the baseline (test-results / committed separately);
// subsequent runs diff against it. Baselines are per-project (1440/390),
// since playwright.config.ts's desktop-1440 / mobile-390 projects already
// give this file two viewports for free.


async function landOn(page: import('@playwright/test').Page, selector: string) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.waitForTimeout(300);
  // A gradual scroll, not scrollIntoViewIfNeeded()'s instant jump: motion/'s
  // reveals are scroll-triggered (ScrollTrigger + batch, once:true), and an
  // instant jump to a point already past a target's trigger zone can leave
  // it stuck at its pre-paint hidden state rather than firing the reveal —
  // a real (if narrow) gap this rebuild's own scroll handling doesn't hit,
  // since a real user always arrives by scrolling through, never by
  // teleporting. Scrolling gradually here is what makes the snapshot match
  // what a real visit actually looks like.
  const target = page.locator(selector).first();
  const targetY = await target.evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 24);
  await page.evaluate(async (destY) => {
    const start = window.scrollY;
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      window.scrollTo(0, start + ((destY - start) * i) / steps);
      await new Promise((r) => setTimeout(r, 60));
    }
  }, targetY);
  await page.waitForTimeout(1200);
}

test('snapshot: hero', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.waitForTimeout(1500);
  await expect(page).toHaveScreenshot('hero.png', { fullPage: false });
});

test('snapshot: My work', async ({ page }) => {
  await landOn(page, '#work');
  // The TV plays a live, time-driven clip (NestwellClip's own rAF loop,
  // not a CSS animation Playwright's animation-freezing can stop), so its
  // pixels never settle — mask it out. This snapshot is for the section's
  // layout (header, disc row, spacing), not the clip's own content.
  await expect(page).toHaveScreenshot('my-work.png', {
    fullPage: false,
    mask: [page.locator('#work [class*="tvWrap"]')],
  });
});

test('snapshot: Case studies grid', async ({ page }) => {
  await landOn(page, '#case-studies');
  await expect(page).toHaveScreenshot('case-studies-grid.png', { fullPage: false });
});

test('snapshot: What I do', async ({ page }) => {
  await landOn(page, 'text=Twenty-plus products');
  await expect(page).toHaveScreenshot('what-i-do.png', { fullPage: false });
});

test('snapshot: Contact', async ({ page }) => {
  await landOn(page, '#contact');
  await expect(page).toHaveScreenshot('contact.png', { fullPage: false });
});

test('snapshot: Nestwell case study', async ({ page }) => {
  // A fullPage screenshot of a page with scroll-triggered (once:true)
  // reveals and count-ups is only stable once every one of them has
  // already fired — otherwise Playwright's own internal scrolling while
  // stitching the fullPage capture can trigger some of them mid-shot,
  // nondeterministically. Scroll all the way through first, then back to
  // the top, so every reveal has already settled before capturing.
  await page.goto('./work/nestwell/');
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
  await page.waitForTimeout(1000);

  // [data-parallax] is a scrub, not a one-shot reveal — it continuously
  // tracks live scroll position, so Playwright's own internal
  // re-scrolling while stitching a fullPage capture nudges it a sub-pixel
  // or two between the two "stability" screenshots the assertion takes,
  // even with it masked (KNOWN_ISSUES.md #1). Kill its own ScrollTrigger
  // outright, right before capturing, rather than relying on a mask —
  // nothing left to move, so nothing left to flake on. motion/engine.ts's
  // __motionDebug exposes the live ScrollTrigger class for exactly this
  // (test-only; production code never reads it).
  await page.waitForFunction(() => document.documentElement.dataset.gsapLoaded === '1', { timeout: 10_000 });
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
    // mask in the "My work" snapshot).
    mask: [page.locator('[data-parallax]')],
  });
});
