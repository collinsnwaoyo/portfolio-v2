import styles from './Blocks.module.css';
import type { MyRoleBlock } from '../../../content/caseStudies';

export default function MyRole({ block }: { block: MyRoleBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      <h2 className={styles.heading}>My role</h2>
      <div className={styles.myRole} data-anim="body">
        <p>{block.text}</p>
        <p className={styles.myRoleTools}>Tools: {block.tools}</p>
      </div>
    </div>
  );
}
