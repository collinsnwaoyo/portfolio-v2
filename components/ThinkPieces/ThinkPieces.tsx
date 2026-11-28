import Link from 'next/link';
import styles from './ThinkPieces.module.css';
import { thinkPieces } from '../../content/content';

export default function ThinkPieces() {
  return (
    <section id="think" className={styles.section} aria-label="Think pieces" data-theme="panel">
      <div className="page-container">
      <div className={styles.grid}>
        <div>
          <p className={styles.eyebrow} data-anim="label">03 / THINK PIECES</p>
          <h2 className={styles.title} data-anim="title">How I think about the work.</h2>
        </div>
        <div className={styles.rows}>
          {thinkPieces.map((piece) => (
            <Link key={piece.slug} className={styles.row} href={`/writing/${piece.slug}/`} data-anim="card">
              {piece.title}
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </div>
      </div>
    </section>
  );
}
