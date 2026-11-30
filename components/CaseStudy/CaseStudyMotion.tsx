'use client';

import { useEffect } from 'react';
import { loadMotion, prefersReducedMotion, revealLines } from '../../lib/motion';

/**
 * Mounts once per case-study page and wires up its motion via plain DOM
 * queries + data attributes (so page.tsx stays a server component): the
 * title rises by line, [data-reveal="image"] elements reveal via
 * clip-path on scroll (the hero additionally gets [data-parallax] for a
 * gentle scrub), and [data-count] numbers count up from 0 when they
 * scroll into view. Renders nothing itself.
 */
export default function CaseStudyMotion() {
  useEffect(() => {
    if (prefersReducedMotion()) return;

    let cancelled = false;
    const cleanups: Array<() => void> = [];

    loadMotion().then(({ gsap, ScrollTrigger, SplitText }) => {
      if (cancelled) return;

      cleanups.push(revealLines(document, gsap, ScrollTrigger, SplitText, '[data-anim="title"]'));

      // Hidden starting state (clip-path) lives in CSS (globals.css,
      // html.js [data-reveal='image']), applied before first paint.
      document.querySelectorAll<HTMLElement>('[data-reveal="image"]').forEach((el) => {
        const trigger = ScrollTrigger.create({
          trigger: el,
          start: 'top 85%',
          once: true,
          onEnter: () => {
            gsap.to(el, {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 1,
              ease: 'power3.out',
              onComplete: () => gsap.set(el, { clearProps: 'clipPath' }),
            });
          },
        });
        cleanups.push(() => trigger.kill());
      });

      document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
        const tween = gsap.to(el, {
          yPercent: -8,
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
        });
        cleanups.push(() => {
          tween.scrollTrigger?.kill();
          tween.kill();
        });
      });

      document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
        const original = el.textContent ?? '';
        const match = original.match(/^(\D*)(\d[\d,]*)([\s\S]*)$/);
        if (!match) return;
        const [, prefix, digits, suffix] = match;
        const target = parseInt(digits.replace(/,/g, ''), 10);
        if (!Number.isFinite(target)) return;
        const counter = { value: 0 };
        const trigger = ScrollTrigger.create({
          trigger: el,
          start: 'top 85%',
          once: true,
          onEnter: () => {
            el.textContent = `${prefix}0${suffix}`;
            gsap.to(counter, {
              value: target,
              duration: 1.2,
              ease: 'power1.out',
              onUpdate: () => {
                el.textContent = `${prefix}${Math.round(counter.value).toLocaleString()}${suffix}`;
              },
            });
          },
        });
        cleanups.push(() => trigger.kill());
      });

      ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return null;
}
