'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './MyWork.module.css';
import { getFeaturedProjects } from '../../content/content';
import { asset } from '../../lib/paths';
import Player, { type PlayerHandle } from '../Player/Player';
import { loadMotion, whenNear, prefersReducedMotion } from '../../lib/motion';

function DiscCase({
  discImage,
  alt,
  size,
  floatDelay,
  discImgRef,
}: {
  discImage: string;
  alt: string;
  size: number;
  floatDelay?: string;
  discImgRef?: (el: HTMLImageElement | null) => void;
}) {
  return (
    <div
      className={styles.discCase}
      style={{ width: size, height: size, animationDelay: floatDelay }}
    >
      <img
        src={asset('/images/objects/case.webp')}
        alt=""
        width={480}
        height={480}
        loading="lazy"
        decoding="async"
        className={styles.caseImg}
      />
      <img
        ref={discImgRef}
        src={asset(discImage)}
        alt={alt}
        width={480}
        height={480}
        loading="lazy"
        decoding="async"
        className={styles.discImg}
      />
    </div>
  );
}

export default function MyWork() {
  const featured = getFeaturedProjects();
  const nestwell = featured[0];
  const rest = featured.slice(1);
  const router = useRouter();
  const playerRef = useRef<PlayerHandle>(null);
  const [startWithSound, setStartWithSound] = useState(false);
  const [nestwellPlaying, setNestwellPlaying] = useState(false);

  const discRowRef = useRef<HTMLUListElement>(null);
  const nestwellDiscImgRef = useRef<HTMLImageElement | null>(null);
  const spinTweenRef = useRef<ReturnType<Awaited<ReturnType<typeof loadMotion>>['gsap']['timeline']> | null>(
    null
  );

  // Avoids useSearchParams(), which would force this whole section out of
  // the static export's prerendered HTML and into a client-only Suspense
  // fallback. Synced on mount and on the browser back/forward gesture; our
  // own open/close handlers below update it directly for instant feedback.
  useEffect(() => {
    function syncFromUrl() {
      setStartWithSound(new URLSearchParams(window.location.search).get('play') === 'nestwell');
    }
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  // Entrance: the five discs rise with a slight tilt, outcomes follow,
  // then (only once settled) the idle float kicks in — CSS keeps the
  // float animation paused by default specifically so this can gate it.
  useEffect(() => {
    const row = discRowRef.current;
    if (!row) return;
    if (prefersReducedMotion()) {
      row.dataset.floatOn = '1';
      return;
    }

    const discs = Array.from(row.querySelectorAll<HTMLElement>(`.${styles.discStage}`));
    const outcomes = Array.from(row.querySelectorAll<HTMLElement>(`.${styles.discOutcome}`));
    if (discs.length === 0) return;

    let cancelled = false;
    whenNear(row).then(({ gsap, ScrollTrigger }) => {
      if (cancelled) return;
      gsap.set(discs, { y: 60, rotate: 6, opacity: 0, transformOrigin: '50% 100%' });
      gsap.set(outcomes, { opacity: 0 });

      ScrollTrigger.create({
        trigger: row,
        start: 'top 75%',
        once: true,
        onEnter: () => {
          const tl = gsap.timeline({
            onComplete: () => {
              row.dataset.floatOn = '1';
            },
          });
          tl.to(discs, { y: 0, rotate: 0, opacity: 1, duration: 0.9, stagger: 0.1, ease: 'power3.out' });
          tl.to(outcomes, { opacity: 1, duration: 0.4, stagger: 0.1 }, '-=0.5');
        },
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // The active (Nestwell) disc slides a little out of its case and spins
  // while its clip plays, easing to a clean stop on pause or end.
  useEffect(() => {
    const img = nestwellDiscImgRef.current;
    if (!img || prefersReducedMotion()) return;
    // Nothing to do yet on mount (not playing, no tween to stop) — don't
    // fetch GSAP until there's an actual reason to, i.e. the clip has
    // actually started at least once.
    if (!nestwellPlaying && !spinTweenRef.current) return;

    let cancelled = false;
    loadMotion().then(({ gsap }) => {
      if (cancelled) return;
      spinTweenRef.current?.kill();
      if (nestwellPlaying) {
        const tl = gsap.timeline();
        tl.to(img, { x: '+=18%', duration: 0.4, ease: 'power2.out' }, 0);
        tl.to(img, { rotation: '+=360', duration: 2, ease: 'none', repeat: -1 }, 0);
        spinTweenRef.current = tl;
      } else {
        spinTweenRef.current = gsap.timeline().to(img, {
          rotation: (_i, target) => Math.ceil(Number(gsap.getProperty(target, 'rotation')) / 360) * 360,
          x: 0,
          duration: 0.6,
          ease: 'power2.out',
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [nestwellPlaying]);

  function pickDesktopDisc(slug: string) {
    if (slug === nestwell.slug) {
      playerRef.current?.unmuteAndPlay();
      return;
    }
    router.push(`/work/${slug}/`);
  }

  function pickMobileDisc(slug: string) {
    if (slug === nestwell.slug) {
      router.push(`/?play=${slug}`, { scroll: false });
      setStartWithSound(true);
      return;
    }
    router.push(`/work/${slug}/`);
  }

  function closeMobilePlayer() {
    router.replace('/', { scroll: false });
    setStartWithSound(false);
  }

  return (
    <section id="work" className={styles.work} aria-label="My work" data-theme="panel">
      <div className="page-container">
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow} data-anim="label">01 / THE WORK</p>
          <h2 className={styles.title} data-anim="title">My work.</h2>
        </div>
        <p className={styles.desc} data-anim="body">
          My top five. Tap a case for a 30-second walkthrough, in my own voice.
        </p>
      </div>

      <div className={styles.bodyDesktop}>
        <Player ref={playerRef} placement="tv" startWithSound={startWithSound} onPlayingChange={setNestwellPlaying} />

        <ul className={styles.discRow} ref={discRowRef}>
          <li className={styles.discItem}>
            <button
              type="button"
              onClick={() => pickDesktopDisc(nestwell.slug)}
              className={styles.discLink}
            >
              <span className={styles.srOnly}>Play {nestwell.title} clip</span>
              <span className={styles.discStage} aria-hidden="true">
                <DiscCase
                  discImage={nestwell.discImage!}
                  alt=""
                  size={170}
                  discImgRef={(el) => {
                    nestwellDiscImgRef.current = el;
                  }}
                />
              </span>
              <span className={styles.nowPlaying}>● NOW PLAYING</span>
              <span className={styles.discOutcome}>{nestwell.outcome}</span>
            </button>
          </li>
          {rest.map((project, i) => (
            <li className={styles.discItem} key={project.slug}>
              <button
                type="button"
                onClick={() => pickDesktopDisc(project.slug)}
                className={styles.discLink}
              >
                <span className={styles.srOnly}>Open {project.title} case study</span>
                <span className={styles.discStage} aria-hidden="true">
                  <DiscCase
                    discImage={project.discImage!}
                    alt=""
                    size={170}
                    floatDelay={`-${1.6 + i}s`}
                  />
                </span>
                <span className={styles.discLabel}>
                  {String(i + 2).padStart(2, '0')}{' '}
                  {(project.shortTitle ?? project.title).toUpperCase()}
                </span>
                <span className={styles.discOutcome}>{project.outcome}</span>
              </button>
            </li>
          ))}
        </ul>

        <p className={styles.scrollMore}>
          Scroll for more work <span aria-hidden="true">↓</span>
        </p>
      </div>
      </div>

      <div className={styles.bodyMobile}>
        <ul className={styles.cardRail}>
          {featured.map((project, i) => (
            <li className={styles.card} key={project.slug} data-anim="card">
              <button
                type="button"
                onClick={() => pickMobileDisc(project.slug)}
                className={styles.cardButton}
              >
                <span className={styles.srOnly}>
                  {project.slug === nestwell.slug
                    ? `Play ${nestwell.title} clip`
                    : `Open ${project.title} case study`}
                </span>
                <span className={styles.cardArt} aria-hidden="true">
                  <DiscCase discImage={project.discImage!} alt="" size={230} />
                </span>
                <span className={styles.cardMeta}>
                  <span className={styles.cardIndex}>
                    {String(i + 1).padStart(2, '0')} / {String(featured.length).padStart(2, '0')}
                  </span>
                  <span className={styles.cardTitle}>{project.shortTitle ?? project.title}</span>
                  <span className={styles.cardOutcome}>{project.outcome}</span>
                </span>
                <span className={styles.playPill} aria-hidden="true">
                  ▶ 0:30
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.swipeHint}>
          <span>Swipe for the other four</span>
          <span className={styles.swipeCount}>1 / {featured.length}</span>
        </div>
        <p className={styles.scrollMoreMobile}>
          Scroll for more work <span aria-hidden="true">↓</span>
        </p>
      </div>

      <Player placement="mobile" open={startWithSound} onClose={closeMobilePlayer} />
    </section>
  );
}
