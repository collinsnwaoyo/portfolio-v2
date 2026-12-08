import styles from './TallScroll.module.css';
import type { TallScrollBlock } from '../../../content/caseStudies';

export default function TallScroll({ block }: { block: TallScrollBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      <div className={styles.frame} aria-hidden="true" data-reveal="image">
        <div className={styles.screen}>
          <div className={styles.content} />
        </div>
      </div>
      {block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
