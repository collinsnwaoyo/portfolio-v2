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


// Replaces a fixed post-scroll delay: a snapshot taken at a fixed delay
// after scrolling in can land on any point of a reveal's own tween (found
// chasing the My work @390 baseline — the Case studies heading, barely
// visible at the bottom edge, was caught mid-tween in one build and
// pre-tween in the next, a one-pixel-timing-shift-sized difference with
// no code regression behind it). Settled means two things, both true:
// no running Web Animation (document.getAnimations(), covers the CSS
// opacity/transform transitions ScrollTheme and the loader use) and no
// active GSAP tween (window.__motionDebug.gsap — set once loadMotion()
// resolves, motion/engine.ts — via gsap.globalTimeline.getChildren(true,
// true, false).some(t => t.isActive()), covers every motion/reveal.ts
// entrance). Checked twice, 100ms apart, so a genuinely still frame
// between two tweens in the same stagger doesn't read as "done" — if
// settled again after the wait, it is. A 5s budget throws (failing the
// test with a clear message) rather than falling through to a screenshot
// taken mid-animation, which would just move this same flakiness into
// the pixel diff instead of catching it here.
async function waitForMotionSettled(page: import('@playwright/test').Page) {
  await page.evaluate(async () => {
    // Infinite-loop decoration (Hero's skills marquee, a disc's idle spin)
    // is deliberately excluded from both checks below — it never finishes
    // by design, so it would make every page "never settled." Only a
    // finite-duration animation/tween (an entrance) counts.
    function isSettled(): boolean {
      const stillRunning = document
        .getAnimations()
        .some((a) => a.effect?.getTiming().iterations !== Infinity);
      if (stillRunning) return false;
      const gsap = (
        window as unknown as {
          __motionDebug?: { gsap: { globalTimeline: { getChildren: (a: boolean, b: boolean, c: boolean) => Array<{ isActive: () => boolean; repeat: () => number }> } } };
        }
      ).__motionDebug?.gsap;
      if (gsap && gsap.globalTimeline.getChildren(true, true, false).some((t) => t.repeat() !== -1 && t.isActive())) return false;
      return true;
    }

    const deadline = performance.now() + 5000;
    while (performance.now() < deadline) {
      if (isSettled()) {
        await new Promise((r) => setTimeout(r, 100));
        if (isSettled()) return;
      }
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error('motion did not settle within 5000ms (document.getAnimations() or gsap.globalTimeline still active)');
  });
}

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
  await waitForMotionSettled(page);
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

// "snapshot: Nestwell case study" moved to tests/e2e/nestwell-snapshot.spec.ts
// and into the serial motion gate — it's the one visual snapshot here that
// measures real elapsed settle time (a live scrub), not just a static
// layout at a fixed scroll position like every other test in this file.
