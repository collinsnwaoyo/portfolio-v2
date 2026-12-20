import styles from './TallScroll.module.css';
import type { TallScrollBlock } from '../../../content/caseStudies';
import { asset } from '../../../lib/paths';

export default function TallScroll({ block }: { block: TallScrollBlock }) {
  const { image } = block;
  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      <div className={styles.frame} data-reveal="image">
        <div className={styles.screen}>
          {image ? (
            <picture>
              <source srcSet={asset(image.src.replace(/\.webp$/, '.avif'))} type="image/avif" />
              <source srcSet={asset(image.src)} type="image/webp" />
              <img
                src={asset(image.src)}
                alt=""
                width={image.width}
                height={image.height}
                loading="lazy"
                decoding="async"
                className={styles.content}
              />
            </picture>
          ) : (
            <div className={styles.content} aria-hidden="true" />
          )}
        </div>
      </div>
      {block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
