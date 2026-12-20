import styles from './Blocks.module.css';
import type { ThreeColumnBlock } from '../../../content/caseStudies';

export default function ThreeColumn({ block }: { block: ThreeColumnBlock }) {
  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      {block.heading && <h2 className={styles.heading} data-cg="rail">{block.heading}</h2>}
      {block.body && <p className={styles.threeColBody} data-cg="text">{block.body}</p>}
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
