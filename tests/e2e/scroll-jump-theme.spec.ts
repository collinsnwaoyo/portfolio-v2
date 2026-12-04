import { test, expect, type Page } from '@playwright/test';
import { waitForLoaderState, LoaderState, PageTheme } from './helpers/state';

// Two live-site bugs, measured on production at 1440x900, both the same
// root cause: a position measured once, cached, and reused after a later
// layout shift went stale (ScrollTheme.tsx's own tick-based crossfade
// driver re-measuring section tops; motion/reveal.ts's own per-reveal
// `startY` cache) rather than tracked live. Fixed by removing every
// saved-position mechanism in favour of native IntersectionObserver
// tracking, which the browser recomputes against real, current layout —
// there's nothing left to go stale after a resize, a webfont swap, or
// the ghost scrub moving a heading.
//
// 1. "Case studies." (white text) stayed on the hero's own light theme
//    for 3+ seconds after a fast scroll past it — body's background and
//    the heading's text colour were two separate things that could fall
//    out of sync. Fixed structurally: every section's own background is
//    gone, and body's shared --theme-bg/--theme-fg (styles/tokens.css,
//    app/globals.css) are the only colours there are, set together by
//    one IntersectionObserver (components/ScrollTheme/ScrollTheme.tsx)
//    whenever a section crosses the 60%-of-viewport line.
// 2. The disc row's entrance started 1-2s later than it should have in
//    3/10 runs, after a jump straight to it, because of a shared cached-
//    position reveal mechanism. Fixed with the disc row's own dedicated
//    IntersectionObserver (motion/reveal.ts's wireDiscRow) — nothing
//    cached, nothing to go stale.
//
// This file also covers the rebuild's own return-path and layout-shift
// guarantees: a case-study visit and back must land on the right theme
// with no flash of the wrong one, and a layout shift after load must
// not delay the disc entrance (the ghost scrub's ResizeObserver keeping
// ScrollTrigger's own geometry fresh is what this one exercises).

type RGB = [number, number, number];

function luminance([r, g, b]: RGB): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function parseRgb(s: string): RGB {
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (!m) return [255, 255, 255];
  const [r, g, b] = m[1].split(',').map((n) => parseFloat(n));
  return [r, g, b];
}

function contrastRatio(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * The section ScrollTheme.tsx's own currentThemeKey() would pick as
 * "current" right now — same algorithm (a section's top at or above 60%
 * of the viewport), run from the test side so the assertion doesn't just
 * trust whatever the app happens to have set.
 */
async function expectedSection(page: Page) {
  return page.evaluate(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-theme]'));
    const line = window.innerHeight * 0.6;
    let current = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= line) current = i;
    });
    return { index: current, theme: sections[current]?.dataset.theme ?? null };
  });
}

const THEME_BG: Record<string, string> = {
  light: 'rgb(255, 255, 255)',
  panel: 'rgb(243, 243, 241)',
  dark: 'rgb(14, 14, 14)',
};
const THEME_TEXT: Record<string, string> = { light: PageTheme.Ink, panel: PageTheme.Ink, dark: PageTheme.Paper };

async function assertThemeMatchesExpected(page: Page) {
  const expected = await expectedSection(page);
  expect(expected.theme, 'no section matched under the 60% line').not.toBeNull();
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const pageTheme = await page.evaluate(() => document.body.dataset.pageTheme);
  expect(bg, `body background should match the "${expected.theme}" section under the 60% line`).toBe(
    THEME_BG[expected.theme as string]
  );
  expect(pageTheme).toBe(THEME_TEXT[expected.theme as string]);
}

/**
 * Every heading currently on screen must pass contrast against body's
 * shared background — not just the "current" section's own heading.
 * With no section painting its own background any more, a heading from
 * an adjacent section still in view shares the exact same colour source
 * as the current one, so this is a meaningful check of the shared-
 * variable architecture, not just a restatement of the single-section
 * check the old per-section themes needed.
 */
