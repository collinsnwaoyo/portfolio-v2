'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { loadMotion } from '../../motion/engine';

const THEME_COLORS: Record<string, { bg: string; text: 'ink' | 'paper' }> = {
  light: { bg: '#ffffff', text: 'ink' },
  panel: { bg: '#f3f3f1', text: 'ink' },
  dark: { bg: '#0e0e0e', text: 'paper' },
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

  document.documentElement.dataset.loader = 'done';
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

  applyInstantTheme(sections, currentSectionIndex(sections));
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
        applyInstantTheme(sections, 0);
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
        loadMotion().then(({ gsap, ScrollTrigger }) => {
          if (cancelled) return;
          const triggers: InstanceType<typeof ScrollTrigger>[] = [];
          sections.forEach((section, i) => {
            if (i <= startIndex) return; // already set synchronously above
            const theme = THEME_COLORS[section.dataset.theme ?? ''];
            if (!theme) return;
            section.style.background = 'transparent';
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: section,
                start: 'top 60%',
                end: 'top 10%',
                scrub: 0.8,
                onEnter: () => {
                  document.body.dataset.pageTheme = theme.text;
                },
                onEnterBack: () => {
                  document.body.dataset.pageTheme = theme.text;
                },
              },
            });
            tl.to(document.body, { backgroundColor: theme.bg, ease: 'power2.inOut' });
            if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
          });
          ScrollTrigger.refresh();
          cleanup = () => triggers.forEach((t) => t.kill());
        });
      }

      // A return (or a landing already past section 1) needs the
      // crossfade's triggers set up immediately — section 1 may already
      // be scrolled out of view, so a lazy observer watching it would
      // never fire.
      if (isReturn || startIndex > 0) {
        startCrossfade();
        return;
      }

      const gsapIO = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            gsapIO.disconnect();
            startCrossfade();
          }
        },
        { threshold: sections.length > 1 ? 0.5 : 0 }
      );
      gsapIO.observe(sections[Math.min(1, sections.length - 1)]);
      cleanup = () => gsapIO.disconnect();
    }

    init();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [pathname]);

  return null;
}
