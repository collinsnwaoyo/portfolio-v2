import styles from './Blocks.module.css';
import type { ReflectionBlock } from '../../../content/caseStudies';

export default function Reflection({ block }: { block: ReflectionBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      <h2 className={styles.heading}>What I would do differently</h2>
      <div className={styles.reflection} data-anim="body">
        <p>{block.text}</p>
      </div>
    </div>
  );
}
