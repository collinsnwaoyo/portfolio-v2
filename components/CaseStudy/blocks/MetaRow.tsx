import styles from './Blocks.module.css';
import type { MetaRowBlock } from '../../../content/caseStudies';

export default function MetaRow({ block }: { block: MetaRowBlock }) {
  return (
    <div className="page-container">
      <div className={styles.metaRow} data-anim="row">
        {block.items.map((item) => (
          <div key={item.label}>
            <p className={styles.metaLabel}>{item.label}</p>
            <p className={styles.metaValue}>{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
