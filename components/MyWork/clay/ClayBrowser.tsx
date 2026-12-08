import styles from './Clay.module.css';
import ClayScreen from './ClayScreen';

export default function ClayBrowser({ screen, screenPan }: { screen?: string; screenPan?: string }) {
  return (
    <div className={styles.bwWrap}>
      <div className={styles.bw}>
        <div className={styles.bar}>
          <i />
          <i />
          <i />
        </div>
        <div className={styles.url} />
        <div className={styles.scr}>{screen && <ClayScreen name={screen} pan={screenPan} />}</div>
      </div>
    </div>
  );
}
