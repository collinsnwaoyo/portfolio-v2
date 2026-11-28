'use client';

import { useEffect, useRef } from 'react';
import styles from './ScrollTheme.module.css';

const THEME_COLORS: Record<string, { bg: string; text: 'ink' | 'paper' }> = {
  light: { bg: '#ffffff', text: 'ink' },
  panel: { bg: '#f3f3f1', text: 'ink' },
  dark: { bg: '#0e0e0e', text: 'paper' },
};

/**
 * The homepage's scroll theme (PRD Motion, "Elsewhere"): a fixed background
 * layer cross-fades between each section's colour as it crosses 60% of the
 * viewport, scrubbed so it reverses on scroll up; section labels/titles
 * rise line by line and body content/cards follow, then drift out as the
 * next section takes over.
 *
 * Every section already carries its own background and starts its content
 * fully visible in plain CSS/markup, so nothing is hidden if the script
 * fails to load. Once GSAP does load, each section's own background is
 * scrubbed in lockstep with the fixed layer (rather than going transparent
 * and leaving the fixed layer to show through alone) so a contrast checker
 * walking the DOM can still resolve what's actually on screen. Reduced
 * motion gets an instant colour swap with no movement at all.
 */
export default function ScrollTheme() {
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bg = bgRef.current;
    if (!bg) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-theme]'));
    if (sections.length === 0) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    // Load GSAP only once the page has fully loaded and gone idle, rather
    // than racing it against the loader/hero's own first paint — this is
    // well-scrubbed scroll motion, not above-the-fold content, so there's
    // no rush to have it ready, and it shouldn't cost the real above-the-
    // fold work any main-thread time.
    const idle =
      'requestIdleCallback' in window
        ? window.requestIdleCallback.bind(window)
        : (cb: () => void) => window.setTimeout(cb, 200);
    let idleHandle: number | ReturnType<typeof setTimeout> = 0;
    const scheduleIdle = () => {
      idleHandle = idle(() => {
        if (cancelled) return;
        start();
      });
    };
    if (document.readyState === 'complete') {
      scheduleIdle();
    } else {
      window.addEventListener('load', scheduleIdle, { once: true });
    }

    function start() {
      Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('gsap/SplitText')]).then(
        ([{ default: gsap }, { ScrollTrigger }, { SplitText }]) => {
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger, SplitText);

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const triggers: InstanceType<typeof ScrollTrigger>[] = [];
        const splits: InstanceType<typeof SplitText>[] = [];

        sections.forEach((section, i) => {
          const theme = THEME_COLORS[section.dataset.theme ?? ''];
          if (!theme) return;

          // The fixed layer is the actual crossfade; each section's own
          // background is kept in lockstep with it (instead of ever going
          // transparent) purely so a contrast checker walking the DOM can
          // still resolve what's really on screen — a transparent section
          // relying on a sibling fixed element behind it is invisible to
          // that kind of static analysis even though it renders correctly.
          const targets = [bg, section];

          if (i === 0) {
            gsap.set(targets, { backgroundColor: theme.bg });
            document.body.dataset.pageTheme = theme.text;
            return;
          }

          if (reduce) {
            triggers.push(
              ScrollTrigger.create({
                trigger: section,
                start: 'top 60%',
                onEnter: () => {
                  gsap.set(targets, { backgroundColor: theme.bg });
                  document.body.dataset.pageTheme = theme.text;
                },
                onEnterBack: () => {
                  gsap.set(targets, { backgroundColor: theme.bg });
                  document.body.dataset.pageTheme = theme.text;
                },
              })
            );
            return;
          }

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
          tl.to(targets, { backgroundColor: theme.bg, ease: 'power2.inOut' });
        });

        sections.forEach((section) => {
          const label = section.querySelector<HTMLElement>('[data-anim="label"]');
          const title = section.querySelector<HTMLElement>('[data-anim="title"]');
          const body = Array.from(section.querySelectorAll<HTMLElement>('[data-anim="body"]'));
          const cards = Array.from(section.querySelectorAll<HTMLElement>('[data-anim="card"]'));
          if (!label && !title && body.length === 0 && cards.length === 0) return;

          const lineEls: HTMLElement[] = [];
          [label, title].forEach((el) => {
            if (!el) return;
            if (reduce) return;
            const split = new SplitText(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
            splits.push(split);
            // SplitText (aria: "auto", the default) puts the full text back
            // on `el` as aria-label; that attribute is only valid on an
            // element whose role supports naming. Headings already have one
            // (role=heading); a plain <p> (the eyebrow labels) doesn't, so
            // give only that case the role Safari/VoiceOver use for exactly
            // this "treat as one text node" situation — adding it to a
            // heading too would itself be an invalid role for that element.
            if (el.tagName === 'P') el.setAttribute('role', 'text');
            gsap.set(split.lines, { yPercent: 100 });
            lineEls.push(...(split.lines as HTMLElement[]));
          });

          if (!reduce) {
            if (body.length) gsap.set(body, { y: 24, opacity: 0 });
            if (cards.length) gsap.set(cards, { y: 24, opacity: 0 });
          }

          triggers.push(
            ScrollTrigger.create({
              trigger: section,
              start: 'top 85%',
              once: true,
              onEnter: () => {
                if (reduce) return;
                if (lineEls.length) {
                  gsap.to(lineEls, { yPercent: 0, duration: 1.0, stagger: 0.08, ease: 'power3.out' });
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

          if (!reduce) {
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
          }
        });

        ScrollTrigger.refresh();

        cleanup = () => {
          triggers.forEach((t) => t.kill());
          splits.forEach((s) => s.revert());
          ScrollTrigger.getAll().forEach((t) => t.kill());
        };
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('load', scheduleIdle);
      if ('cancelIdleCallback' in window && typeof idleHandle === 'number') {
        window.cancelIdleCallback(idleHandle);
      } else {
        window.clearTimeout(idleHandle as unknown as number);
      }
      cleanup?.();
    };
  }, []);

  return <div ref={bgRef} className={styles.bg} aria-hidden="true" />;
}
