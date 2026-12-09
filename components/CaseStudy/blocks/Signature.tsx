'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import styles from './Signature.module.css';
import type { ImageRef, SignatureBlock } from '../../../content/caseStudies';
import FramedImage from './FramedImage';
import { prefersReducedMotion } from '../../../motion/engine';
import { asset } from '../../../lib/paths';
import ClayMonitor from '../../MyWork/clay/ClayMonitor';
import ClayPhone from '../../MyWork/clay/ClayPhone';
import ClayCard from '../../MyWork/clay/ClayCard';

const GLANCE_DURATION_MS = 5000;
const RING_CIRCUMFERENCE = (2 * Math.PI * 18).toFixed(3); // matches Signature.module.css's own hardcoded value

function FiveSecondGlance({ image, line }: { image: ImageRef; line?: string }) {
  const rootRef = useRef<HTMLButtonElement>(null);
  const timeoutRef = useRef<number | undefined>(undefined);
  const [reduced, setReduced] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'running' | 'ended'>('idle');

  useEffect(() => {
    setReduced(prefersReducedMotion());
  }, []);

  function start() {
    window.clearTimeout(timeoutRef.current);
    setPhase('running');
    timeoutRef.current = window.setTimeout(() => setPhase('ended'), GLANCE_DURATION_MS);
  }

  useEffect(() => {
    if (reduced) {
      setPhase('ended');
      return;
    }
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          io.disconnect();
          start();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  return (
    <button
      type="button"
      ref={rootRef}
      className={styles.glance}
      onClick={reduced ? undefined : start}
      aria-label={phase === 'ended' ? 'Replay the five-second glance' : 'The five-second glance, counting down'}
    >
      <FramedImage image={image} alt="" frame="phone" />
      {!reduced && (
        <svg className={styles.glanceRing} viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="18" className={styles.glanceRingTrack} />
          <circle
            cx="20"
            cy="20"
            r="18"
            className={styles.glanceRingFill}
            data-phase={phase}
            style={
              {
                strokeDasharray: RING_CIRCUMFERENCE,
                '--glance-duration': `${GLANCE_DURATION_MS}ms`,
              } as CSSProperties
            }
          />
        </svg>
      )}
      <div className={styles.glanceOverlay} data-visible={phase === 'ended'}>
        {line && <p className={styles.glanceLine}>{line}</p>}
        {!reduced && <span className={styles.glanceReplay}>Tap to replay</span>}
      </div>
    </button>
  );
}

function MockupScreen({ image }: { image: ImageRef }) {
  return (
    <picture>
      <source srcSet={asset(image.src.replace(/\.webp$/, '.avif'))} type="image/avif" />
      <img src={asset(image.src)} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

function MockupSystem({ screens }: { screens?: ImageRef[] }) {
  const [forward, setForward] = useState<string | null>(null);

  function toggle(key: string) {
    setForward((cur) => (cur === key ? null : key));
  }

  const items: { key: string; label: string; node: ReactNode }[] = [
    {
      key: 'monitor',
      label: 'Laptop',
      node: <ClayMonitor>{screens?.[0] && <MockupScreen image={screens[0]} />}</ClayMonitor>,
    },
    {
      key: 'phone',
      label: 'Phone',
      node: (
        <div className={styles.mockupPhoneAnchor}>
          <ClayPhone>{screens?.[1] && <MockupScreen image={screens[1]} />}</ClayPhone>
        </div>
      ),
    },
    { key: 'card', label: 'Business card', node: <ClayCard /> },
  ];

  return (
    <div className={styles.mockupGrid}>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className={styles.mockupItem}
          data-forward={forward === item.key || undefined}
          onClick={() => toggle(item.key)}
          aria-label={`Bring the ${item.label.toLowerCase()} mockup forward`}
        >
          <div className={styles.mockupStage}>{item.node}</div>
        </button>
      ))}
    </div>
  );
}

const BRANDS = ['#3A5BD9', '#0F8A6B', '#C2453A'];
const SIZES: { key: string; label: string; scale: number }[] = [
  { key: 'desktop', label: 'Desktop', scale: 1 },
  { key: 'tablet', label: 'Tablet', scale: 0.82 },
  { key: 'mobile', label: 'Mobile', scale: 0.6 },
];

function Specimen() {
  const [brand, setBrand] = useState(0);
  const [size, setSize] = useState(0);
  const sizeConf = SIZES[size];

  return (
    <div className={styles.specimenWrap}>
      <div className={styles.switches} role="group" aria-label="Brand">
        {BRANDS.map((c, i) => (
          <button
            key={c}
            type="button"
            className={brand === i ? `${styles.switchBtn} ${styles.switchBtnActive}` : styles.switchBtn}
            style={brand === i ? undefined : { borderColor: c, color: c }}
            onClick={() => setBrand(i)}
          >
            Brand {i + 1}
          </button>
        ))}
      </div>
      <div className={styles.switches} role="group" aria-label="Screen size">
        {SIZES.map((s, i) => (
          <button
            key={s.key}
            type="button"
            className={size === i ? `${styles.switchBtn} ${styles.switchBtnActive}` : styles.switchBtn}
            onClick={() => setSize(i)}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div
        className={sizeConf.key === 'mobile' ? `${styles.specimenTable} ${styles.specimenMobile}` : styles.specimenTable}
        style={{ '--specimen-brand': BRANDS[brand], maxWidth: 560 * sizeConf.scale } as CSSProperties}
      >
        <div className={styles.specimenHd} />
        {[0, 1, 2].map((row) => (
          <div key={row} className={styles.specimenRow}>
            <span className={`${styles.specimenBar} ${row === 0 ? styles.specimenBarPrimary : ''}`} style={{ width: '22%' }} />
            <span className={styles.specimenBar} style={{ width: '40%' }} />
            <span className={styles.specimenBar} style={{ width: '18%' }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function StructureDiagram({ steps }: { steps: { heading: string; body: string }[] }) {
  const [active, setActive] = useState(0);
  return (
    <div className={styles.layers} role="group" aria-label="Design system layers">
      {steps.map((step, i) => (
        <button
          key={step.heading}
          type="button"
          className={active === i ? `${styles.layer} ${styles.layerActive}` : styles.layer}
          onClick={() => setActive(i)}
        >
          <span className={styles.layerHeading}>{step.heading}</span>
          <span className={styles.layerBody}>{step.body}</span>
        </button>
      ))}
    </div>
  );
}

export default function Signature({ block }: { block: SignatureBlock }) {
  return (
    <div className={`page-container ${styles.section}`}>
      {block.heading && <h2 className={styles.heading}>{block.heading}</h2>}
      {block.body && <p className={styles.body}>{block.body}</p>}

      {block.kind === 'questionReveal' && block.items && (
        <div className={styles.answerList} data-anim="row">
          {block.items.map((item, i) => (
            <p key={i} className={styles.answer}>
              {item}
            </p>
          ))}
        </div>
      )}

      {block.kind === 'threeAudience' && block.items && (
        <div className={styles.answerList} data-anim="row">
          {block.items.map((item, i) => (
            <p key={i} className={styles.answer}>
              {item}
            </p>
          ))}
        </div>
      )}

      {block.kind === 'fiveSecondGlance' && block.image && <FiveSecondGlance image={block.image} line={block.caption} />}

      {block.kind === 'mockupSystem' && <MockupSystem screens={block.screens} />}

      {block.kind === 'voiceSequence' && block.steps && (
        <div className={styles.voiceSequence}>
          {block.steps.map((step) => (
            <div key={step.heading} className={styles.voiceStep}>
              {step.screenImage && (
                <div className={styles.voiceScreen} data-anim="row">
                  <FramedImage image={step.screenImage} alt={step.heading} frame={block.frame} />
                </div>
              )}
              <p className={styles.answer}>
                <strong>{step.heading}</strong> {step.body}
              </p>
            </div>
          ))}
        </div>
      )}

      {block.kind === 'structureDiagram' && block.steps && <StructureDiagram steps={block.steps} />}

      {block.kind === 'specimen' && <Specimen />}

      {block.kind !== 'fiveSecondGlance' && block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
