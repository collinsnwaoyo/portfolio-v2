import styles from './Opener.module.css';
import type { OpenerBlock } from '../../../content/caseStudies';

export default function Opener({ block }: { block: OpenerBlock }) {
  return (
    <div className={`page-container ${styles.wrap}`}>
      {block.variant === 'number' && block.bigFigure && <p className={styles.bigFigure}>{block.bigFigure}</p>}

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
        <div className={styles.panelsRow} aria-hidden="true">
          {block.panels.map((p) => (
            <div key={p.label} className={styles.panel}>
              <span className={styles.panelLabel}>{p.label}</span>
            </div>
          ))}
        </div>
      )}

      {(block.variant === 'imageLed' || block.variant === 'before') && (
        <div className={block.variant === 'before' ? styles.beforeBox : styles.imageBox} aria-hidden="true" />
      )}

      {block.variant === 'motion' && (
        <div className={styles.motionBox} aria-hidden="true">
          <span className={styles.motionDot} />
          <span className={styles.motionLine} />
          <span className={styles.motionDot} />
          <span className={styles.motionLine} />
          <span className={styles.motionDot} />
        </div>
      )}

      <h1 className={styles.title}>{block.title}</h1>
      <p className={styles.intro} data-anim="body">
        {block.intro}
      </p>
    </div>
  );
}
