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
import Specimen from './Specimen';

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

  // The phone frame only ever shows a flat mobile screen, never a
  // screenshot of someone else's mockup or a brand-guidelines page — if
  // the case has no such screen, it's left out rather than shown empty.
  const items: { key: string; label: string; node: ReactNode }[] = [
    {
      key: 'monitor',
      label: 'Laptop',
      node: <ClayMonitor>{screens?.[0] && <MockupScreen image={screens[0]} />}</ClayMonitor>,
    },
    ...(screens?.[1]
      ? [
          {
            key: 'phone',
            label: 'Phone',
            node: (
              <div className={styles.mockupPhoneAnchor}>
                <ClayPhone>
                  <MockupScreen image={screens[1]} />
                </ClayPhone>
              </div>
            ),
          },
        ]
      : []),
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

// Below 768px (Signature.module.css), the same steps/frames become a
// centred swipe carousel instead of a grid — scroll-snap does the
// snapping itself; this only ever reads which slide is centred (via
// IntersectionObserver, never scrollIntoView/scrollTo) to drive the
// dots/counter/caption below. Desktop renders the identical markup, so
// the grid layout and its per-step captions are untouched above 768px.
function VoiceSequence({
  steps,
  frame,
}: {
  steps: { heading: string; body: string; screenImage?: ImageRef }[];
  frame?: SignatureBlock['frame'];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof IntersectionObserver === 'undefined') return;
    const slides = Array.from(track.querySelectorAll<HTMLElement>('[data-slide-index]'));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = Number(entry.target.getAttribute('data-slide-index'));
          if (!Number.isNaN(idx)) setActive(idx);
        });
      },
      { root: track, threshold: 0.6 }
    );
    slides.forEach((slide) => io.observe(slide));
    return () => io.disconnect();
  }, []);

  const activeStep = steps[active] ?? steps[0];

  return (
    <>
      <div
        className={styles.voiceSequence}
        ref={trackRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="One order, by voice: swipe through the steps"
      >
        {steps.map((step, i) => (
          <div
            key={step.heading}
            className={styles.voiceStep}
            data-slide-index={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`Step ${i + 1} of ${steps.length}`}
            tabIndex={0}
          >
            {step.screenImage && (
              <div className={styles.voiceScreen} data-anim="row">
                <FramedImage image={step.screenImage} alt={step.heading} frame={frame} />
              </div>
            )}
            <p className={styles.answer}>
              <strong>{step.heading}</strong> {step.body}
            </p>
          </div>
        ))}
      </div>

      <div className={styles.voiceCarouselFooter}>
        <div className={styles.voiceDots} aria-hidden="true">
          {steps.map((_, i) => (
            <span key={i} className={i === active ? `${styles.voiceDot} ${styles.voiceDotActive}` : styles.voiceDot} />
          ))}
        </div>
        <span className={styles.voiceCounter}>
          {active + 1} of {steps.length}
        </span>
        <p className={styles.answer} aria-live="polite">
          <strong>{activeStep.heading}</strong> {activeStep.body}
        </p>
      </div>
    </>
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
    <div className={`page-container cg ${styles.section}`}
      data-cg-full={block.full || undefined}>
      {block.heading && <h2 className={styles.heading} data-cg="rail">{block.heading}</h2>}
      {block.body && <p className={styles.body} data-cg="text">{block.body}</p>}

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

      {block.kind === 'voiceSequence' && block.steps && <VoiceSequence steps={block.steps} frame={block.frame} />}

      {block.kind === 'structureDiagram' && block.steps && <StructureDiagram steps={block.steps} />}

      {block.kind === 'specimen' && <Specimen />}

      {block.kind !== 'fiveSecondGlance' && block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
