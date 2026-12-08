import styles from './Clay.module.css';
import ClayScreen from './ClayScreen';

export default function ClayLaptop({
  back,
  dark,
  screen,
  screenAlign,
}: {
  back?: boolean;
  dark?: boolean;
  screen?: string;
  screenAlign?: string;
}) {
  return (
    <div className={back ? `${styles.lt} ${styles.ltBack}` : styles.lt}>
      <div className={styles.floor3} />
      <div className={styles.base}>
        <div className={styles.keys} />
        <div className={styles.pad} />
      </div>
      <div className={styles.lid}>
        <div className={styles.scr} style={dark ? { background: '#25252c' } : undefined}>
          {screen && <ClayScreen name={screen} align={screenAlign} />}
        </div>
      </div>
    </div>
  );
}
