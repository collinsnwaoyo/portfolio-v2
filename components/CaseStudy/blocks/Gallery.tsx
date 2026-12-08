import styles from './Gallery.module.css';
import type { GalleryBlock } from '../../../content/caseStudies';

const layoutClass = {
  masonry: styles.masonry,
  filmstrip: styles.filmstrip,
  fullBleed: styles.fullBleed,
};

export default function Gallery({ block }: { block: GalleryBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      {block.heading && <h2 className={styles.heading}>{block.heading}</h2>}
      <div className={layoutClass[block.layout]} data-reveal="image">
        {Array.from({ length: block.count }).map((_, i) => (
          <div key={i} className={styles.item} aria-hidden="true" />
        ))}
      </div>
      {block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
