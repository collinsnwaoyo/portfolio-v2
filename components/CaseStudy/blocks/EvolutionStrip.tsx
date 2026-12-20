import styles from './Sequence.module.css';
import type { EvolutionStripBlock } from '../../../content/caseStudies';

export default function EvolutionStrip({ block }: { block: EvolutionStripBlock }) {
  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      {block.heading && <h2 className={styles.heading} data-cg="rail">{block.heading}</h2>}
      <div className={styles.strip} data-anim="row">
        {block.steps.map((step, i) => (
          <div key={step.heading} className={styles.stripStep}>
            <span className={styles.stepIndex}>{String(i + 1).padStart(2, '0')}</span>
            <p className={styles.stepHeading}>{step.heading}</p>
            <p className={styles.stepBody}>{step.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
