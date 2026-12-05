'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { registerThemeSync } from '../../motion/failsafe';
import { LoaderState, ThemeKey, PageTheme } from '../../motion/state';

const THEME_COLORS: Record<
  string,
  { bg: string; fg: string; text: PageTheme; muted: string; subtle: string; mutedStrong: string }
> = {
  [ThemeKey.Light]: {
    bg: 'var(--paper)',
    fg: 'var(--ink)',
    text: PageTheme.Ink,
    muted: 'var(--muted)',
    subtle: 'var(--ink)',
    mutedStrong: 'var(--muted-strong)',
  },
  [ThemeKey.Panel]: {
    bg: 'var(--panel)',
    fg: 'var(--ink)',
    text: PageTheme.Ink,
    muted: 'var(--muted)',
    subtle: 'var(--ink)',
    mutedStrong: 'var(--muted-strong)',
  },
  [ThemeKey.Dark]: {
    bg: 'var(--ink)',
    fg: 'var(--paper)',
    text: PageTheme.Paper,
    muted: 'var(--muted-on-dark)',
    subtle: 'var(--subtle-on-dark)',
    mutedStrong: 'var(--muted-strong-on-dark)',
  },
};

const SCROLL_KEY_PREFIX = 'scrollpos:';

/**
 * ScrollTheme is the single owner of scroll position and theme for the
 * whole app — nothing else reads or writes a `scrollpos:*` key, and
 * nothing else sets the page's theme.
 *
 * The browser tracks which section is current, not a saved position:
 * one IntersectionObserver per mount (observeTheme, below), rootMargin
 * "-60% 0px -40% 0px" — a 1px line sitting at 60% down the viewport.
 * Whichever section's own box crosses that line sets `--theme-bg`/
 * `--theme-fg` (two CSS variables on <html>, styles/tokens.css) and a
 * `data-theme` attribute, also on <html>; body (app/globals.css) reads
 * the two variables and transitions between them over 0.5s. No section
 * paints a background of its own any more, so there is nothing for a
 * stale position to leave stranded: body's background and every
 * section's (inherited, not individually hard-coded) text colour are
 * always the same two variables, always moving together.
 *
 * Saving: only ever on a click/pointerdown that targets an internal link,
 * which also sets `navigating` to block every later write until the next
 * page load. Never on a scroll event — that was the race: a scroll event
 * firing *during* the old page's unmount (its document shrinking as
 * content goes away) would overwrite the correct, already-saved position
 * with whatever transient value the unmount produced.
 *
 * Restoring: on a "return" — a browser back/forward (popstate), a bfcache
 * restore (pageshow with persisted:true), or a URL that already carries a
 * hash — the loader is skipped, fonts are given a chance to settle, then
 * we jump to the hash target or the saved position. The observer's own
 * first callback is inherently asynchronous — not fast enough to promise
 * no flash of the wrong theme on a jump that's about to happen anyway —
 * so the jump is immediately followed by one synchronous, un-cached read
 * (currentThemeKey) that sets the right theme in the same tick, before
 * the next paint. A bfcache pageshow doesn't run React effects (the whole
 * page is frozen and resumed as-is), so it's handled directly from the
 * module-level listener below, not routed through this component's
 * effect — its already-live IntersectionObserver (from before the freeze)
 * keeps working once the page resumes, nothing to set up again.
 */

let navigating = false;
let cameFromPopstate = false;

