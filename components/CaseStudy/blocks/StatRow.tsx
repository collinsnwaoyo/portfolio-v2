import styles from './Blocks.module.css';
import type { StatRowBlock } from '../../../content/caseStudies';

export default function StatRow({ block }: { block: StatRowBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      <div className={styles.statGrid} data-anim="row">
        {block.stats.map((stat) => (
          <div key={stat.label} className={styles.statCol}>
            <p className={styles.statValue} data-count>
              {stat.value}
            </p>
            <p className={styles.statLabel}>{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
