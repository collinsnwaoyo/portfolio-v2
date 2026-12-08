import type { CSSProperties } from 'react';
import styles from './Clay.module.css';
import ClayMonitor from './ClayMonitor';
import ClayLaptop from './ClayLaptop';
import ClayBrowser from './ClayBrowser';
import ClayPhone from './ClayPhone';
import ClayPack from './ClayPack';
import ClaySlabs from './ClaySlabs';
import ClayCard from './ClayCard';
import { type ClayCoverConfig } from '../../../content/clayCovers';

// Built from docs/prototypes/covers/index.html (approved 8 December): one
// orchestrator composing the seven device primitives per case, instead of
// thirteen near-duplicate files, since the brief's "ClayPhone, ClayLaptop,
// ClayMonitor, ClayBrowser, ClayPack, ClaySlabs, ClayCard" are the real
// reusable unit, not the thirteen covers themselves.
const hasFloor2: Record<ClayCoverConfig['variant'], boolean> = {
  monitor: false,
  laptop: false,
  'laptop-dark': false,
  'laptop-phone': true,
  browser: true,
  phone: true,
  'phone-duo': true,
  'monitor-phone-card': false,
  'monitor-phone': false,
  slabs: false,
  pack: false,
};

export default function ClayCover({ config }: { config: ClayCoverConfig }) {
  const { variant, accent, shape, screen, screenAlign, screenPan, screens, cards } = config;
  const stageClass = shape === 'wide' ? `${styles.stage} ${styles.wideStage}` : styles.stage;

  return (
    <div className={styles.cover} style={{ '--c': accent } as CSSProperties}>
      <div className={stageClass}>
        {hasFloor2[variant] && <div className={styles.floor2} />}
        {variant === 'monitor' && <ClayMonitor screen={screen} screenAlign={screenAlign} screenPan={screenPan} />}
        {variant === 'laptop' && <ClayLaptop screen={screen} screenAlign={screenAlign} />}
        {variant === 'laptop-dark' && <ClayLaptop dark screen={screen} screenAlign={screenAlign} />}
        {variant === 'laptop-phone' && (
          <>
            <ClayLaptop back screen={screens?.[0]} />
            <div className={`${styles.phWrap} ${styles.phoneFront}`}>
              <ClayPhone screen={screens?.[1]} />
            </div>
          </>
        )}
        {variant === 'browser' && <ClayBrowser screen={screen} screenPan={screenPan} />}
        {variant === 'phone' && (
          <div className={styles.phWrap}>
            <ClayPhone screen={screen} />
          </div>
        )}
        {variant === 'phone-duo' && (
          <div className={`${styles.phWrap} ${styles.duoWrap}`}>
            <ClayPhone rear screen={screens?.[0]} />
            <ClayPhone screen={screens?.[1]} />
          </div>
        )}
        {variant === 'monitor-phone-card' && (
          <>
            <ClayMonitor offset screenClassName={styles.rbSite}>
              <div className={styles.nav}>
                <i />
                <div className={styles.navDots}>
                  <b />
                  <b />
                  <b />
                </div>
              </div>
              <div className={styles.rbHeading}>Transform your organisation, with technology</div>
              <p />
              <div className={styles.rbCta} />
              <div className={styles.rbBlock} />
            </ClayMonitor>
            <div className={`${styles.phWrap} ${styles.phoneFront} ${styles.phoneFrontOffset}`}>
              <ClayPhone screenClassName={styles.rbSocial}>
                <div className={styles.hd}>
                  <i />
                  <b />
                </div>
                <div className={styles.rbPost}>What&rsquo;s new</div>
                <div className={`${styles.rbPost} ${styles.rbPostDark}`}>Why we&rsquo;re different</div>
              </ClayPhone>
            </div>
            <ClayCard />
          </>
        )}
        {variant === 'monitor-phone' && (
          <>
            <ClayMonitor offset screen={screens?.[0]} />
            <div className={`${styles.phWrap} ${styles.phoneFront} ${styles.phoneFrontOffset}`}>
              <ClayPhone screen={screens?.[1]} />
            </div>
          </>
        )}
        {variant === 'slabs' && <ClaySlabs />}
        {variant === 'pack' && <ClayPack cards={cards} />}
      </div>
      <div className={styles.grain} />
    </div>
  );
}
