import type { ReactNode } from 'react';
import styles from './Clay.module.css';
import ClayScreen from './ClayScreen';

export default function ClayMonitor({
  offset,
  screen,
  screenAlign,
  screenPan,
  screenClassName,
  children,
}: {
  offset?: boolean;
  screen?: string;
  screenAlign?: string;
  screenPan?: string;
  screenClassName?: string;
  children?: ReactNode;
}) {
  return (
    <div className={offset ? `${styles.mnWrap} ${styles.mnWrapOffset}` : styles.mnWrap}>
      <div className={styles.mnShadow} />
      <div className={styles.mnFoot} />
      <div className={styles.mnNeck} />
      <div className={styles.mn}>
        <div className={screenClassName ? `${styles.scr} ${screenClassName}` : styles.scr}>
          {children ?? (screen && <ClayScreen name={screen} align={screenAlign} pan={screenPan} />)}
        </div>
        <div className={styles.chin} />
      </div>
    </div>
  );
}