async function assertVisibleHeadingsContrastPasses(page: Page) {
  const results = await page.evaluate(() => {
    const vh = window.innerHeight;
    const bodyBg = getComputedStyle(document.body).backgroundColor;
    const headings = Array.from(document.querySelectorAll<HTMLElement>('[data-theme] h1, [data-theme] h2'));
    return headings
      .filter((h) => {
        const r = h.getBoundingClientRect();
        return r.bottom > 0 && r.top < vh && r.width > 0 && r.height > 0;
      })
      .map((h) => {
        const cs = getComputedStyle(h);
        return { textColor: cs.color, bodyBg, fontSize: parseFloat(cs.fontSize), fontWeight: parseFloat(cs.fontWeight) || 400 };
      });
  });
  expect(results.length, 'no visible heading found to contrast-check').toBeGreaterThan(0);
  for (const result of results) {
    const textRgb = parseRgb(result.textColor);
    const bgRgb = parseRgb(result.bodyBg);
    const ratio = contrastRatio(textRgb, bgRgb);
    const isLarge = result.fontSize >= 24 || (result.fontSize >= 18.66 && result.fontWeight >= 700);
    const threshold = isLarge ? 3 : 4.5;
    expect(ratio, `a visible heading's contrast ${ratio.toFixed(2)}:1 must clear ${threshold}:1 (large text: ${isLarge})`).toBeGreaterThanOrEqual(
      threshold
    );
  }
}

test.describe('ScrollTheme recomputes correctly after a jump bigger than one viewport', () => {
  // By [data-theme] document order (Hero, MyWork, Everything, WhatIDo,
  // ThinkPieces, Contact) — by index, not id: WhatIDo's own <section> has
  // no id of its own (only its heading does, for aria-labelledby).
  const SECTION_LABELS = ['hero', 'work', 'case-studies', 'what-i-do', 'think', 'contact'];

  SECTION_LABELS.forEach((label, index) => {
    test(`jump to ${label}'s top minus 500px lands on the correct theme within 300ms plus the transition`, async ({ page }) => {
      await page.goto('./');
      await waitForLoaderState(page, LoaderState.Done, 10_000);

      const targetY = await page.evaluate((sectionIndex) => {
        const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-theme]'));
        const el = sections[sectionIndex];
        if (!el) return null;
        const top = el.getBoundingClientRect().top + window.scrollY;
        return Math.max(0, top - 500);
      }, index);
      expect(targetY, `section at index ${index} (${label}) not found`).not.toBeNull();

      // Pivot to whichever end of the page is farther from the target
      // first, settled before timing starts: a section close to scrollY
      // 0 needs this to actually exercise a jump bigger than one
      // viewport — the IntersectionObserver rebuild has no jump-size-
      // aware special case any more (the old scrub driver's "bigJump"
      // instant snap is gone), so every section's own case here must
      // genuinely be a big jump, not a settled scroll that started
      // nearby.
      await page.evaluate((y) => {
        const bottom = document.body.scrollHeight;
        window.scrollTo(0, (y as number) < bottom / 2 ? bottom : 0);
      }, targetY);
      await page.waitForTimeout(100);

      await page.evaluate((y) => window.scrollTo(0, y as number), targetY);

      // The IntersectionObserver's callback (and the data-theme/variable
      // flip it drives) lands well inside 300ms of the jump.
      await page.waitForTimeout(300);
      const themeKey = await page.evaluate(() => document.documentElement.dataset.theme);
      const expected = await expectedSection(page);
      expect(themeKey, 'data-theme did not flip to the correct section within 300ms of the jump').toBe(expected.theme);

      // body's background/text colour only *reach* that theme's exact
      // computed values after the 0.5s CSS transition app/globals.css
      // drives off the same two variables — wait that out before
      // checking the settled colour and contrast.
      await page.waitForTimeout(500);
      await assertThemeMatchesExpected(page);
      await assertVisibleHeadingsContrastPasses(page);
    });
  });
});

