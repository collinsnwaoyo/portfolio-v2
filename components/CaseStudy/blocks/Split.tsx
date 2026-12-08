import styles from './Blocks.module.css';
import type { SplitBlock } from '../../../content/caseStudies';

export default function Split({ block }: { block: SplitBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      {block.heading && <h2 className={styles.heading}>{block.heading}</h2>}
      <div className={styles.split} data-anim="row">
        <div className={styles.splitSide}>
          <h3>{block.left.heading}</h3>
          <p>{block.left.body}</p>
        </div>
        <div className={styles.splitSide}>
          <h3>{block.right.heading}</h3>
          <p>{block.right.body}</p>
        </div>
      </div>
    </div>
  );
}
