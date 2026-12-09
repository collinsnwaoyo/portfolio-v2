import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Nestwell case study renders with working live and clip links', async ({ page }) => {
  await page.goto('./work/nestwell/');
  await expect(page).toHaveTitle(/Nestwell/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A rent manager for my own co-living business');

  const liveLink = page.getByRole('link', { name: /Open the live product/ });
  await expect(liveLink).toHaveAttribute('href', 'https://nestwell-mocha.vercel.app');
  await expect(liveLink).toHaveAttribute('target', '_blank');

  const playButton = page.getByRole('button', { name: /Play the 30-second brief/ });
  await playButton.click();

  const dialog = page.getByRole('dialog', { name: 'Nestwell clip' });
  await expect(dialog).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(playButton).toBeFocused();

  await expect(page.getByText('Statuses are computed, never stored')).toBeVisible();
  await expect(page.getByText('Most months now, the first I hear of rent is the payment landing.')).toBeVisible();

  // A case-study page reveals its data-anim targets (titles, body text,
  // cards) via IntersectionObserver as they scroll into view. Scanning
  // right after the locator checks above — which only touched a couple
  // of sections — leaves everything further down still at its low-opacity
  // resting state, and axe correctly flags that transient state as
  // insufficient contrast. A real visitor reads the page by scrolling
  // through it, so do that first (same technique as
  // reveal-gradual-scroll.spec.ts) and scan the page at rest, not mid-reveal.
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
  // A fixed wait here isn't enough: BlockRenderer's prose/card blocks on
  // this page aren't wrapped in their own <section>, so revealFadeUp
  // (motion/reveal.ts) groups every one of them under a single
  // document.body-level trigger and staggers the whole page's worth of
  // blocks as one burst — the last one in that stagger can finish well
  // over a second after the first. Poll for every target to actually
  // reach its revealed state instead of guessing a timeout long enough.
  await page.waitForFunction(() => {
    const targets = document.querySelectorAll<HTMLElement>('[data-anim="body"], [data-anim="card"]');
    return [...targets].every((el) => el.dataset.revealed === '1');
  });

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('back link returns to the Case studies grid', async ({ page }) => {
  await page.goto('./work/nestwell/');
  const backLink = page.getByRole('link', { name: /Case studies/ });
  await expect(backLink).toHaveAttribute('href', '/portfolio-v2/#case-studies');
});
