'use client';

import { useEffect, useRef } from 'react';
import styles from './Clay.module.css';
import { prefersReducedMotion } from '../../../motion/engine';

// The one piece of JS the covers are allowed beyond CSS (build brief,
// "Covers"): cycling --brand through three invented colours on hover, so
// the live specimen's table header visibly re-skins while you look at it.
const BRANDS = ['#3A5BD9', '#0F8A6B', '#C2453A'];

export default function ClaySlabs() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let i = 0;
    const set = (c: string) => el.style.setProperty('--brand', c);
    const onEnter = () => {
      clearInterval(timer);
      timer = setInterval(() => {
        i = (i + 1) % BRANDS.length;
        set(BRANDS[i]);
      }, 900);
    };
    const onLeave = () => {
      clearInterval(timer);
      i = 0;
      set(BRANDS[0]);
    };
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      clearInterval(timer);
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  const swatchColors = [
    '#E9ECF1', '#CBD3E1', '#94A6C6', '#5B74A3', '#34496F', '#1D2B45',
    '#F3EDE4', '#E2D2BC', '#C7A985', '#9C7651', '#6E4F33', '#3F2C1D',
    '#E8F1EC', '#C6DECF', '#8FBDA0', '#579872', '#336B4D', '#1C3F2D',
  ];

  return (
    <div ref={ref} className={styles.dsStage} style={{ position: 'absolute', inset: 0 }}>
      <div className={styles.dsShadow} />
      <div className={styles.stack}>
        <div className={`${styles.slab} ${styles.slabS1}`}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 14, overflow: 'hidden', background: 'linear-gradient(150deg,#F6F6F2,#EAEAE6)', boxShadow: 'inset 0 0 0 1px rgba(60,70,90,.08), inset 0 1px 0 #fff' }}>
            <div className={styles.swatches}>
              {swatchColors.map((c, i) => (
                <i key={i} style={{ background: c }} />
              ))}
            </div>
          </div>
          <div className={styles.edgeS} />
          <div className={styles.edgeE} />
        </div>
        <div className={`${styles.slab} ${styles.slabS2}`}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 14, overflow: 'hidden', background: 'linear-gradient(150deg,#F6F6F2,#EAEAE6)', boxShadow: 'inset 0 0 0 1px rgba(60,70,90,.08), inset 0 1px 0 #fff' }}>
            <div className={styles.brandfill} />
            <div className={styles.grid8} />
          </div>
          <div className={styles.edgeS} />
          <div className={styles.edgeE} />
        </div>
        <div className={`${styles.slab} ${styles.slabS3}`}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 14, overflow: 'hidden', background: 'linear-gradient(150deg,#F6F6F2,#EAEAE6)', boxShadow: 'inset 0 0 0 1px rgba(60,70,90,.08), inset 0 1px 0 #fff' }}>
            <div className={styles.bp} />
            <div className={styles.tbl}>
              <div className={styles.tblHd} />
              <div className={styles.tblRow}>
                <b className={styles.primary} style={{ width: '22%' }} />
                <b style={{ width: '40%' }} />
                <b style={{ width: '18%' }} />
              </div>
              <div className={styles.tblRow}>
                <b style={{ width: '30%' }} />
                <b style={{ width: '28%' }} />
                <b className={styles.primary} style={{ width: '16%' }} />
              </div>
              <div className={styles.tblRow}>
                <b className={styles.primary} style={{ width: '18%' }} />
                <b style={{ width: '36%' }} />
                <b style={{ width: '20%' }} />
              </div>
              <div className={styles.tblRow}>
                <b style={{ width: '26%' }} />
                <b style={{ width: '30%' }} />
                <b style={{ width: '22%' }} />
              </div>
            </div>
          </div>
          <div className={styles.edgeS} />
          <div className={styles.edgeE} />
        </div>
      </div>
    </div>
  );
}
