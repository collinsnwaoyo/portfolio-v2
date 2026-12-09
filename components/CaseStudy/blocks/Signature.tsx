'use client';

import { useState, type CSSProperties } from 'react';
import styles from './Signature.module.css';
import type { SignatureBlock } from '../../../content/caseStudies';
import FramedImage from './FramedImage';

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

      {block.kind === 'printScale' && (
        <div className={styles.scaleRow} aria-hidden="true" data-anim="row">
          <div className={styles.scaleCard} style={{ width: 60, height: 84 }}>
            <span className={styles.scaleLabel}>Small</span>
          </div>
          <div className={styles.scaleCard} style={{ width: 100, height: 140 }}>
            <span className={styles.scaleLabel}>Medium</span>
          </div>
          <div className={styles.scaleCard} style={{ width: 150, height: 210 }}>
            <span className={styles.scaleLabel}>Final</span>
          </div>
        </div>
      )}

      {block.kind === 'fiveSecondGlance' && (
        <div className={styles.glance} aria-hidden="true" data-reveal="image">
          <div className={styles.glanceScreen}>
            <span className={styles.glanceTimer}>&lt; 5s</span>
          </div>
        </div>
      )}

      {block.kind === 'mockupSystem' && (
        <div className={styles.mockupGrid} aria-hidden="true" data-reveal="image">
          {['Laptop', 'Tablet', 'Phone', 'Multi-device'].map((label) => (
            <div key={label} className={styles.mockupItem} />
          ))}
        </div>
      )}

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

      {block.caption && <p className={styles.caption}>{block.caption}</p>}
    </div>
  );
}