test('returning from a case study lands on the right theme with no flash of the wrong one', async ({ page }) => {
  await page.goto('./');
  await waitForLoaderState(page, LoaderState.Done, 10_000);

  await page.locator('#case-studies').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');

  // From here on, data-theme must never read anything but "dark" — a
  // flash of the wrong theme on return would show up as some other
  // value recorded between now and the final assertion below, not just
  // in whatever the settled value happens to end up being.
  await page.evaluate(() => {
    (window as unknown as { __themeLog: string[] }).__themeLog = [];
    new MutationObserver(() => {
      (window as unknown as { __themeLog: string[] }).__themeLog.push(document.documentElement.dataset.theme ?? '');
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  });

  const nestwellLink = page.locator('#case-studies').getByRole('link', { name: /Nestwell/ }).first();
  await nestwellLink.click();
  await expect(page).toHaveURL(/\/work\/nestwell\/?$/);

  await page.goBack();
  await waitForLoaderState(page, LoaderState.Done, 10_000);
  await page.waitForTimeout(600);

  await assertThemeMatchesExpected(page);

  const log = await page.evaluate(() => (window as unknown as { __themeLog: string[] }).__themeLog);
  for (const value of log) {
    expect(value, `data-theme briefly flashed "${value}" instead of staying "dark" during the round trip`).toBe('dark');
  }
});

test('the disc entrance stays prompt even after a layout shift following load', async ({ page }) => {
  await page.goto('./?intro');
  await waitForLoaderState(page, LoaderState.Done, 10_000);

  const jumpAt = await page.evaluate(() => {
    // Simulates a layout shift after load (an image finishing decode, a
    // webfont swap) — the old cached-startY mechanism this guards
    // against broke under exactly this; the IntersectionObserver rebuild
    // has nothing cached to go stale, so the entrance should stay just
    // as prompt as it is with no shift at all.
    const spacer = document.createElement('div');
    spacer.style.height = '400px';
    spacer.style.width = '100%';
    document.getElementById('work')?.before(spacer);
    return new Promise<number>((resolve) => {
      setTimeout(() => {
        window.scrollTo(0, 1500);
        resolve(performance.now());
      }, 300);
    });
  });

  await page.waitForFunction(() => document.querySelector('[data-anim="disc-row"]') !== null, { timeout: 5_000 });
  await page.waitForFunction(
    () => {
      const row = document.querySelector<HTMLElement>('[data-anim="disc-row"]');
      return !!row?.dataset.entranceStartedAt;
    },
    { timeout: 5_000 }
  );
  const startedAt = await page.evaluate(() => {
    const row = document.querySelector<HTMLElement>('[data-anim="disc-row"]');
    return Number(row?.dataset.entranceStartedAt ?? 'NaN');
  });

  const delay = startedAt - (jumpAt as number);
  expect(
    delay,
    `disc row entrance started ${delay}ms after the jump (with a layout shift first), should be under 300ms`
  ).toBeLessThan(300);
});

test('a heading landing in the bottom 15% of the viewport still reveals within 600ms once scrolling stops', async ({ page }) => {
  await page.goto('./');
  await waitForLoaderState(page, LoaderState.Done, 10_000);

  const HEADING_TEXT = 'How I think about the work.';
  const jumpAt = await page.evaluate((text) => {
    const heading = Array.from(document.querySelectorAll<HTMLElement>('[data-anim="title"]')).find((h) =>
      (h.textContent ?? '').includes(text)
    );
    if (!heading) return null;
    const top = heading.getBoundingClientRect().top + window.scrollY;
    // Lands the heading's own top 820px down a 900px-tall viewport —
    // inside the excluded bottom 15% band (rootMargin "0px 0px -15% 0px"
    // only watches the top 85%), on screen but never crossing the
    // early-trigger line, exactly what the restored scroll-idle
    // fail-safe (motion/reveal.ts) exists to catch: nothing left pending
    // here ever gets a *future* intersection change to fire on.
    window.scrollTo(0, top - 820);
    return performance.now();
  }, HEADING_TEXT);
  expect(jumpAt, `heading "${HEADING_TEXT}" not found`).not.toBeNull();

  await page.waitForFunction(
    (text) => {
      const heading = Array.from(document.querySelectorAll<HTMLElement>('[data-anim="title"]')).find((h) =>
        (h.textContent ?? '').includes(text)
      );
      return !!heading?.dataset.revealTriggeredAt;
    },
    HEADING_TEXT,
    { timeout: 2_000 }
  );
  const triggeredAt = await page.evaluate((text) => {
    const heading = Array.from(document.querySelectorAll<HTMLElement>('[data-anim="title"]')).find((h) =>
      (h.textContent ?? '').includes(text)
    );
    return Number(heading?.dataset.revealTriggeredAt ?? 'NaN');
  }, HEADING_TEXT);

  const delay = triggeredAt - (jumpAt as number);
  expect(delay, `heading reveal triggered ${delay}ms after landing in the bottom 15% and staying still, should be under 600ms`).toBeLessThan(
    600
  );
});

// The shared mechanism's own selector (motion/index.tsx's titles/
// bodyCards/tiles/rows/images — everything that goes through
// motion/reveal.ts's revealOnEnter and therefore gets flagged
// data-revealed by revealNow). Deliberately excludes data-parallax and
// data-count (continuous scrub / never flagged data-revealed at all,
// see motion/reveal.ts's countUp) and the disc row's own data-anim
// values (DiscAnim.Disc/Outcome: a separate, dedicated
// IntersectionObserver with no -15% rootMargin, motion/reveal.ts's
// wireDiscRow, so it was never exposed to the gap this fix closes).
const REVEAL_TARGET_SELECTOR =
  '[data-anim="title"], [data-anim="label"], [data-anim="body"], [data-anim="card"], [data-anim="tile"], [data-anim="row"], [data-reveal="image"]';

// page.evaluate(fn) ships fn's source text into the browser as-is — a
// free variable like the module-level REVEAL_TARGET_SELECTOR const has
// no binding there, so the selector has to be threaded in as this
// function's own argument every time it's called, not closed over.
function onScreenRevealState(selector: string) {
  const onScreen = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
  });
  return {
    count: onScreen.length,
    allRevealed: onScreen.every((el) => el.dataset.revealed === '1'),
    maxDelay: onScreen.reduce((max, el) => {
      const t = Number(el.dataset.revealTriggeredAt ?? 'NaN');
      return Number.isFinite(t) ? Math.max(max, t) : max;
    }, 0),
  };
}

