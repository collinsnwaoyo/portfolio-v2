import styles from './Sequence.module.css';
import type { TimelineBlock } from '../../../content/caseStudies';

export default function Timeline({ block }: { block: TimelineBlock }) {
  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      {block.heading && <h2 className={styles.heading} data-cg="rail">{block.heading}</h2>}
      <div className={styles.timeline} data-anim="row">
        {block.events.map((e) => (
          <div key={`${e.time}-${e.label}`} className={styles.timelineRow}>
            <span className={styles.timelineTime}>{e.time}</span>
            <span className={styles.timelineLabel}>{e.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
