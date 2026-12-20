'use client';

import { useState } from 'react';
import styles from './BeforeAfter.module.css';
import type { BeforeAfterBlock } from '../../../content/caseStudies';

export default function BeforeAfter({ block }: { block: BeforeAfterBlock }) {
  const [split, setSplit] = useState(50);

  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      <div className={styles.frame} data-reveal="image">
        <div className={styles.before} aria-hidden="true">
          <span className={`${styles.label} ${styles.beforeLabel}`}>Before</span>
        </div>
        <div className={styles.after} style={{ clipPath: `inset(0 0 0 ${split}%)` }} aria-hidden="true">
          <span className={`${styles.label} ${styles.afterLabel}`}>After</span>
        </div>
        <input
          type="range"
          className={styles.slider}
          min={0}
          max={100}
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Reveal the redesigned screen"
        />
      </div>
      {block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
