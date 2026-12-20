import styles from './Blocks.module.css';
import type { ReflectionBlock } from '../../../content/caseStudies';

export default function Reflection({ block }: { block: ReflectionBlock }) {
  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      <h2 className={styles.heading} data-cg="rail">What I would do differently</h2>
      <div className={styles.reflection} data-anim="body" data-cg="text">
        <p>{block.text}</p>
      </div>
    </div>
  );
}
