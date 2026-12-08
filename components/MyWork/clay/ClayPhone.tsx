import type { ReactNode } from 'react';
import styles from './Clay.module.css';
import ClayScreen from './ClayScreen';

export default function ClayPhone({
  rear,
  screen,
  screenClassName,
  children,
}: {
  rear?: boolean;
  screen?: string;
  screenClassName?: string;
  children?: ReactNode;
}) {
  return (
    <div className={rear ? `${styles.phone} ${styles.phoneRear}` : styles.phone}>
      <div className={styles.phoneBtn} />
      <div className={screenClassName ? `${styles.scr} ${screenClassName}` : styles.scr}>
        {children ?? (screen && <ClayScreen name={screen} />)}
      </div>
    </div>
  );
}
