import { test, expect, type Page } from '@playwright/test';

// A theme-layer regression found while verifying Part 3, Step 7/8: the
// page could go dark during and after the loader (hero shown on the
// dark theme, text invisible) because theme computation only ran
// through GSAP's crossfade, which is itself gated behind loadMotion().
// Fixed in ScrollTheme.tsx with a plain-JS recomputeTheme(), called on
// load, on a bfcache pageshow, and the moment the loader ends (a
// data-loader MutationObserver) — none of it waits on GSAP; ScrollTrigger
// only takes over the smooth scrubbed cross-fade once it has actually
// loaded. This test sits at scroll 0 throughout and samples the theme
// layer every 100ms from first paint until 1s after the loader ends: at
// scroll 0 the correct theme is always the hero's own (white bg, ink
// text) — never anything else, never a flash of dark.

type Sample = { t: number; bg: string | null; theme: string | null };

declare global {
  interface Window {
    __t0: number;
    __themeLog: Sample[];
    __loaderDoneAt?: number;
  }
}

const WHITE = 'rgb(255, 255, 255)';

async function instrumentThemeSampling(page: Page) {
  await page.addInitScript(() => {
    window.__t0 = performance.now();
    window.__themeLog = [];
    const sample = () => {
      const bg = document.body ? getComputedStyle(document.body).backgroundColor : null;
      const theme = document.body ? document.body.dataset.pageTheme ?? null : null;
      window.__themeLog.push({ t: Math.round(performance.now() - window.__t0), bg, theme });
    };
    const poll = () => {
      sample();
      // document.documentElement can still be null at this very first,
      // pre-parse tick (addInitScript runs at document creation, before
      // the parser has necessarily created <html> yet) — "not ready yet"
      // must never read as "loader done", or the done-clock starts
      // immediately and the whole sampling window gets cut short to
      // ~1s instead of covering the full ~3.3s loader.
      // 'running' (Loader.tsx's hand-off from the SSR overlay to its own
      // curtain, one rAF after mount) means a genuine play-through is
      // still actively mid-sequence — only 'done' means it's actually
      // over, same reasoning as the null-document-element guard above.
      const loaderState = document.documentElement?.dataset.loader;
      if (window.__loaderDoneAt === undefined && loaderState === 'done') {
        window.__loaderDoneAt = performance.now();
      }
      const doneLongEnough = window.__loaderDoneAt !== undefined && performance.now() - window.__loaderDoneAt > 1000;
      const hardCap = performance.now() - window.__t0 > 6000;
      if (!doneLongEnough && !hardCap) setTimeout(poll, 100);
    };
    poll();
  });
}

function assertNeverDarkAtScrollZero(log: Sample[]) {
  // A null bg/theme means document.body didn't exist yet at that tick
  // (the very first sample or two, before the parser gets there) — not
  // yet measurable, not a wrong value, so not an offender.
  const measurable = log.filter((s) => s.bg !== null);
  const offenders = measurable.filter((s) => s.bg !== WHITE || (s.theme !== null && s.theme !== 'ink'));
  expect(measurable.length, `no sample ever saw a rendered body — log: ${JSON.stringify(log)}`).toBeGreaterThan(0);
  expect(offenders, `theme/bg strayed from white/ink at scroll 0: ${JSON.stringify(offenders)}`).toEqual([]);
}

async function assertHeroContrastPasses(page: Page) {
  const contrast = await page.evaluate(() => {
    function luminance(r: number, g: number, b: number) {
      const [rs, gs, bs] = [r, g, b].map((c) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }
    function parseRgb(s: string) {
      const m = s.match(/rgba?\(([^)]+)\)/);
      if (!m) return [255, 255, 255];
      return m[1].split(',').map((n) => parseFloat(n));
    }
    const kicker = document.querySelector('[data-reveal="kicker"], .hero p, h1') as HTMLElement | null;
    const textColor = kicker ? getComputedStyle(kicker).color : getComputedStyle(document.body).color;
    const bgColor = getComputedStyle(document.body).backgroundColor;
    const [tr, tg, tb] = parseRgb(textColor);
    const [br, bg, bb] = parseRgb(bgColor);
    const lt = luminance(tr, tg, tb);
    const lb = luminance(br, bg, bb);
    const lighter = Math.max(lt, lb);
    const darker = Math.min(lt, lb);
    return (lighter + 0.05) / (darker + 0.05);
  });
  // WCAG AA for normal text is 4.5:1 — ink-on-white comfortably clears it.
  expect(contrast, `hero text/background contrast ratio was ${contrast}`).toBeGreaterThan(4.5);
}

test.describe('theme never goes dark around the loader (at scroll 0)', () => {
  test('on /?intro (forced loader play-through)', async ({ page }) => {
    test.setTimeout(30_000);
    await instrumentThemeSampling(page);
    await page.goto('./?intro');
    await page.waitForFunction(() => document.documentElement.dataset.loader === 'done', { timeout: 10_000 });
    await page.waitForTimeout(1100);
    const log = await page.evaluate(() => window.__themeLog);
    expect(log.length).toBeGreaterThan(5);
    assertNeverDarkAtScrollZero(log);
    await assertHeroContrastPasses(page);
  });

  test('on / (fresh visit, loader plays normally)', async ({ page }) => {
    test.setTimeout(30_000);
    await instrumentThemeSampling(page);
    await page.goto('./');
    await page.waitForFunction(() => document.documentElement.dataset.loader === 'done', { timeout: 10_000 });
    await page.waitForTimeout(1100);
    const log = await page.evaluate(() => window.__themeLog);
    expect(log.length).toBeGreaterThan(5);
    assertNeverDarkAtScrollZero(log);
    await assertHeroContrastPasses(page);
  });

  test('on a reload (loader already played, no replay)', async ({ page }) => {
    test.setTimeout(30_000);
    await page.goto('./');
    await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
    await page.waitForFunction(() => document.documentElement.dataset.loader === 'done', { timeout: 10_000 });

    await instrumentThemeSampling(page);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.loader === 'done', { timeout: 10_000 });
    await page.waitForTimeout(1100);
    const log = await page.evaluate(() => window.__themeLog);
    expect(log.length).toBeGreaterThan(5);
    assertNeverDarkAtScrollZero(log);
    await assertHeroContrastPasses(page);
  });
});
