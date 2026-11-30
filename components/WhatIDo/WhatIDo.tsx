'use client';

import { useEffect, useRef } from 'react';
import styles from './WhatIDo.module.css';
import { whenNear, prefersReducedMotion } from '../../lib/motion';

export default function WhatIDo() {
  const scrubRef = useRef<HTMLSpanElement>(null);

  // The plain middle clause reads grey-to-ink, word by word, scrubbed to
  // scroll position through the section — the muted lead-in and the
  // accent close keep their own fixed colours throughout, so only this
  // inner span is split and animated.
  useEffect(() => {
    const el = scrubRef.current;
    const section = el?.closest('section');
    if (!el || !section || prefersReducedMotion()) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;
    whenNear(section).then(({ gsap, ScrollTrigger, SplitText }) => {
      if (cancelled) return;
      // aria: 'none' — the default would put the full original text back
      // on `el` as aria-label, which isn't a valid attribute on a plain
      // span with no role; unnecessary here anyway, since the word spans
      // this creates stay plain, visible, readable text.
      const words = new SplitText(el, { type: 'words', aria: 'none' });
      gsap.set(words.words, { color: 'var(--muted)' });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: section, start: 'top 70%', end: 'bottom 60%', scrub: 0.5 },
      });
      tl.to(words.words, { color: 'var(--ink)', stagger: 0.5, ease: 'none' });
      cleanup = () => {
        tl.scrollTrigger?.kill();
        tl.kill();
        words.revert();
      };
      ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <section className={styles.section} aria-labelledby="what-i-do-heading" data-theme="light">
      <div className="page-container">
      <p className={styles.eyebrow} data-anim="label">02 / WHAT I DO</p>
      <h2 className={styles.statement} id="what-i-do-heading">
        <span className={styles.muted}>Logistics, energy, betting, compliance, AI, property.</span>{' '}
        <span ref={scrubRef}>
          Twenty-plus products, one method: the rules a product runs on, then the screens,
        </span>{' '}
        <span className={styles.accent}>then the code.</span>
      </h2>
      <div className={styles.columns}>
        <div className={styles.column} data-anim="card">
          <p className={styles.columnLabel}>DESIGN</p>
          <p className={styles.columnBody}>
            Product strategy
            <br />
            UX and interface design
            <br />
            Design systems
            <br />
            Brand and illustration
          </p>
        </div>
        <div className={styles.column} data-anim="card">
          <p className={styles.columnLabel}>BUILD</p>
          <p className={styles.columnBody}>
            Claude Code as my engineer
            <br />
            Next.js, Supabase, Vercel
            <br />
            Specs, data models, tests
            <br />
            Shipped to real users
          </p>
        </div>
        <div className={`${styles.column} ${styles.proof}`} data-anim="card">
          <p className={`${styles.columnLabel} ${styles.proofLabel}`}>PROOF</p>
          <p className={styles.columnBody}>
            Y Combinator final-round shortlist
            <br />
            300+ listings in a startup&rsquo;s first month
            <br />
            100,000 Bible Match units sold
            <br />
            20+ client products since 2021
          </p>
        </div>
      </div>
      </div>
    </section>
  );
}
