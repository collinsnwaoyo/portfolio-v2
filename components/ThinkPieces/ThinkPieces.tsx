'use client';

import Link from 'next/link';
import { ReactNode } from 'react';
import styles from './ThinkPieces.module.css';
import { thinkPieces } from '../../content/content';
import { ThemeKey } from '../../motion/state';

// Row entrance is owned by motion/ — see revealRows in motion/reveal.ts —
// via the data-anim="row" attribute below.

export default function ThinkPieces({ arrow }: { arrow: ReactNode }) {
  return (
    <section id="think" className={styles.section} aria-label="Think pieces" data-theme={ThemeKey.Panel}>
      <div className="page-container">
      <div className={styles.grid}>
        <div>
          <h2 className={styles.title} data-anim="title">How I think about the work.</h2>
        </div>
        <div className={styles.rows}>
          {thinkPieces.map((piece) => (
            <Link key={piece.slug} className={styles.row} data-anim="row" href={`/writing/${piece.slug}/`}>
              {piece.title}
              {arrow}
            </Link>
          ))}
        </div>
      </div>
      </div>
    </section>
  );
}
