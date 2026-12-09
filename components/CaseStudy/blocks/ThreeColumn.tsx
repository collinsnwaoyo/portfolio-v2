import styles from './Blocks.module.css';
import type { ThreeColumnBlock } from '../../../content/caseStudies';

export default function ThreeColumn({ block }: { block: ThreeColumnBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      {block.heading && <h2 className={styles.heading}>{block.heading}</h2>}
      {block.body && <p className={styles.threeColBody}>{block.body}</p>}
      <div className={styles.threeCol} data-anim="row">
        {block.columns.map((col) => (
          <div key={col.heading}>
            <p className={styles.threeColHeading}>{col.heading}</p>
            <ul className={styles.threeColList}>
              {col.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