function isInternalLinkTarget(target: Element | null): boolean {
  const a = target?.closest('a');
  if (!a) return false;
  const href = a.getAttribute('href');
  if (!href || href === '#') return false;
  if (a.target === '_blank') return false;
  try {
    return new URL(href, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

function getSections(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-theme]'));
}

/**
 * Sets the page's theme: the two shared CSS variables body reads for its
 * own background/text colour (styles/tokens.css, app/globals.css), a
 * data-theme attribute (both on <html> — a future sticky nav or
 * back-to-top button reads these directly rather than measuring
 * sections itself), and document.body.dataset.pageTheme (ink/paper),
 * kept only because the existing test suite already reads it.
 */
function applyTheme(themeKey: string) {
  const theme = THEME_COLORS[themeKey];
  if (!theme) return;
  const html = document.documentElement;
  html.style.setProperty('--theme-bg', theme.bg);
  html.style.setProperty('--theme-fg', theme.fg);
  html.style.setProperty('--theme-muted', theme.muted);
  html.style.setProperty('--theme-subtle', theme.subtle);
  html.style.setProperty('--theme-muted-strong', theme.mutedStrong);
  html.dataset.theme = themeKey;
  document.body.dataset.pageTheme = theme.text;
}

/**
 * The one synchronous, un-cached position read left in this file — not
 * a position saved for a later tick to reuse (nothing here is stored),
 * just an immediate decision for the two moments that can't wait for the
 * IntersectionObserver's own, inherently async, first callback: a
 * return (bfcache/back/hash) must land on the right theme with no flash,
 * which an async callback landing after the next paint can't guarantee.
 * Every ordinary scroll, and a jump of any size while already on the
 * page, is observeTheme's job below — nothing cached, nothing to re-
 * measure, because the browser's own intersection tracking never goes
 * stale in the first place.
 */
function currentThemeKey(sections: HTMLElement[]): string | undefined {
  let current = sections[0]?.dataset.theme;
  const line = window.innerHeight * 0.6;
  sections.forEach((s) => {
    if (s.getBoundingClientRect().top <= line) current = s.dataset.theme;
  });
  return current;
}

function syncThemeNow(sections: HTMLElement[]) {
  const key = currentThemeKey(sections);
  if (key) applyTheme(key);
}

/**
 * The single live driver, for the whole page's life: one
 * IntersectionObserver, rootMargin "-60% 0px -40% 0px" — a 1px line at
 * 60% down the viewport, the same line currentThemeKey's one-shot check
 * above uses. Whichever section's own box crosses that line is current.
 * Nothing about this needs a cached position: the browser is doing the
 * intersection math, continuously, against each section's real, current
 * layout box, so there's nothing that can go stale after a layout shift
 * — and nothing to re-measure, because nothing was ever measured once
 * and kept. Replaces the old scroll-tick driver entirely (a shared
 * ScrollTrigger ticker, cached section tops re-measured on refresh, a
 * scrubbed GSAP tween with its own catch-up lag): the crossfade itself
 * is now just body's CSS transition reacting to the variables applyTheme
 * sets, which starts the instant this callback does, never behind a
 * stale number or a tween with its own smoothing to catch up on.
 */
function observeTheme(sections: HTMLElement[]): () => void {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const key = (entry.target as HTMLElement).dataset.theme;
        if (key) applyTheme(key);
      });
    },
    { rootMargin: '-60% 0px -40% 0px' }
  );
  sections.forEach((s) => observer.observe(s));
  return () => observer.disconnect();
}

// 'running' (Loader.tsx's own hand-off from the SSR overlay, set one rAF
// after mount) is deliberately not treated as "ended" — a genuine play-
// through is still actively mid-sequence then, which is exactly the
// window this function exists to wait out. Only 'done' (finish() or
// handleSkip()) — or the loader never having been pending in the first
// place — resolves.
function waitForLoaderToEnd(): Promise<void> {
  const html = document.documentElement;
  if (html.dataset.loader !== LoaderState.Pending && html.dataset.loader !== LoaderState.Running) return Promise.resolve();
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (html.dataset.loader !== LoaderState.Pending && html.dataset.loader !== LoaderState.Running) {
        observer.disconnect();
        resolve();
      }
    });
    observer.observe(html, { attributes: true, attributeFilter: ['data-loader'] });
  });
}

