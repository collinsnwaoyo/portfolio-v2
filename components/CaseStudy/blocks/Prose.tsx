import styles from './Blocks.module.css';
import type { ProseBlock } from '../../../content/caseStudies';

export default function Prose({ block }: { block: ProseBlock }) {
  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      {block.heading && <h2 className={styles.heading} data-cg="rail">{block.heading}</h2>}
      <div className={styles.prose} data-anim="body" data-cg="text">
        {block.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </div>
  );
}
