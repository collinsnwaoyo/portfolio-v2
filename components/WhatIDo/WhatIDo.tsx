'use client';

import { useEffect, useRef } from 'react';
import styles from './WhatIDo.module.css';
import { whenNear, loadMotion, prefersReducedMotion } from '../../motion/engine';
import { FLAGS } from '../../motion/flags';
import { industries } from '../../content/content';
import { ThemeKey } from '../../motion/state';

const INITIAL_WORDS = ['logistics', 'energy', 'betting', 'compliance', 'AI', 'property'];

function formatWord(i: number, word: string) {
  return i === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}

export default function WhatIDo() {
  const sectionRef = useRef<HTMLElement>(null);
  const scrubRef = useRef<HTMLSpanElement>(null);
  const reelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const currentWordsRef = useRef<string[]>([...INITIAL_WORDS]);

  // The plain middle clause reads grey-to-ink, word by word, scrubbed to
  // scroll position through the section — the muted lead-in and the
  // accent close keep their own fixed colours throughout, so only this
  // inner span is split and animated.
  useEffect(() => {
    const el = scrubRef.current;
    const section = el?.closest('section');
    if (!el || !section || prefersReducedMotion()) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;
    whenNear(section).then(({ gsap, ScrollTrigger, SplitText }) => {
      if (cancelled) return;
      // aria: 'none' — the default would put the full original text back
      // on `el` as aria-label, which isn't a valid attribute on a plain
      // span with no role; unnecessary here anyway, since the word spans
      // this creates stay plain, visible, readable text.
      const words = new SplitText(el, { type: 'words', aria: 'none' });
      gsap.set(words.words, { color: 'var(--muted)' });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: section, start: 'top 70%', end: 'bottom 60%', scrub: 0.5 },
      });
      tl.to(words.words, { color: 'var(--ink)', stagger: 0.5, ease: 'none' });
      cleanup = () => {
        tl.scrollTrigger?.kill();
        tl.kill();
        words.revert();
      };
      ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  // The industry word reel (hover/click/auto-roll between words) is
  // parked behind motion/flags's FLAGS.industryReel for now (Part 3, Step
  // 5) — off means the words just render as plain static text, no
  // listeners attached, no GSAP for this effect at all.
  useEffect(() => {
    if (!FLAGS.industryReel) return;
    const section = sectionRef.current;
    if (!section) return;
    const reduce = prefersReducedMotion();
    const reels = reelRefs.current;
    let gsapMod: Awaited<ReturnType<typeof loadMotion>> | null = null;
    let autoRollPaused = false;
    let autoRollTimer: number | null = null;
    let cancelled = false;

    function pickDifferent(current: string) {
      const pool = industries.filter((w) => w !== current);
      return pool[Math.floor(Math.random() * pool.length)] ?? current;
    }

    function roll(i: number) {
      const wrap = reels[i];
      const inner = wrap?.querySelector<HTMLElement>(`.${styles.reelInner}`);
      if (!wrap || !inner) return;
      const nextWord = pickDifferent(currentWordsRef.current[i]);
      const label = formatWord(i, nextWord);

      if (reduce || !gsapMod) {
        inner.textContent = label;
        currentWordsRef.current[i] = nextWord;
        return;
      }

      const { gsap } = gsapMod;
      wrap.style.width = `${wrap.getBoundingClientRect().width}px`;
      const tl = gsap.timeline({
        onComplete: () => {
          currentWordsRef.current[i] = nextWord;
          wrap.style.width = '';
        },
      });
      tl.to(inner, { yPercent: -100, duration: 0.25, ease: 'power3.in' });
      tl.add(() => {
        inner.textContent = label;
        wrap.style.width = `${inner.getBoundingClientRect().width}px`;
        gsap.set(inner, { yPercent: 100 });
      });
      tl.to(inner, { yPercent: 0, duration: 0.25, ease: 'power3.out' });
    }

    function handleInteract(i: number) {
      autoRollPaused = true;
      roll(i);
    }

    const teardowns: Array<() => void> = [];
    reels.forEach((wrap, i) => {
      if (!wrap) return;
      const onEnter = () => handleInteract(i);
      wrap.addEventListener('mouseenter', onEnter);
      wrap.addEventListener('click', onEnter);
      teardowns.push(() => {
        wrap.removeEventListener('mouseenter', onEnter);
        wrap.removeEventListener('click', onEnter);
      });
    });

    function startAutoRoll() {
      if (reduce || autoRollTimer !== null) return;
      autoRollTimer = window.setInterval(() => {
        if (autoRollPaused) return;
        roll(Math.floor(Math.random() * currentWordsRef.current.length));
      }, 4000);
    }
    function stopAutoRoll() {
      if (autoRollTimer !== null) {
        window.clearInterval(autoRollTimer);
        autoRollTimer = null;
      }
    }

    let io: IntersectionObserver | undefined;
    if (!reduce) {
      whenNear(section).then((mod) => {
        if (!cancelled) gsapMod = mod;
      });
      io = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) startAutoRoll();
          else stopAutoRoll();
        },
        { threshold: 0.3 }
      );
      io.observe(section);
    }

    return () => {
      cancelled = true;
      stopAutoRoll();
      io?.disconnect();
      teardowns.forEach((fn) => fn());
    };
  }, []);

  return (
    <section ref={sectionRef} className={styles.section} aria-labelledby="what-i-do-heading" data-theme={ThemeKey.Light}>
      <div className="page-container">
      <h2 className={styles.statement} id="what-i-do-heading">
        <span className={styles.muted}>
          <span aria-hidden="true">
            {INITIAL_WORDS.map((word, i) => {
              const isLast = i === INITIAL_WORDS.length - 1;
              return (
                <span key={i} className={isLast ? styles.word : undefined}>
                  <span
                    className={styles.reel}
                    ref={(el) => {
                      reelRefs.current[i] = el;
                    }}
                  >
                    <span className={styles.reelInner}>{formatWord(i, word)}</span>
                  </span>
                  {isLast ? '.' : ', '}
                </span>
              );
            })}
          </span>
          <span className={styles.srOnly}>Industries: {industries.join(', ')}.</span>
        </span>{' '}
        <span ref={scrubRef}>
          Twenty-plus products, one method: the rules a product runs on, then the screens,
        </span>{' '}
        <span className={styles.accent}>then the code.</span>
      </h2>
      <div className={styles.columns}>
        <div className={styles.column} data-anim="card">
          <p className={styles.columnLabel}>DESIGN</p>
          <p className={styles.columnBody}>
            Product strategy
            <br />
            UX and interface design
            <br />
            Design systems
            <br />
            Brand and illustration
          </p>
        </div>
        <div className={styles.column} data-anim="card">
          <p className={styles.columnLabel}>BUILD</p>
          <p className={styles.columnBody}>
            Claude Code as my engineer
            <br />
            Next.js, Supabase, Vercel
            <br />
            Specs, data models, tests
            <br />
            Shipped to real users
          </p>
        </div>
        <div className={`${styles.column} ${styles.proof}`} data-anim="card">
          <p className={`${styles.columnLabel} ${styles.proofLabel}`}>PROOF</p>
          <p className={styles.columnBody}>
            Y Combinator final-round shortlist
            <br />
            300+ sign-ups in a startup&rsquo;s first month
            <br />
            100,000 Bible Match units produced
            <br />
            20+ client products since 2021
          </p>
        </div>
      </div>
      </div>
    </section>
  );
}
