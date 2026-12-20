import styles from './Blocks.module.css';
import type { PullQuoteBlock } from '../../../content/caseStudies';

export default function PullQuote({ block }: { block: PullQuoteBlock }) {
  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      <p className={styles.pullQuote} data-anim="body" data-cg="text">
        {block.text}
      </p>
    </div>
  );
}
