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

// "snapshot: Nestwell case study" moved to tests/e2e/nestwell-snapshot.spec.ts
// and into the serial motion gate — it's the one visual snapshot here that
// measures real elapsed settle time (a live scrub), not just a static
// layout at a fixed scroll position like every other test in this file.
