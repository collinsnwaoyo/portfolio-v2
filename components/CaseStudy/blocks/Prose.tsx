import styles from './Blocks.module.css';
import type { ProseBlock } from '../../../content/caseStudies';

export default function Prose({ block }: { block: ProseBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      {block.heading && <h2 className={styles.heading}>{block.heading}</h2>}
      <div className={styles.prose} data-anim="body">
        {block.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </div>
  );
}
