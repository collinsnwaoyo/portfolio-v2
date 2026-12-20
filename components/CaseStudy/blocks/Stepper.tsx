'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './Stepper.module.css';
import type { StepperBlock } from '../../../content/caseStudies';
import FramedImage from './FramedImage';

// The sticky rail shows the screen for whichever step is most in view —
// all screens are mounted (so there's nothing to fetch on swap), stacked
// absolutely, and only the active one is visible. IntersectionObserver
// over each step <li>, not scroll math: simplest thing that tracks which
// step the reader is at without measuring anything.
export default function Stepper({ block }: { block: StepperBlock }) {
  const hasScreens = block.steps.some((s) => s.screenImage);
  const [active, setActive] = useState(0);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    if (!hasScreens) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = stepRefs.current.findIndex((el) => el === entry.target);
          if (index !== -1) setActive(index);
        });
      },
      { rootMargin: '-40% 0px -40% 0px' }
    );
    stepRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [hasScreens]);

  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      {block.heading && <h2 className={styles.heading} data-cg="rail">{block.heading}</h2>}
      <div className={hasScreens ? styles.layout : undefined}>
        <ol className={styles.steps} data-anim="row">
          {block.steps.map((step, i) => (
            <li
              key={step.heading}
              ref={(el) => {
                stepRefs.current[i] = el;
              }}
              className={styles.step}
            >
              <span className={styles.stepIndex}>{String(i + 1).padStart(2, '0')}</span>
              <p className={styles.stepHeading}>{step.heading}</p>
              <p className={styles.stepBody}>{step.body}</p>
            </li>
          ))}
        </ol>
        {hasScreens && (
          <div className={styles.screenRail}>
            {block.steps.map(
              (step, i) =>
                step.screenImage && (
                  <div key={step.heading} className={i === active ? styles.screenActive : styles.screenHidden}>
                    <FramedImage image={step.screenImage} alt={step.screen ?? step.heading} frame={block.frame} />
                  </div>
                )
            )}
          </div>
        )}
      </div>
      {block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
