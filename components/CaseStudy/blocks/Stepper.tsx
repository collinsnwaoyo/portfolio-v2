import styles from './Stepper.module.css';
import type { StepperBlock } from '../../../content/caseStudies';

export default function Stepper({ block }: { block: StepperBlock }) {
  const hasScreens = block.steps.some((s) => s.screen);

  return (
    <div className={`page-container ${styles.section}`}>
      {block.heading && <h2 className={styles.heading}>{block.heading}</h2>}
      <div className={hasScreens ? styles.layout : undefined}>
        <ol className={styles.steps} data-anim="row">
          {block.steps.map((step, i) => (
            <li key={step.heading} className={styles.step}>
              <span className={styles.stepIndex}>{String(i + 1).padStart(2, '0')}</span>
              <p className={styles.stepHeading}>{step.heading}</p>
              <p className={styles.stepBody}>{step.body}</p>
            </li>
          ))}
        </ol>
        {hasScreens && <div className={styles.screenRail} aria-hidden="true" />}
      </div>
      {block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
