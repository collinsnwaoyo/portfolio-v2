'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useClipPathMasks } from '../../lib/motion';

const THEME_COLORS: Record<string, { bg: string; text: 'ink' | 'paper' }> = {
  light: { bg: '#ffffff', text: 'ink' },
  panel: { bg: '#f3f3f1', text: 'ink' },
  dark: { bg: '#0e0e0e', text: 'paper' },
};

const SCROLL_KEY_PREFIX = 'scrollpos:';

// Set the instant a browser back/forward gesture fires (popstate — the
// client-side route change this app actually uses — or a bfcache
// pageshow), and read once by the effect below for whichever page it
// lands on. This is the only reliable way to tell "this mount is a
// back/forward" apart from "this is a fresh visit" for a pushState route
// change: the Navigation Timing API only ever describes the original hard
// page load, never an individual client-side transition.
let lastNavWasBackForward = false;
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    lastNavWasBackForward = true;
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) lastNavWasBackForward = true;
  });
}

// The section whose top has already crossed 60% of the viewport height —
// the same threshold the scrubbed crossfade below uses — i.e. whichever
// section is actually on screen right now. Used to pick the correct
// starting colour instead of always assuming section 0, which would be
// wrong the moment a visitor lands scrolled partway down the page.
function currentSectionIndex(sections: HTMLElement[]) {
  let current = 0;
  const line = window.innerHeight * 0.6;
  sections.forEach((s, i) => {
    if (s.getBoundingClientRect().top <= line) current = i;
  });
  return current;
}

/**
 * The homepage's scroll theme (PRD Motion, "Elsewhere"): the page's own
 * background cross-fades between each section's colour as it crosses 60%
 * of the viewport, scrubbed so it reverses on scroll up; section
 * labels/titles rise line by line and body content/cards follow, then
 * drift out as the next section takes over.
 *
 * The colour lives on document.body itself, not a separate fixed div:
 * every section keeps its own static background in plain CSS as the
 * no-JS fallback (so nothing is hidden if any script fails to load), and
 * this effect's only job once GSAP is active is to clear that per-section
 * background to transparent so body's single, continuously-scrubbed
 * colour is the only thing painting behind any section — there is then
 * nowhere for a hard edge between two sections to come from, and because
 * body is a genuine ancestor of every section (unlike a same-level fixed
 * sibling), a contrast checker walking the DOM can still resolve exactly
 * what's on screen.
 *
 * GSAP (ScrollTrigger + SplitText, ~150KB) is never part of the page's
 * own bundle and isn't fetched on idle/load either — a plain
 * IntersectionObserver (built into the browser, no extra bytes) watches
 * for the user actually approaching the second section, and only then are
 * the plugins imported. Someone who never scrolls past the hero never
 * pays for them. Reduced motion skips GSAP entirely: the colour swap is
 * done with that same observer directly, since it's just a style change,
 * not an animation.
 *
 * This component lives in the root layout, which never unmounts across a
 * client-side route change — only `{children}` (the per-route page) does
 * — so it depends on the current pathname and re-runs its whole setup
 * whenever that changes, including a browser-back landing right back on
 * this same page. On that landing it restores wherever this visitor had
 * actually scrolled to (saved continuously below) rather than resetting
 * to the top, or jumps to the URL's hash if it has one — either way,
 * after the jump settles, the section actually on screen gets its colour
 * immediately instead of this always assuming section 0.
 */