function resolveReturnTarget(): HTMLElement | number | null {
  if (location.hash) {
    const el = document.getElementById(location.hash.slice(1));
    if (el) return el;
  }
  try {
    // window.location.pathname, not Next's usePathname() — usePathname()
    // strips the basePath, and the save listener below (which has no
    // React context to read that hook from) always writes under the raw
    // browser path. Reading and writing under two different keys for the
    // same page would silently mean "never find anything saved."
    const saved = sessionStorage.getItem(SCROLL_KEY_PREFIX + window.location.pathname);
    if (saved !== null && Number(saved) > 0) return Number(saved);
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * The shared "skip loader, wait fonts, jump, set the theme instantly"
 * sequence, usable both from this component's mount effect (popstate /
 * hash / fresh visit) and directly from the bfcache pageshow listener,
 * which never gets a React effect re-run to hook into.
 */
async function performReturn() {
  const sections = getSections();
  if (sections.length === 0) return;

  document.documentElement.dataset.loader = LoaderState.Done;
  try {
    await document.fonts?.ready;
  } catch {
    /* ignore */
  }

  const target = resolveReturnTarget();
  if (target !== null) {
    if (typeof target === 'number') window.scrollTo(0, target);
    else target.scrollIntoView();
  }

  // Synchronous, immediate — see currentThemeKey's own comment above.
  // The whole point: no frame where the wrong theme is visible.
  syncThemeNow(sections);
}

if (typeof window !== 'undefined') {
  // The only writer of scrollpos:* — capture phase, so it runs before the
  // link's own click handler can start a client-side navigation. Blocked
  // immediately after, so a scroll event produced by the old page
  // unmounting a moment later can never clobber it.
  function saveBeforeNav(e: Event) {
    if (navigating) return;
    if (!isInternalLinkTarget(e.target as Element | null)) return;
    try {
      sessionStorage.setItem(SCROLL_KEY_PREFIX + window.location.pathname, String(window.scrollY));
    } catch {
      /* ignore */
    }
    navigating = true;
  }
  document.addEventListener('pointerdown', saveBeforeNav, { capture: true });
  document.addEventListener('click', saveBeforeNav, { capture: true });

  window.addEventListener('popstate', () => {
    cameFromPopstate = true;
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      navigating = false;
      performReturn();
    }
  });

  // Re-derives the theme, plain JS, the moment the loader actually ends
  // (a genuine play-through's finish(), or handleSkip() — both flip
  // data-loader to 'done') — a real signal, not a guessed delay.
  // Module-level, not routed through the component effect below: the
  // loader can finish well after mount, and nothing about its own
  // lifecycle is tied to a React re-render.
  let lastLoaderState = document.documentElement.dataset.loader;
  new MutationObserver(() => {
    const next = document.documentElement.dataset.loader;
    if (next === lastLoaderState) return;
    lastLoaderState = next;
    if (next === LoaderState.Done) {
      const sections = getSections();
      if (sections.length > 0) syncThemeNow(sections);
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-loader'] });

  // motion/failsafe.ts's own recovery (triggered if GSAP never finishes
  // loading) has no way to reach this module's state directly —
  // components/ depends on motion/, never the reverse — so it calls
  // this instead. The theme itself no longer depends on GSAP loading at
  // all (observeTheme is plain IntersectionObserver), so this is mostly
  // a defensive re-sync at this point, not a recovery from a theme that
  // never got wired up — kept because failsafe.ts's contract expects it.
  registerThemeSync(() => {
    const sections = getSections();
    if (sections.length > 0) syncThemeNow(sections);
  });
}

export default function ScrollTheme() {
  const pathname = usePathname();

  useEffect(() => {
    // This effect running at all is "the next page load" — the block is
    // always lifted here, whatever caused the mount.
    navigating = false;

    const sections = getSections();
    if (sections.length === 0) return;

    const isReturn = !!location.hash || cameFromPopstate;
    cameFromPopstate = false;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    async function init() {
      if (isReturn) {
        await performReturn();
      } else {
        syncThemeNow(sections);
      }
      if (cancelled) return;

      // Nothing about observeTheme depends on GSAP or on the loader's
      // own sequence having finished — unlike the old per-section
      // crossfade, no section has its own background for a false-early
      // trigger to clash with (every section's own background is gone;
      // body's is the only one there is). Still waits for the loader's
      // genuine end before attaching, purely to match where every other
      // page-wide observer in this app starts, not because anything
      // breaks if it started earlier.
      await waitForLoaderToEnd();
      if (cancelled) return;
      cleanup = observeTheme(sections);
    }

    init();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [pathname]);

  return null;
}
