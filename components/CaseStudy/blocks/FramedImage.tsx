import styles from './FramedImage.module.css';
import type { Frame, ImageRef } from '../../../content/caseStudies';
import { asset } from '../../../lib/paths';

function Picture({ image, alt, natural }: { image: ImageRef; alt: string; natural?: boolean }) {
  const avif = image.src.replace(/\.webp$/, '.avif');
  return (
    <picture className={natural ? styles.pictureNatural : styles.picture}>
      <source srcSet={asset(avif)} type="image/avif" />
      <source srcSet={asset(image.src)} type="image/webp" />
      <img
        src={asset(image.src)}
        alt={alt}
        width={image.width}
        height={image.height}
        loading="lazy"
        decoding="async"
        className={natural ? styles.imgNatural : styles.img}
      />
    </picture>
  );
}

// A screenshot inside an optional device chrome. Fills whatever box the
// caller sizes (the caller's own aspect-ratio'd wrapper) — this component
// never sets its own width/height, only the chrome and the reveal hook.
// `natural`, 'none'-frame only: size to the image's own aspect ratio
// instead of covering a pre-shaped box (the Opener's frameless image-led
// variant, which has no fixed aspect-ratio to crop to).
export default function FramedImage({
  image,
  alt,
  frame,
  natural,
}: {
  image: ImageRef;
  alt: string;
  frame?: Frame;
  natural?: boolean;
}) {
  if (frame === 'browser') {
    return (
      <div className={styles.browser} data-reveal="image">
        <div className={styles.browserBar} aria-hidden="true">
          <span className={styles.dot} />
          <span className={styles.dot} />
          <span className={styles.dot} />
        </div>
        <div className={styles.browserScreen}>
          <Picture image={image} alt={alt} />
        </div>
      </div>
    );
  }

  if (frame === 'phone') {
    return (
      <div className={styles.phone} data-reveal="image">
        <div className={styles.phoneNotch} aria-hidden="true" />
        <div className={styles.phoneScreen}>
          <Picture image={image} alt={alt} />
        </div>
      </div>
    );
  }

  return (
    <div className={natural ? styles.plainNatural : styles.plain} data-reveal="image">
      <Picture image={image} alt={alt} natural={natural} />
    </div>
  );
}
