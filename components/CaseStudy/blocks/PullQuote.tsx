import styles from './Blocks.module.css';
import type { PullQuoteBlock } from '../../../content/caseStudies';

export default function PullQuote({ block }: { block: PullQuoteBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      <p className={styles.pullQuote} data-anim="body">
        {block.text}
      </p>
    </div>
  );
}