test('landing with no scroll at all still reveals every on-screen target within 600ms of the loader ending, homepage', async ({ page }) => {
  // At 1440x700, Hero's own `min-height: 100svh`
  // (globals.css) fills the whole configured viewport exactly, no matter
  // what height is chosen, so at scrollY 0 nothing below Hero — where
  // every target REVEAL_TARGET_SELECTOR matches lives — is ever on
  // screen without scrolling. This half currently checks an empty set
  // (onScreen.length === 0, allRevealed/maxDelay both vacuously true/0).
  // Kept anyway, as a forward-looking guard: it's the literal scenario
  // asked for, and it starts actually checking something the moment a
  // future layout change puts one of these targets above the fold,
  // rather than that case going uncovered with no test ever noticing.
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto('./');
  // Recorded via the page's own MutationObserver, the same pattern as
  // motion/reveal.ts's own waitForLoaderToEnd, so "the loader ending" is
  // a real DOM-observed moment on this page's own performance.now()
  // clock (the same clock revealTriggeredAt uses) — not a Node-side
  // waitForFunction poll, which would add its own poll-interval slop to
  // a 600ms budget.
  await page.evaluate(() => {
    const html = document.documentElement;
    const isDone = () => html.dataset.loader !== 'pending' && html.dataset.loader !== 'running';
    if (isDone()) {
      (window as unknown as { __loaderEndedAt?: number }).__loaderEndedAt = performance.now();
      return;
    }
    const observer = new MutationObserver(() => {
      if (isDone()) {
        (window as unknown as { __loaderEndedAt?: number }).__loaderEndedAt = performance.now();
        observer.disconnect();
      }
    });
    observer.observe(html, { attributes: true, attributeFilter: ['data-loader'] });
  });
  await waitForLoaderState(page, LoaderState.Done, 10_000);

  await page.waitForFunction(
    (selector) => {
      const onScreen = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
      });
      return onScreen.every((el) => el.dataset.revealed === '1');
    },
    REVEAL_TARGET_SELECTOR,
    { timeout: 2_000 }
  );
  const home = await page.evaluate(onScreenRevealState, REVEAL_TARGET_SELECTOR);
  const homeLoaderEndedAt = await page.evaluate(() => (window as unknown as { __loaderEndedAt?: number }).__loaderEndedAt ?? NaN);
  expect(home.allRevealed, `${home.count} on-screen reveal target(s), not all flagged data-revealed`).toBe(true);
  if (home.count > 0) {
    const delay = home.maxDelay - homeLoaderEndedAt;
    expect(delay, `slowest on-screen reveal triggered ${delay}ms after the loader ended, should be under 600ms`).toBeLessThan(600);
  }
});

