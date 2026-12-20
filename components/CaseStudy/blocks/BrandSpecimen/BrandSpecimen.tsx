import styles from './BrandSpecimen.module.css';
import type { BrandSpecimenBlock } from '../../../../content/caseStudies';
import { displayFonts, bodyFonts } from './fonts';

export default function BrandSpecimen({ block }: { block: BrandSpecimenBlock }) {
  const display = displayFonts[block.displayFontKey];
  const body = block.bodyFontKey ? bodyFonts[block.bodyFontKey] : undefined;

  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      {block.heading && <h2 className={styles.heading} data-cg="rail">{block.heading}</h2>}
      {block.intro && <p className={styles.intro} data-cg="text">{block.intro}</p>}

      <div data-anim="row">
        {block.colorGroups.map((group) => (
          <div key={group.heading} className={styles.group}>
            <p className={styles.groupHeading}>{group.heading}</p>
            <div className={styles.swatchGrid}>
              {group.swatches.map((swatch) => (
                <div key={swatch.name} className={styles.swatch}>
                  <div className={styles.swatchFill} style={{ background: swatch.hex }} aria-hidden="true" />
                  <span className={styles.swatchName}>{swatch.name}</span>
                  {swatch.token && <span className={styles.swatchToken}>{swatch.token}</span>}
                  <span className={styles.swatchHex}>{swatch.hex}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className={styles.typeList} data-anim="row">
        {block.typeSamples.map((sample) => (
          <div key={sample.label} className={styles.typeRow}>
            <div className={styles.typeMeta}>
              <span className={styles.typeLabel}>{sample.label}</span>
              <span className={styles.typeDetail}>{sample.meta}</span>
              <span className={styles.typeDetail}>{sample.usage}</span>
            </div>
            <p
              className={`${styles.typeSample} ${
                sample.role === 'display'
                  ? `${styles.typeSampleDisplay} ${display?.className ?? ''}`
                  : `${styles.typeSampleBody} ${body?.className ?? styles.typeSampleBodyDefault}`
              }`}
              style={sample.color ? { color: sample.color } : undefined}
            >
              {sample.sample}
            </p>
          </div>
        ))}
      </div>

      <p className={styles.fontNote}>{block.fontNote}</p>
    </div>
  );
}
