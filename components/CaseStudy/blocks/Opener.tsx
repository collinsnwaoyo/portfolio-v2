import styles from './Opener.module.css';
import type { OpenerBlock } from '../../../content/caseStudies';
import FramedImage from './FramedImage';
import ArrowGlyph from '../../Icons/ArrowGlyph';

// bigFigure's before/after pair (e.g. "3-4 days" -> "under 8 hours") is
// never a literal arrow character in the data — see caseStudies.ts.
function BigFigure({ value }: { value: string | [string, string] }) {
  if (!Array.isArray(value)) return <>{value}</>;
  const [from, to] = value;
  return (
    <>
      {from} <ArrowGlyph direction="right" /> {to}
    </>
  );
}

export default function Opener({ block }: { block: OpenerBlock }) {
  return (
    <div className={`page-container cg-opener ${styles.wrap}`}>
      {block.variant === 'number' && block.bigFigure && (
        <p className={styles.bigFigure}>
          <BigFigure value={block.bigFigure} />
        </p>
      )}

      {block.variant === 'timeline' && block.events && (
        <div className={styles.eventsRow} aria-hidden="true">
          {block.events.map((e) => (
            <span key={e.time} className={styles.event}>
              <span className={styles.eventTime}>{e.time}</span>
              <span className={styles.eventLabel}>{e.label}</span>
            </span>
          ))}
        </div>
      )}

      {block.variant === 'triptych' && block.panels && (
        <div className={styles.panelsRow}>
          {block.panels.map((p) =>
            p.image ? (
              <div key={p.label} className={styles.panel}>
                <FramedImage image={p.image} alt={`${p.label}: ${block.title}`} frame={block.frame} />
              </div>
            ) : (
              <div key={p.label} className={styles.panel} aria-hidden="true">
                <span className={styles.panelLabel}>{p.label}</span>
              </div>
            )
          )}
        </div>
      )}

      {(block.variant === 'imageLed' || block.variant === 'before') &&
        (block.image ? (
          <div className={block.frame === 'none' ? styles.imageBoxPlain : styles.imageBox}>
            <FramedImage image={block.image} alt={block.title} frame={block.frame} natural={block.frame === 'none'} />
          </div>
        ) : (
          <div className={block.variant === 'before' ? styles.beforeBox : styles.imageBox} aria-hidden="true" />
        ))}

      {block.variant === 'motion' && (
        <div className={styles.motionBox} aria-hidden="true">
          <span className={styles.motionDot} />
          <span className={styles.motionLine} />
          <span className={styles.motionDot} />
          <span className={styles.motionLine} />
          <span className={styles.motionDot} />
        </div>
      )}

      <h1 className={styles.title} data-long={block.title.length > 60 || undefined}>
        {block.title}
      </h1>
      <p className={styles.intro} data-anim="body">
        {block.intro}
      </p>
    </div>
  );
}
