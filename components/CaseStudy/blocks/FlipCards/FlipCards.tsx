'use client';

import { useState, type CSSProperties } from 'react';
import styles from './FlipCards.module.css';
import type { FlipCardsBlock } from '../../../../content/caseStudies';
import { asset } from '../../../../lib/paths';

// A hand of cards, fanned out. Each one turns over to show its verse. The
// verse is live text laid over the card back's artwork (so it can be read
// aloud, selected and translated); the reference is the front's alt text.
// The tilt and drop of each card are the prototype's, by position.
const TILTS = [-9, -4, 3, -2, 6, -6, 2, 8];
const DROPS = [10, 0, 6, -4, 4, 12, -2, 8];

export default function FlipCards({ block }: { block: FlipCardsBlock }) {
  const [up, setUp] = useState<Set<string>>(() => new Set());

  function toggle(id: string) {
    setUp((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className={`page-container cg ${styles.section}`} data-cg-full={block.full || undefined}>
      {block.heading && (
        <h2 className={styles.heading} data-cg="rail">
          {block.heading}
        </h2>
      )}
      {block.body && (
        <p className={styles.body} data-cg="text">
          {block.body}
        </p>
      )}

      <div className={styles.stage} data-anim="row">
        <div className={styles.frame}>
          <div className={styles.spread}>
            {block.cards.map((card, i) => {
              const flipped = up.has(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  className={flipped ? `${styles.card} ${styles.up}` : styles.card}
                  style={
                    {
                      '--r': `${TILTS[i % TILTS.length]}deg`,
                      '--y': `${DROPS[i % DROPS.length]}px`,
                      '--z': i,
                    } as CSSProperties
                  }
                  aria-pressed={flipped}
                  aria-label={
                    flipped
                      ? `${card.reference}: “${card.verse}” Tap to turn it back`
                      : `${card.reference} card, tap to turn over`
                  }
                  onClick={() => toggle(card.id)}
                >
                  <span className={styles.inner}>
                    <span className={styles.face}>
                      <img
                        src={asset(`${block.imageDir}/${card.id}-front.webp`)}
                        alt=""
                        width={480}
                        height={660}
                        loading="lazy"
                        decoding="async"
                      />
                    </span>
                    <span className={`${styles.face} ${styles.back}`} style={{ '--c': card.color } as CSSProperties}>
                      <img
                        src={asset(`${block.imageDir}/${card.id}-back.webp`)}
                        alt=""
                        width={480}
                        height={660}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className={styles.verse}>{`\u201c${card.verse}\u201d`}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className={styles.controls}>
            <button type="button" className={styles.reset} onClick={() => setUp(new Set())} disabled={up.size === 0}>
              Turn them all back
            </button>
            {block.note && <p className={styles.note}>{block.note}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
