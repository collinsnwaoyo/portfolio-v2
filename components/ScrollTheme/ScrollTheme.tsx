'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { loadMotion } from '../../motion/engine';
import { registerThemeSync } from '../../motion/failsafe';
import { LoaderState, ThemeKey, PageTheme } from '../../motion/state';

const THEME_COLORS: Record<string, { bg: string; text: PageTheme }> = {
  [ThemeKey.Light]: { bg: '#ffffff', text: PageTheme.Ink },
  [ThemeKey.Panel]: { bg: '#f3f3f1', text: PageTheme.Ink },
  [ThemeKey.Dark]: { bg: '#0e0e0e', text: PageTheme.Paper },
};

const SCROLL_KEY_PREFIX = 'scrollpos:';

/**
 * ScrollTheme is the single owner of scroll position and theme for the
 * whole app — nothing else reads or writes a `scrollpos:*` key, and
 * nothing else sets document.body's background. (Part 3, Step 1 of
 * MOTION_AUDIT.md's rebuild: this replaces the dual pageshow ownership —
 * app/layout.tsx's head script no longer touches scroll at all — and the
 * click-save race described there.)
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
 * hash — the loader is skipped, fonts and ScrollTrigger are given a
 * chance to settle, then we jump to the hash target or the saved
 * position, and only then compute the theme from whichever section is
 * actually under the 60%-of-viewport line. A bfcache pageshow doesn't run
 * React effects (the whole page is frozen and resumed as-is), so it's
 * handled directly from the module-level listener below, not routed
 * through this component's effect.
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

function currentSectionIndex(sections: HTMLElement[]): number {
  let current = 0;
  const line = window.innerHeight * 0.6;
  sections.forEach((s, i) => {
    if (s.getBoundingClientRect().top <= line) current = i;
  });
  return current;
}

function applyInstantTheme(sections: HTMLElement[], index: number) {
  const theme = THEME_COLORS[sections[index]?.dataset.theme ?? ''];
  if (!theme) return;
  document.body.style.backgroundColor = theme.bg;
  document.body.dataset.pageTheme = theme.text;
}

// Plain JS, no GSAP: the one function that decides which theme is
// correct for the current scroll position. This is the actual source of
// truth on load, on a bfcache pageshow, and once the loader ends (see
// the module-level listeners below) — never something that waits on
// loadMotion(). ScrollTrigger (startCrossfade, further down) only takes
// over the smooth scrubbed cross-fade between sections once GSAP has
// actually loaded; until then, and at each of those three moments, this
// is what keeps the body's colour and data-pageTheme correct.
function recomputeTheme(sections: HTMLElement[]) {
  applyInstantTheme(sections, currentSectionIndex(sections));
}

// The crossfade's own ScrollTrigger setup (startCrossfade, further down)
// waits for this before it ever creates a single trigger. Nothing
// *needs* it before the loader ends — nothing can have scrolled yet,
// scroll position is still 0, and recomputeTheme (the plain-JS function
// above) is already keeping body's colour correct the whole time — so
// setting it up early just means GSAP is evaluating every section's
// ScrollTrigger and rendering a body-backgroundColor tween for each one
// while the loader is still mid-sequence, for no benefit. That turned
// out not to be free: with every section's crossfade live that early,
// axe flagged a genuine color-contrast false positive on later sections
// styled for their own (not-yet-applied) dark theme (smoke.spec.ts) —
// found and fixed in the same round this comment was added.
function waitForLoaderToEnd(): Promise<void> {
  const html = document.documentElement;
  // 'running' (Loader.tsx's own hand-off from the SSR overlay, set one
  // rAF after mount) is deliberately not treated as "ended" — a genuine
  // play-through is still actively mid-sequence then, which is exactly
  // the window this function exists to wait out. Only 'done' (finish()
  // or handleSkip()) — or the loader never having been pending in the
  // first place, which never passes through 'running' at all — resolves.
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
 * The shared "skip loader, wait fonts + refresh, jump, compute theme"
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

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) {
    try {
      const { ScrollTrigger } = await loadMotion();
      ScrollTrigger.refresh();
    } catch {
      /* ignore */
    }
  }

  const target = resolveReturnTarget();
  if (target !== null) {
    if (typeof target === 'number') window.scrollTo(0, target);
    else target.scrollIntoView();
  }

  recomputeTheme(sections);
  sections.forEach((s) => {
    s.style.background = 'transparent';
  });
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
  // data-loader to 'done') — a real signal, not a guessed delay, and
  // independent of whether GSAP/ScrollTrigger has loaded yet. 'running'
  // (set one rAF after Loader.tsx mounts, handing off from the SSR
  // overlay to its own curtain) is deliberately not "ended" — the
  // sequence is still actively playing then. Module-level, not routed
  // through the component effect below: the loader can finish well
  // after mount, and nothing about its own lifecycle is tied to a React
  // re-render.
  let lastLoaderState = document.documentElement.dataset.loader;
  new MutationObserver(() => {
    const next = document.documentElement.dataset.loader;
    if (next === lastLoaderState) return;
    lastLoaderState = next;
    if (next === LoaderState.Done) {
      const sections = getSections();
      if (sections.length > 0) recomputeTheme(sections);
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-loader'] });

  // motion/failsafe.ts's own recovery (triggered if GSAP never finishes
  // loading) has no way to reach this module's state directly —
  // components/ depends on motion/, never the reverse — so it calls
  // this instead: the exact same plain-JS, no-GSAP theme recompute
  // recomputeTheme() already does above, just invoked on demand rather
  // than from a data-loader change.
  registerThemeSync(() => {
    const sections = getSections();
    if (sections.length > 0) recomputeTheme(sections);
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
        if (cancelled) return;
      } else {
        recomputeTheme(sections);
      }
      if (cancelled) return;

      const startIndex = currentSectionIndex(sections);
      for (let i = 0; i <= Math.max(startIndex, 1) && i < sections.length; i++) {
        sections[i].style.background = 'transparent';
      }

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) {
        sections.forEach((s) => {
          s.style.background = 'transparent';
        });
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              applyInstantTheme(sections, sections.indexOf(entry.target as HTMLElement));
            });
          },
          { rootMargin: '0px 0px -40% 0px' }
        );
        sections.forEach((s) => io.observe(s));
        cleanup = () => io.disconnect();
        return;
      }

      let started = false;
      function startCrossfade() {
        if (started) return;
        started = true;
        // Resolves instantly for a return/skip (data-loader is already
        // not 'pending' by the time either reaches here) — only a
        // genuine play-through actually waits, and only until the
        // loader's own data-loader flip, not an arbitrary delay.
        waitForLoaderToEnd().then(loadMotion).then(({ gsap, ScrollTrigger }) => {
          if (cancelled) return;

          type Zone = { sectionIndex: number; theme: { bg: string; text: PageTheme } };
          const zoneDefs: Zone[] = [];
          sections.forEach((section, i) => {
            if (i <= startIndex) return; // already set synchronously above
            const theme = THEME_COLORS[section.dataset.theme ?? ''];
            if (!theme) return;
            // NOT cleared to transparent here: a section nobody has
            // scrolled to yet must keep its own CSS background (Everything
            // .module.css's .everything{background:var(--ink)} is exactly
            // this protection) so its theme-specific text stays correctly
            // contrasted against ITS OWN background until the moment this
            // zone actually goes live (setLive, below) and document.body's
            // crossfade is what's really showing through. Clearing it here
            // instead — before any trigger has fired — was a real bug: a
            // static accessibility scan (or anyone viewing the full DOM
            // without scrolling) saw this section's text against
            // whatever body happened to be, not its own theme.
            zoneDefs.push({ sectionIndex: i, theme });
          });
          if (zoneDefs.length === 0) return;

          // One shared driver choosing which single section currently
          // owns the crossfade, not six permanently-live ScrollTriggers
          // (Part 3, architectural follow-up): a CPU profile of a full
          // scroll found GSAP's own ScrollTrigger runtime — not
          // application code — was the dominant remaining cost,
          // evaluating all six sections' live scrub triggers on every
          // tick regardless of scroll position (KNOWN_ISSUES.md #2). At
          // most one section's crossfade is ever genuinely active
          // (non-clamped) at a time anyway — the same single section
          // currentSectionIndex() above already picks for the instant,
          // non-scrubbed theme paths — so this driver only ever gives
          // GSAP that one section's own trigger to evaluate, created and
          // torn down as scroll moves, instead of a constant six.
          //
          // A first attempt let a zone's trigger stay live for a whole
          // viewport height around it (so an adjacent zone's margin
          // could briefly overlap) and found a real bug: two live
          // triggers both animating document.body's backgroundColor at
          // once let GSAP's own tween-overwrite management split which
          // one actually won — the page-theme text (a .call(), immune to
          // property overwrite) flipped to the new section while the
          // background stayed on the old one's value, caught by
          // smoke.spec.ts's per-section contrast scan. Letting only ONE
          // zone ever be live removes the conflict outright, since
          // nothing else can be scrubbing body's backgroundColor at the
          // same time.
          //
          // The crossfade itself is untouched: whichever zone is live
          // gets the exact same gsap.timeline({scrollTrigger:{trigger:
          // section, start:'top 60%', end:'top 10%', scrub:0.8, onEnter,
          // onEnterBack}}) + tl.to(body,{backgroundColor}) as before this
          // driver existed.
          let cachedTops: number[] = [];
          function measureTops() {
            cachedTops = sections.map((s) => s.getBoundingClientRect().top + window.scrollY);
          }
          measureTops();

          // Same comparison currentSectionIndex() above makes
          // (s.getBoundingClientRect().top <= line), just against a
          // cached top instead of a fresh layout read — cheap enough to
          // run on every scroll tick, the same reasoning motion/reveal.ts's
          // own checkPendingReveals already relies on for its pending
          // reveals.
          function currentIndex(): number {
            const line = window.innerHeight * 0.6;
            const y = window.scrollY;
            let current = 0;
            cachedTops.forEach((top, i) => {
              if (top - y <= line) current = i;
            });
            return current;
          }

          let liveIndex = -1;
          let liveTl: ReturnType<typeof gsap.timeline> | null = null;

          function setLive(zone: Zone | undefined) {
            const nextIndex = zone?.sectionIndex ?? -1;
            if (liveIndex === nextIndex) return;
            liveTl?.scrollTrigger?.kill();
            liveTl?.kill();
            liveTl = null;
            liveIndex = nextIndex;
            if (!zone) return;
            // Only now — this zone actually becoming live — does it give
            // up its own CSS background in favour of the shared,
            // scroll-driven body colour the tween below is about to
            // start animating. See the comment above zoneDefs for why
            // this can't happen any earlier.
            sections[zone.sectionIndex].style.background = 'transparent';
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: sections[zone.sectionIndex],
                start: 'top 60%',
                end: 'top 10%',
                scrub: 0.8,
                onEnter: () => {
                  document.body.dataset.pageTheme = zone.theme.text;
                },
                onEnterBack: () => {
                  document.body.dataset.pageTheme = zone.theme.text;
                },
              },
            });
            tl.to(document.body, { backgroundColor: zone.theme.bg, ease: 'power2.inOut' });
            liveTl = tl;
          }

          function tick() {
            const idx = currentIndex();
            setLive(zoneDefs.find((z) => z.sectionIndex === idx));
          }

          const driver = ScrollTrigger.create({ trigger: document.documentElement, start: 0, end: 'max', onUpdate: tick });
          ScrollTrigger.addEventListener('refresh', measureTops);
          tick();
          ScrollTrigger.refresh();

          cleanup = () => {
            ScrollTrigger.removeEventListener('refresh', measureTops);
            driver.kill();
            liveTl?.scrollTrigger?.kill();
            liveTl?.kill();
          };
        }).catch(() => {
          // A rejected loadMotion() (GSAP failed to load) already got
          // the full fail-safe recovery from engine.ts itself — no
          // crossfade to wire up, and the section backgrounds/theme are
          // already corrected by motion/failsafe.ts's registered
          // syncThemeNow(), not left on whatever they were.
        });
      }

      // Used to wait for section 1 to scroll into view before setting the
      // crossfade's triggers up, on the assumption that GSAP itself was
      // still being lazily loaded at that point. That's no longer true —
      // the loader now always loads GSAP eagerly (Part 3, Step 7's
      // portrait-hold prefetch, and MyWork's own ghost-scrub wiring on
      // mount), every single visit, loader or not — so scroll position
      // is no longer a meaningful signal for "is GSAP ready". The actual
      // gate that matters now lives inside startCrossfade() itself
      // (waitForLoaderToEnd): creating every section's ScrollTrigger
      // while the loader is still playing turned out not to be free —
      // that's what was producing a resting-state axe color-contrast
      // false positive on sections styled for a theme that hadn't been
      // crossfaded in yet (smoke.spec.ts), found and fixed in the same
      // round this comment was added.
      startCrossfade();
    }

    init();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [pathname]);

  return null;
}
