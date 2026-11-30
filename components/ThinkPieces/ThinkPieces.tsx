'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import styles from './ThinkPieces.module.css';
import { thinkPieces } from '../../content/content';
import { whenNear, prefersReducedMotion } from '../../lib/motion';

export default function ThinkPieces() {
  const rowsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = rowsRef.current;
    if (!container || prefersReducedMotion()) return;
    const rows = Array.from(container.querySelectorAll<HTMLElement>(`.${styles.row}`));
    if (rows.length === 0) return;

    let cancelled = false;
    whenNear(container).then(({ gsap, ScrollTrigger }) => {
      if (cancelled) return;
      // Hidden starting state lives in CSS (ThinkPieces.module.css,
      // html.js .row), applied before first paint.
      ScrollTrigger.batch(rows, {
        start: 'top 85%',
        onEnter: (batch) =>
          gsap.to(batch, {
            x: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.08,
            ease: 'power3.out',
            onComplete: () => gsap.set(batch, { clearProps: 'transform,opacity' }),
          }),
        once: true,
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id="think" className={styles.section} aria-label="Think pieces" data-theme="panel">
      <div className="page-container">
      <div className={styles.grid}>
        <div>
          <h2 className={styles.title} data-anim="title">How I think about the work.</h2>
        </div>
        <div className={styles.rows} ref={rowsRef}>
          {thinkPieces.map((piece) => (
            <Link key={piece.slug} className={styles.row} href={`/writing/${piece.slug}/`}>
              {piece.title}
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </div>
      </div>
    </section>
  );
}
