import styles from './Clay.module.css';
import ClayScreen from './ClayScreen';

export default function ClayPack({ cards }: { cards?: [string, string, string] }) {
  const [cardA, cardB, cardC] = cards ?? [];
  return (
    <>
      <div className={styles.bmFloor} />
      <div className={styles.pack}>
        <div className={`${styles.face} ${styles.faceBottom} ${styles.clay} ${styles.clayDark}`} />
        <div className={`${styles.face} ${styles.faceBack} ${styles.clay} ${styles.claySide}`} />
        <div className={`${styles.face} ${styles.faceLeft} ${styles.clay} ${styles.claySide}`} />
        <div className={styles.bmLid}>
          <div className={`${styles.lTop} ${styles.clay}`} />
          <div className={`${styles.lFront} ${styles.clay}`} />
        </div>
        <div className={`${styles.card} ${styles.cardA}`}>{cardA && <ClayScreen name={cardA} />}</div>
        <div className={`${styles.card} ${styles.cardB}`}>{cardB && <ClayScreen name={cardB} />}</div>
        <div className={`${styles.card} ${styles.cardC}`}>{cardC && <ClayScreen name={cardC} />}</div>
        <div className={`${styles.face} ${styles.collarL} ${styles.clay} ${styles.clayDark}`} />
        <div className={`${styles.face} ${styles.collar} ${styles.clay} ${styles.clayDark}`} />
        <div className={`${styles.face} ${styles.faceRight} ${styles.clay} ${styles.claySide}`} />
        <div className={`${styles.face} ${styles.faceFront} ${styles.clay}`}>
          <div className={styles.emboss} />
          <div className={styles.mark}>BIBLE MATCH</div>
        </div>
      </div>
    </>
  );
}
