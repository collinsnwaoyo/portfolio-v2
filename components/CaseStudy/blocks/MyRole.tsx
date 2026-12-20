import styles from './Blocks.module.css';
import type { MyRoleBlock } from '../../../content/caseStudies';

export default function MyRole({ block }: { block: MyRoleBlock }) {
  return (
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      <h2 className={styles.heading} data-cg="rail">My role</h2>
      <div className={styles.myRole} data-anim="body" data-cg="text">
        <p>{block.text}</p>
        <p className={styles.myRoleTools}>Tools: {block.tools}</p>
      </div>
    </div>
  );
}
