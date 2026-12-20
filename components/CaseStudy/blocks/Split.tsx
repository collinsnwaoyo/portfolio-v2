import styles from './Blocks.module.css';
import type { SplitBlock } from '../../../content/caseStudies';
import FramedImage from './FramedImage';

export default function Split({ block }: { block: SplitBlock }) {
  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      {block.heading && <h2 className={styles.heading} data-cg="rail">{block.heading}</h2>}
      <div className={styles.split} data-anim="row">
        <div className={styles.splitSide}>
          {block.left.image && (
            <div
              className={block.left.frame === 'phone' ? `${styles.splitImage} ${styles.splitImagePhone}` : styles.splitImage}
              style={{ aspectRatio: `${block.left.image.width} / ${block.left.image.height}` }}
            >
              <FramedImage image={block.left.image} alt={block.left.heading} frame={block.left.frame} />
            </div>
          )}
          <h3>{block.left.heading}</h3>
          <p>{block.left.body}</p>
        </div>
        <div className={styles.splitSide}>
          {block.right.image && (
            <div
              className={block.right.frame === 'phone' ? `${styles.splitImage} ${styles.splitImagePhone}` : styles.splitImage}
              style={{ aspectRatio: `${block.right.image.width} / ${block.right.image.height}` }}
            >
              <FramedImage image={block.right.image} alt={block.right.heading} frame={block.right.frame} />
            </div>
          )}
          <h3>{block.right.heading}</h3>
          <p>{block.right.body}</p>
        </div>
      </div>
    </div>
  );
}