export default function ScrollTheme() {
  const pathname = usePathname();

  // Remembers this page's own scroll position continuously, so landing
  // back on it (below) restores exactly where this visitor left off. Saved
  // on scroll itself, but also on every click and keydown (capturing
  // phase, before the click's own handler can navigate away) and on
  // pagehide/visibilitychange — belt-and-suspenders, since the one moment
  // that matters most is the one right before a navigation fires, and a
  // click is almost always that moment.
  useEffect(() => {
    function save() {
      try {
        sessionStorage.setItem(SCROLL_KEY_PREFIX + pathname, String(window.scrollY));
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('scroll', save, { passive: true });
    window.addEventListener('pagehide', save);
    window.addEventListener('visibilitychange', save);
    document.addEventListener('click', save, { capture: true });
    document.addEventListener('keydown', save, { capture: true });
    return () => {
      window.removeEventListener('scroll', save);
      window.removeEventListener('pagehide', save);
      window.removeEventListener('visibilitychange', save);
      document.removeEventListener('click', save, { capture: true });
      document.removeEventListener('keydown', save, { capture: true });
    };
  }, [pathname]);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-theme]'));
    if (sections.length === 0) return;

    const cameBackHere = lastNavWasBackForward;
    lastNavWasBackForward = false;

    // A hash (a shared link, or our own "Case studies" back-link) always
    // wins; otherwise, a browser back/forward landing right back on this
    // page restores wherever this visitor had scrolled to. A genuinely
    // fresh visit has neither, and the rest of this effect proceeds
    // exactly as it always did (start at section 0).
    function resolveTarget(): HTMLElement | number | null {
      if (location.hash) {
        const el = document.getElementById(location.hash.slice(1));
        if (el) return el;
      }
      if (cameBackHere) {
        try {
          const saved = sessionStorage.getItem(SCROLL_KEY_PREFIX + pathname);
          if (saved !== null && Number(saved) > 0) return Number(saved);
        } catch {
          /* ignore */
        }
      }
      return null;
    }

    function applyInstantTheme(index: number) {
      const theme = THEME_COLORS[sections[index]?.dataset.theme ?? ''];
      if (!theme) return;
      document.body.style.backgroundColor = theme.bg;
      document.body.dataset.pageTheme = theme.text;
    }

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    async function init() {
      const target = resolveTarget();
      if (target !== null) {
        // Never the intro overlay over a landing that's resuming a visit,
        // not starting one.
        document.documentElement.dataset.loader = 'done';
        try {
          await document.fonts?.ready;
        } catch {
          /* ignore */
        }
        if (cancelled) return;
        if (typeof target === 'number') window.scrollTo(0, target);
        else target.scrollIntoView();
      }
      if (cancelled) return;

      // Whichever section is actually on screen now (section 0 for a
      // fresh visit, or wherever the jump above landed) gets its colour
      // immediately — section 0 and the one right after it also go
      // transparent synchronously, no GSAP needed: it's the one peeking
      // onto the first screen, so without this there'd be a real seam for
      // however long GSAP takes to load. Later sections stay on their own
      // static background until GSAP wires up their transition, so a dark
      // section's light text is never sitting on a still-light body if
      // someone scrolls fast.
      const startIndex = currentSectionIndex(sections);
      applyInstantTheme(startIndex);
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
              const idx = sections.indexOf(entry.target as HTMLElement);
              applyInstantTheme(idx);
            });
          },
          { rootMargin: '0px 0px -40% 0px' }
        );
        sections.forEach((s) => io.observe(s));
        cleanup = () => io.disconnect();
        return;
      }

      let started = false;

      function startGsap() {
        if (started) return;
        started = true;
        Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('gsap/SplitText')]).then(
          ([{ default: gsap }, { ScrollTrigger }, { SplitText }]) => {
            if (cancelled) return;
            gsap.registerPlugin(ScrollTrigger, SplitText);

            const triggers: InstanceType<typeof ScrollTrigger>[] = [];
            const splits: InstanceType<typeof SplitText>[] = [];

            sections.forEach((section, i) => {
              if (i <= startIndex) return; // already set synchronously above
              const theme = THEME_COLORS[section.dataset.theme ?? ''];
              if (!theme) return;

              // Transparent from here on: body's own background (set
              // below) is the only thing that paints behind any section,
              // so there is nowhere for a seam between two sections to
              // appear.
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
            });

            sections.forEach((section) => {
              const label = section.querySelector<HTMLElement>('[data-anim="label"]');
              const title = section.querySelector<HTMLElement>('[data-anim="title"]');
              const body = Array.from(section.querySelectorAll<HTMLElement>('[data-anim="body"]'));
              const cards = Array.from(section.querySelectorAll<HTMLElement>('[data-anim="card"]'));
              if (!label && !title && body.length === 0 && cards.length === 0) return;

              const lineEls: HTMLElement[] = [];
              const sectionSplits: InstanceType<typeof SplitText>[] = [];
              [label, title].forEach((el) => {
                if (!el) return;
                const split = new SplitText(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
                splits.push(split);
                sectionSplits.push(split);
                // SplitText (aria: "auto", the default) puts the full text
                // back on `el` as aria-label; that attribute is only
                // valid on an element whose role supports naming.
                // Headings already have one (role=heading); a plain <p>
                // (the eyebrow labels) doesn't, so give only that case
                // the role Safari/VoiceOver use for exactly this "treat
                // as one text node" situation — adding it to a heading
                // too would itself be an invalid role for that element.
                if (el.tagName === 'P') el.setAttribute('role', 'text');
                useClipPathMasks(split.lines as HTMLElement[]);
                gsap.set(split.lines, { yPercent: 100 });
                lineEls.push(...(split.lines as HTMLElement[]));
              });

              // Hidden starting state for body/card content lives in CSS
              // (globals.css, html.js [data-anim='body'|'card']), applied
              // before first paint — not set here via gsap.set() after
              // the section has already rendered, which would otherwise
              // flash visible-then-hidden the moment GSAP finally loads.

              triggers.push(
                ScrollTrigger.create({
                  trigger: section,
                  start: 'top 85%',
                  once: true,
                  onEnter: () => {
                    if (lineEls.length) {
                      gsap.to(lineEls, {
                        yPercent: 0,
                        duration: 1.0,
                        stagger: 0.08,
                        ease: 'power3.out',
                        onComplete: () => sectionSplits.forEach((s) => s.revert()),
                      });
                    }
                    if (body.length || cards.length) {
                      gsap.to([...body, ...cards], {
                        y: 0,
                        opacity: 1,
                        duration: 0.8,
                        delay: 0.15,
                        stagger: { each: 0.12, grid: 'auto', axis: 'y' },
                        ease: 'power3.out',
                      });
                    }
                  },
                })
              );

              const exitTargets = [...(label ? [label] : []), ...(title ? [title] : []), ...body, ...cards];
              if (exitTargets.length) {
                const exitTl = gsap.timeline({
                  scrollTrigger: {
                    trigger: section,
                    start: 'bottom 90%',
                    end: 'bottom 30%',
                    scrub: 0.6,
                  },
                });
                exitTl.to(exitTargets, { y: -40, opacity: 0.4, ease: 'none' });
              }
            });

            ScrollTrigger.refresh();

            cleanup = () => {
              triggers.forEach((t) => t.kill());
              splits.forEach((s) => s.revert());
              ScrollTrigger.getAll().forEach((t) => t.kill());
            };
          }
        );
      }

      // A back/forward (or hash) landing already past section 1 needs
      // GSAP right away — section 1 itself may be scrolled clean out of
      // view above us by now, so waiting on an observer watching it would
      // wait forever. Only a landing still at the top (the ordinary fresh
      // visit) goes through the lazy, scroll-triggered fetch below.
      if (startIndex > 0) {
        startGsap();
        return;
      }

      // No lookahead margin, and a real threshold rather than 0: the hero
      // is deliberately short enough that the second section already
      // peeks onto the first screen (see Hero/MyWork's own "peek"
      // sizing), so a bare "any overlap" trigger would fire on load for
      // every visitor, not just ones who actually scroll. Half the
      // section needs to be in view before it's worth the fetch — a
      // visitor who never scrolls that far never fetches GSAP at all, and
      // one who does gets a beat's head start before the section's own
      // entrance trigger ('top 85%') needs it.
      const gsapIO = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            gsapIO.disconnect();
            startGsap();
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
