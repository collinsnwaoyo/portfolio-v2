'use client';

import { useEffect, useRef } from 'react';
import styles from './Hero.module.css';
import { site } from '../../content/content';
import { asset } from '../../lib/paths';
import { prefersReducedMotion, waitForHeroPhotoLanding } from '../../motion/engine';
import { wireDitherPortrait, wireBandAlignment } from '../../motion/dither';
import { wireScrollCue } from '../../motion/scrollCue';
import { ThemeKey, HeroReveal } from '../../motion/state';
import ArrowGlyph from '../Icons/ArrowGlyph';

const SKILLS = [
  'Product strategy',
  'Design systems',
  'User research',
  'Claude Code',
  'Interaction design',
  'Illustration',
  'Prototyping',
  'Product operations',
  'UI design',
];

function Track() {
  // Doubled so a translateX(-50%) loop is seamless.
  const items = [...SKILLS, ...SKILLS];
  return (
    <div className={styles.track}>
      {items.map((skill, i) => (
        <span key={i}>
          {skill}
          <b aria-hidden="true">&#8226;</b>
        </span>
      ))}
    </div>
  );
}

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);

  // The loader's own FLIP target (motion/engine.ts's hard swap flips
  // this element's opacity the instant the window lands) and the
  // portrait's dither settle (motion/dither.ts) — wired here, not in
  // Loader.tsx, since the dither has to keep working long after the
  // loader itself has unmounted (hover, touch, keyboard focus). The
  // skills band's own vertical centring (Step 9) is measured off this
  // same portrait rect, not a fixed % of the hero, so it's wired
  // alongside it.
  useEffect(() => {
    const hero = heroRef.current;
    const photo = photoRef.current;
    const img = imgRef.current;
    const canvas = canvasRef.current;
    const band = bandRef.current;
    if (!hero || !photo || !img || !canvas || !band) return;

    const cleanupBand = wireBandAlignment(hero, photo, band);
    const cleanupDither = wireDitherPortrait({
      wrapper: photo,
      img,
      canvas,
      reducedMotion: prefersReducedMotion(),
      waitForLanding: waitForHeroPhotoLanding,
    });

    const cue = cueRef.current;
    const nextSection = document.getElementById('work');
    const cleanupCue =
      cue && nextSection ? wireScrollCue(cue, nextSection, prefersReducedMotion()) : undefined;

    return () => {
      cleanupBand();
      cleanupDither();
      cleanupCue?.();
    };
  }, []);

  return (
    <section ref={heroRef} className={styles.hero} data-theme={ThemeKey.Light}>
      <div ref={bandRef} className={styles.marquee} aria-hidden="true">
        <Track />
      </div>

      {/*
        The loader's own FLIP target: Loader.tsx's handover animates its
        window into this element's live rect, then hard-swaps opacity
        the instant it lands — #hero-photo is that stable target. Once
        landed, motion/dither.ts owns everything drawn here: the photo
        turns into a 1-bit dither over the canvas overlay, with its own
        hover/touch/keyboard treatment (Step 9).
      */}
      <div
        ref={photoRef}
        className={styles.photo}
        id="hero-photo"
        role="img"
        aria-label={site.name}
        tabIndex={0}
      >
        <picture>
          <source
            srcSet={`${asset('/images/hero-face-square-400.avif')} 1x, ${asset('/images/hero-face-square-800.avif')} 2x`}
            type="image/avif"
          />
          <source
            srcSet={`${asset('/images/hero-face-square-400.webp')} 1x, ${asset('/images/hero-face-square-800.webp')} 2x`}
            type="image/webp"
          />
          <img
            ref={imgRef}
            src={asset('/images/hero-face-square-400.webp')}
            alt=""
            width={400}
            height={400}
            fetchPriority="high"
          />
        </picture>
        <canvas ref={canvasRef} className={styles.portraitCanvas} aria-hidden="true" />
      </div>

      <div className={styles.topBand}>
        <div className={`page-container ${styles.top}`}>
          <div className={styles.topLeft}>
            <p className={styles.topLeftLine1}>{site.location}</p>
            <p className={styles.topLeftLine2}>{site.availability}</p>
          </div>
          <div className={styles.topCenter} data-testid="font-display">
            {site.name}
          </div>
          <div className={styles.topRight}>
            <span className={styles.availability}>
              <span className={styles.dot} aria-hidden="true" />
              Open to senior and founding roles
            </span>
            <a href="#contact" className={styles.cta}>
              Get in touch
            </a>
          </div>
        </div>
      </div>

      <div className={styles.below}>
        <h1 className={styles.kicker}>
          <span className={styles.lineClip}>
            <span className={styles.lineInner} data-testid="font-mono" data-reveal={HeroReveal.Kicker}>
              A senior product designer who also ships
            </span>
          </span>
        </h1>
        <p className={styles.sub} data-testid="font-body" data-reveal={HeroReveal.Sub}>
          Nine years turning messy, rule-heavy products into simple ones. Fintech, proptech,
          compliance and AI tools. Now I build them too.
        </p>
        <div ref={cueRef} className={styles.scrollWrap} data-reveal={HeroReveal.Cue}>
          <span className={styles.scroll}>
            View my work
            <span className={styles.scrollArrow} aria-hidden="true">
              <ArrowGlyph direction="down" />
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
