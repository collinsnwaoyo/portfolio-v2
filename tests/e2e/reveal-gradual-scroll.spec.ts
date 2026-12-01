import { test, expect } from '@playwright/test';

// Part 3 regression-safety gap (BEHAVIOURS.md item 6): the only existing
// "reveals never stay stuck" coverage was an instant jump straight to the
// bottom of the page (motion-conflicts.spec.ts "G") and the disc-specific
// 60-cold-load harness (disc-reveal-reliability.spec.ts) — neither
// exercises the ordinary case, a real visitor's gradual scroll, for every
// other data-anim target on the page (title/label/body/card/tile/row).

test('a gradual scroll through the whole page reveals every title, label, body, card, tile and row target, with none left stuck', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.waitForTimeout(300);

  // A real scroll, not an instant jump: enough steps, with a pause
  // between each, that every ScrollTrigger-driven reveal along the way
  // gets a genuine chance to fire as its target nears the viewport,
  // mirroring how a visitor actually scrolls rather than teleporting.
  await page.evaluate(async () => {
    const step = Math.max(300, window.innerHeight * 0.5);
    let y = 0;
    const max = document.documentElement.scrollHeight;
    while (y < max) {
      y += step;
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
  });
  await page.waitForTimeout(800);
  // Scroll back to the top before reading final state — this is checking
  // "did everything passed along the way end up revealed", not "is
  // everything still on screen right now".
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);

  const stuck = await page.evaluate(() => {
    const bad: string[] = [];
    const selectors = [
      '[data-anim="title"]',
      '[data-anim="label"]',
      '[data-anim="body"]',
      '[data-anim="card"]',
      '[data-anim="tile"]',
      '[data-anim="row"]',
    ];
    document.querySelectorAll<HTMLElement>(selectors.join(',')).forEach((el) => {
      // offsetParent is null for a display:none element (or ancestor) —
      // e.g. the mobile card rail on a desktop viewport, or vice versa —
      // "not on screen in this viewport" is not "stuck hidden".
      if (el.offsetParent === null) return;
      const cs = getComputedStyle(el);
      const opacity = Number(cs.opacity);
      const hidden = opacity < 0.9 || cs.clipPath.includes('100%');
      if (hidden) bad.push(`${el.tagName}.${el.className} opacity=${opacity} clip-path=${cs.clipPath}`);
    });
    return bad;
  });

  expect(stuck, `stuck-hidden after a gradual scroll-through: ${JSON.stringify(stuck, null, 2)}`).toEqual([]);
});
