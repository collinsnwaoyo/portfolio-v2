'use client';

import { useState } from 'react';
import styles from './Gallery.module.css';
import type { GalleryBlock } from '../../../content/caseStudies';
import FramedImage from './FramedImage';

const layoutClass = {
  masonry: styles.masonry,
  filmstrip: styles.filmstrip,
  fullBleed: styles.fullBleed,
};

// The one fullBleed gallery (stradha's wireframe flow) is a single very
// wide image — "zoomable" means a click toggles between fit-to-width and
// its native pixel size, scrolling horizontally to see it at full detail.
function ZoomableImage({ image, alt }: { image: NonNullable<GalleryBlock['images']>[number]; alt: string }) {
  const [zoomed, setZoomed] = useState(false);
  return (
    <div className={styles.fullBleedScroll}>
      <button
        type="button"
        className={zoomed ? `${styles.zoomItem} ${styles.zoomed}` : styles.zoomItem}
        style={zoomed ? { width: image.width, aspectRatio: `${image.width} / ${image.height}` } : undefined}
        onClick={() => setZoomed((z) => !z)}
        aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
      >
        <FramedImage image={image} alt={alt} frame="none" />
      </button>
    </div>
  );
}

export default function Gallery({ block }: { block: GalleryBlock }) {
  const items = block.images;

  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      {block.heading && <h2 className={styles.heading} data-cg="rail">{block.heading}</h2>}
      {items && block.layout === 'fullBleed' ? (
        <ZoomableImage image={items[0]} alt={block.heading ?? block.caption ?? 'Gallery image'} />
      ) : (
        <div className={layoutClass[block.layout]} data-reveal={items ? undefined : 'image'}>
          {items
            ? items.map((image, i) => (
                <div key={image.src} className={styles.item} data-reveal="image">
                  <FramedImage image={image} alt={`${block.heading ?? 'Gallery'} ${i + 1}`} frame={block.frame} />
                </div>
              ))
            : Array.from({ length: block.count }).map((_, i) => <div key={i} className={styles.item} aria-hidden="true" />)}
        </div>
      )}
      {block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
