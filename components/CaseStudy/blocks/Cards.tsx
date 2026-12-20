import styles from './Blocks.module.css';
import type { CardsBlock } from '../../../content/caseStudies';
import FramedImage from './FramedImage';

export default function Cards({ block }: { block: CardsBlock }) {
  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      {block.heading && <h2 className={styles.heading} data-cg="rail">{block.heading}</h2>}
      <div className={styles.cardGrid} data-anim="row">
        {block.items.map((item) => (
          <div key={item.heading} className={styles.card}>
            {item.image && (
              <div
                className={styles.splitImage}
                style={{ aspectRatio: `${item.image.width} / ${item.image.height}` }}
              >
                <FramedImage image={item.image} alt={item.heading} frame={item.frame} />
              </div>
            )}
            <p className={styles.cardHeading}>{item.heading}</p>
            <p className={styles.cardBody}>{item.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
