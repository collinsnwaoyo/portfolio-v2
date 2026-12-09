import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { waitForLoaderState, LoaderState } from './helpers/state';

test('home page loads with the right fonts and no accessibility violations', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle(/Collins Nwaoyo/);

  const displayFamily = await page
    .getByTestId('font-display')
    .evaluate((el) => getComputedStyle(el).fontFamily);
  const bodyFamily = await page
    .getByTestId('font-body')
    .evaluate((el) => getComputedStyle(el).fontFamily);
  const monoFamily = await page
    .getByTestId('font-mono')
    .evaluate((el) => getComputedStyle(el).fontFamily);

  expect(displayFamily).toMatch(/Inter Tight/i);
  expect(bodyFamily).toMatch(/Inter/i);
  expect(monoFamily).toMatch(/JetBrains/i);

  // A fresh context plays the loader's full ~3.8s sequence (no ?intro,
  // no Skip intro click, nothing in localStorage) — a flat 1500ms wait
  // here used to run the scan while the loader's own curtain+meta text
  // were still on screen, and axe correctly flagged their (real, if
  // transient) insufficient contrast. Wait for the loader to actually
  // finish, then for fonts to settle, so the scan checks the page's
  // resting state, not a mid-sequence or mid-fade frame.
  await waitForLoaderState(page, LoaderState.Done, 10_000);
  await page.evaluate(() => document.fonts.ready);

  const results = await new AxeBuilder({ page })
    // My work's title/explainer sit at opacity 0.2 at rest — a deliberate
    // "ghost" state (Part 3, Step 8) that scrubs up to full contrast as
    // the page scrolls, not a static low-contrast design. axe has no way
    // to know that, and flags it as a resting color-contrast failure;
    // excluded here, not disabled globally, since the text itself stays
    // in the accessibility tree at every opacity and every other rule
    // still runs against it.
    //
    // [data-theme] sections used to be excluded here too: no section
    // paints its own background (document.body's shared, scroll-
    // position-driven --theme-bg/--theme-fg is the only one), so at
    // scroll 0 a themed section's background is still Light/Hero's,
    // not its own eventual one. Any text colour inside such a section
    // that was hardcoded for its *eventual* background (e.g. muted grey
    // chosen to read against Dark) failed contrast against the real,
    // still-Light background a static scan like this one sees. Rather
    // than exclude the symptom, every such colour now reads from
    // --theme-muted/--theme-subtle/--theme-muted-strong (styles/
    // tokens.css, driven by ScrollTheme.tsx) the same way --theme-bg/
    // --theme-fg already did — correct at Light (this scan) and at
    // Dark (the test below, and every real visitor) alike. This scan
    // now covers every themed section's resting text colour without
    // needing to skip them.
    .exclude('[data-scrub]')
    .analyze();
  expect(results.violations).toEqual([]);
});

test('every section passes an accessibility scan with its own theme actually applied', async ({ page }) => {
  // Six sections, each reached by its own gradual stepped scroll plus an
  // axe pass — comfortably 15-25s on an idle machine, but tight against
  // the 30s default under full-suite parallel load (confirmed: a
  // mobile-390 run at 25.2s passed while desktop-1440 timed out in the
  // same batch).
  test.setTimeout(60_000);
  await page.goto('./');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  await page.evaluate(() => document.fonts.ready);

  const sectionCount = await page.locator('main > section[data-theme]').count();
  expect(sectionCount, 'no themed sections found on the page').toBeGreaterThan(0);

  const violationsBySection: Record<string, unknown[]> = {};
  for (let i = 1; i <= sectionCount; i++) {
    const selector = `main > section[data-theme]:nth-of-type(${i})`;
    const section = page.locator(selector);

    // A gradual scroll to this section's own centre, not
    // scrollIntoViewIfNeeded()'s instant jump — confirmed by direct
    // comparison that the instant jump desyncs ScrollTheme's crossfade
    // after a couple of sections in a row (body background landing on
    // an earlier section's colour while data-page-theme already says
    // the new section's), while a real, continuous scroll — however
    // this test reaches each section — always lands correctly. A real
    // visitor never teleports between sections either.
    const targetY = await section.evaluate(
      (el) => el.getBoundingClientRect().top + window.scrollY + el.getBoundingClientRect().height / 2 - window.innerHeight / 2
    );
    await page.evaluate(async (destY) => {
      const start = window.scrollY;
      const steps = 60;
      for (let i = 0; i <= steps; i++) {
        window.scrollTo(0, start + ((destY - start) * i) / steps);
        await new Promise((r) => setTimeout(r, 20));
      }
    }, targetY);
    await page.waitForTimeout(800);

    const label = await section.evaluate(
      (el) => el.id || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.tagName
    );
    const results = await new AxeBuilder({ page }).include(selector).exclude('[data-scrub]').analyze();
    if (results.violations.length > 0) violationsBySection[label] = results.violations;
  }

  expect(violationsBySection, JSON.stringify(violationsBySection, null, 2)).toEqual({});
});

test('is noindex with a canonical link to the current site', async ({ page }) => {
  await page.goto('./');
  const robots = await page.locator('meta[name="robots"]').getAttribute('content');
  expect(robots).toContain('noindex');

  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(canonical).toBe('https://collinsnwaoyo.github.io/portfolio-v2/');
});

test('all six homepage sections are present', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'senior product designer who also ships'
  );
  await expect(page.locator('#work')).toContainText('My work.');
  await expect(page.locator('#case-studies')).toContainText('Case studies.');
  await expect(page.getByText('Twenty-plus products, one method')).toBeVisible();
  await expect(page.locator('#think')).toContainText('How I think about the work.');
  await expect(page.locator('#contact')).toContainText("Let’s build.");
});

test('everything grid shows all 13 items with the right filter counts', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('tab', { name: 'All 13' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Mobile app 4' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Web app 2' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Website 2' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Internal tool 3' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Brand & print 2' })).toBeVisible();
  await expect(page.locator('#case-studies li')).toHaveCount(13);
});

test('filtering never reshuffles tiles and keeps hidden ones keyboard-inert', async ({ page }) => {
  await page.goto('./');
  const tiles = page.locator('#case-studies li');
  await expect(tiles).toHaveCount(13);
  const order = await tiles.evaluateAll((els) => els.map((el) => el.textContent));

  const projectsTab = page.getByRole('tab', { name: 'Web app 2' });
  await projectsTab.click();
  await expect(projectsTab).toHaveAttribute('aria-selected', 'true');

  // same 13 tiles, same order: filtering fades, it never reshuffles or removes.
  await expect(tiles).toHaveCount(13);
  expect(await tiles.evaluateAll((els) => els.map((el) => el.textContent))).toEqual(order);

  const snippetLi = page
    .locator('#case-studies')
    .getByText('Sirjhoe, Shopify build', { exact: true })
    .locator('xpath=ancestor::li[1]');
  expect(await snippetLi.evaluate((el) => (el as HTMLLIElement).inert)).toBe(true);

  const nestwellLi = page
    .locator('#case-studies')
    .getByText('Nestwell', { exact: true })
    .locator('xpath=ancestor::li[1]');
  expect(await nestwellLi.evaluate((el) => (el as HTMLLIElement).inert)).toBe(false);
  await nestwellLi.locator('a, button').focus();
  await expect(nestwellLi.locator('a, button')).toBeFocused();
});

test('the top of My work peeks into the first screen', async ({ page }) => {
  await page.goto('./');
  const workTitle = page.locator('#work').getByText('My work.');
  const box = await workTitle.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  if (box && viewport) {
    expect(box.y).toBeLessThan(viewport.height);
  }
});