test('landing with no scroll at all still reveals every on-screen target within 600ms of load, case study (/work/nestwell)', async ({ page }) => {
  // A fresh page/context (Playwright gives each test its own, same as
  // every other test in this file) has no loader-played flag in
  // localStorage, so a direct goto plays the full intro loader rather
  // than the instant return-visit skip — same "Skip intro" click this
  // suite's own motion-snapshots.spec.ts already relies on to get past
  // it quickly, same .catch(() => {}) (the button only exists mid-play,
  // a race against the loader's own auto-advance). Measured from load,
  // per the brief, not from the loader ending: nestwell's only reveal
  // target (its hero image) sits above the 85% line already, so this
  // exercises the general "on-load reveal happens promptly" guarantee,
  // not specifically the excluded-bottom-15% gap this fix closes.
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto('./work/nestwell/');
  await page.getByRole('button', { name: 'Skip intro' }).click().catch(() => {});
  const loadedAt = await page.evaluate(
    () => (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.loadEventEnd ?? 0
  );

  await page.waitForFunction(
    (selector) => {
      const onScreen = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
      });
      return onScreen.every((el) => el.dataset.revealed === '1');
    },
    REVEAL_TARGET_SELECTOR,
    { timeout: 10_000 }
  );
  const nestwell = await page.evaluate(onScreenRevealState, REVEAL_TARGET_SELECTOR);
  expect(nestwell.allRevealed, `${nestwell.count} on-screen reveal target(s), not all flagged data-revealed`).toBe(true);
  if (nestwell.count > 0) {
    const delay = nestwell.maxDelay - loadedAt;
    expect(delay, `slowest on-screen reveal triggered ${delay}ms after load, should be under 600ms`).toBeLessThan(600);
  }
});

test('jumping to the bottom then back to the top leaves every reveal above already fired', async ({ page }) => {
  await page.goto('./');
  await waitForLoaderState(page, LoaderState.Done, 10_000);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1500);

  const unrevealed = await page.evaluate(() => {
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[data-anim="title"], [data-anim="label"], [data-anim="body"], [data-anim="card"], [data-anim="tile"], [data-anim="tile-cover"], [data-anim="row"], [data-anim="disc"], [data-anim="disc-outcome"], [data-reveal="image"]'
      )
    );
    // offsetWidth/offsetHeight both 0 means display:none — MyWork's own
    // mobile-only card rail duplicates the desktop disc row this way,
    // hidden by a breakpoint rather than anything scroll-related, so it
    // has nothing to do with whether a reveal "fired."
    return targets
      .filter((el) => (el.offsetWidth > 0 || el.offsetHeight > 0) && !('revealed' in el.dataset))
      .map((el) => `${el.dataset.anim ?? el.dataset.reveal}`);
  });
  expect(unrevealed.length, `reveal target(s) never fired after jumping to the bottom then back to the top: ${unrevealed.join(', ')}`).toBe(
    0
  );
});

test.describe('the disc row entrance starts promptly after a jump straight to it', () => {
  for (let run = 0; run < 10; run++) {
    test(`run ${run + 1}/10`, async ({ page }) => {
      await page.goto('./?intro');
      await waitForLoaderState(page, LoaderState.Done, 10_000);

      const jumpAt = await page.evaluate(() => {
        window.scrollTo(0, 1500);
        return performance.now();
      });

      await page.waitForFunction(() => document.querySelector('[data-anim="disc-row"]') !== null, { timeout: 5_000 });
      await page.waitForFunction(
        () => {
          const row = document.querySelector<HTMLElement>('[data-anim="disc-row"]');
          return !!row?.dataset.entranceStartedAt;
        },
        { timeout: 5_000 }
      );
      const startedAt = await page.evaluate(() => {
        const row = document.querySelector<HTMLElement>('[data-anim="disc-row"]');
        return Number(row?.dataset.entranceStartedAt ?? 'NaN');
      });

      const delay = startedAt - (jumpAt as number);
      expect(delay, `disc row entrance started ${delay}ms after the jump, should be under 300ms`).toBeLessThan(300);
    });
  }
});
