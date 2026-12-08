import styles from './Blocks.module.css';
import type { CardsBlock } from '../../../content/caseStudies';

export default function Cards({ block }: { block: CardsBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      {block.heading && <h2 className={styles.heading}>{block.heading}</h2>}
      <div className={styles.cardGrid} data-anim="row">
        {block.items.map((item) => (
          <div key={item.heading} className={styles.card}>
            <p className={styles.cardHeading}>{item.heading}</p>
            <p className={styles.cardBody}>{item.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
