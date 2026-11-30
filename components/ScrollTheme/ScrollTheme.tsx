'use client';

import { useEffect } from 'react';
import { useClipPathMasks } from '../../lib/motion';

const THEME_COLORS: Record<string, { bg: string; text: 'ink' | 'paper' }> = {
  light: { bg: '#ffffff', text: 'ink' },
  panel: { bg: '#f3f3f1', text: 'ink' },
  dark: { bg: '#0e0e0e', text: 'paper' },
};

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
 */
export default function ScrollTheme() {
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-theme]'));
    if (sections.length === 0) return;

    // The first section's colour needs no plugin and no scroll at all.
    const first = THEME_COLORS[sections[0].dataset.theme ?? ''];
    if (first) {
      document.body.style.backgroundColor = first.bg;
      sections[0].style.background = 'transparent';
      document.body.dataset.pageTheme = first.text;
    }
    if (sections.length < 2) return;

    // The second section is clear immediately too (cheap — no GSAP
    // needed), not only once GSAP loads: it's the one peeking onto the
    // first screen, so without this there'd be a real, visible seam
    // between it and the hero for however long GSAP takes to load. Later
    // sections stay on their own static background until GSAP actually
    // wires up their transition, so a dark section's light text is never
    // sitting on the (still-light) body colour if someone scrolls fast.
    sections[1].style.background = 'transparent';

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce) {
      // Instant swap, no movement, no GSAP: a section's background (and
      // the shared fixed layer behind it) flips the moment its top
      // crosses 60% of the viewport, matching the non-reduced version's
      // own threshold, in both scroll directions.
      sections.slice(1).forEach((s) => {
        s.style.background = 'transparent';
      });
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const section = entry.target as HTMLElement;
            const theme = THEME_COLORS[section.dataset.theme ?? ''];
            if (!theme) return;
            document.body.style.backgroundColor = theme.bg;
            document.body.dataset.pageTheme = theme.text;
          });
        },
        { rootMargin: '0px 0px -40% 0px' }
      );
      sections.slice(1).forEach((s) => io.observe(s));
      return () => io.disconnect();
    }

    let cancelled = false;
    let cleanup: (() => void) | undefined;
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
            if (i === 0) return; // already set synchronously above
            const theme = THEME_COLORS[section.dataset.theme ?? ''];
            if (!theme) return;

            // Transparent from here on: body's own background (set below)
            // is the only thing that paints behind any section, so there
            // is nowhere for a seam between two sections to appear.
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
              // back on `el` as aria-label; that attribute is only valid
              // on an element whose role supports naming. Headings
              // already have one (role=heading); a plain <p> (the eyebrow
              // labels) doesn't, so give only that case the role
              // Safari/VoiceOver use for exactly this "treat as one text
              // node" situation — adding it to a heading too would itself
              // be an invalid role for that element.
              if (el.tagName === 'P') el.setAttribute('role', 'text');
              useClipPathMasks(split.lines as HTMLElement[]);
              gsap.set(split.lines, { yPercent: 100 });
              lineEls.push(...(split.lines as HTMLElement[]));
            });

            // Hidden starting state for body/card content lives in CSS
            // (globals.css, html.js [data-anim='body'|'card']), applied
            // before first paint — not set here via gsap.set() after the
            // section has already rendered, which would otherwise flash
            // visible-then-hidden the moment GSAP finally loads.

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

    // No lookahead margin, and a real threshold rather than 0: the hero
    // is deliberately short enough that the second section already peeks
    // onto the first screen (see Hero/MyWork's own "peek" sizing), so a
    // bare "any overlap" trigger would fire on load for every visitor,
    // not just ones who actually scroll. Half the section needs to be in
    // view before it's worth the fetch — a visitor who never scrolls
    // that far never fetches GSAP at all, and one who does gets a beat's
    // head start before the section's own entrance trigger ('top 85%')
    // needs it. Worst case for a very short viewport, that section's own
    // reveal plays a little late (or not at all, falling back to its
    // always-visible markup) — every section after it still gets the
    // full treatment once GSAP has loaded.
    const gsapIO = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          gsapIO.disconnect();
          startGsap();
        }
      },
      { threshold: 0.5 }
    );
    gsapIO.observe(sections[1]);

    return () => {
      cancelled = true;
      gsapIO.disconnect();
      cleanup?.();
    };
  }, []);

  return null;
}
