'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './Player.module.css';
import NestwellClip, { type ClipHandle } from '../Clip/NestwellClip';
import { nestwellCaseStudy, nextCaseSlug } from '../../content/caseStudies';
import { getFeaturedProjects } from '../../content/content';
import { asset } from '../../lib/paths';

export type PlayerPlacement = 'tv' | 'dialog' | 'mobile';

export interface PlayerHandle {
  unmuteAndPlay: () => void;
}

interface PlayerProps {
  placement: PlayerPlacement;
  open?: boolean;
  onClose?: () => void;
  startWithSound?: boolean;
  onPlayingChange?: (playing: boolean) => void;
}

function useIsNarrowViewport() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    setNarrow(mq.matches);
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return narrow;
}

const Player = forwardRef<PlayerHandle, PlayerProps>(function Player(
  { placement, open = true, onClose, startWithSound = false, onPlayingChange },
  ref
) {
  const router = useRouter();
  const clipRef = useRef<ClipHandle>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const captionsRef = useRef<HTMLDivElement>(null);
  const discStripRef = useRef<HTMLButtonElement | null>(null);
  const [muted, setMuted] = useState(!startWithSound);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [poweringOn, setPoweringOn] = useState(false);
  const [unmuteLoading, setUnmuteLoading] = useState(false);
  const unmuteLoadingRef = useRef(false);
  unmuteLoadingRef.current = unmuteLoading;
  const isNarrow = useIsNarrowViewport();

  useEffect(() => {
    onPlayingChange?.(playing);
  }, [playing, onPlayingChange]);

  const variant: 'landscape' | 'portrait' =
    placement === 'mobile' ? 'portrait' : placement === 'tv' ? 'landscape' : isNarrow ? 'portrait' : 'landscape';

  // The mobile placement is the phone-only full-screen player: on a desktop
  // viewport the TV placement handles ?play=nestwell instead.
  const effectiveOpen = placement === 'mobile' ? open && isNarrow : open;

  useImperativeHandle(
    ref,
    () => ({
      unmuteAndPlay() {
        if (ended) {
          clipRef.current?.restart();
          setEnded(false);
        }
        setMuted(false);
        setPlaying(true);
      },
    }),
    [ended]
  );

  // TV: starts fetching the voice track (preload="auto") once My work is
  // within one viewport of scrolling into view — well before the power-on
  // autoplay below needs it — so that by the time anyone can unmute it,
  // it's already buffered rather than just starting to load. Never on
  // first load: this only fires once the section is actually close.
  useEffect(() => {
    if (placement !== 'tv') return;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      () => {
        io.disconnect();
        clipRef.current?.preloadAudio();
      },
      { rootMargin: '0px 0px 100% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [placement]);

  // If an unmute was requested before the audio could play, this fires the
  // moment it becomes ready and finishes the job — continuing from
  // whatever the clip's current time already is, never restarting it.
  function handleAudioCanPlay() {
    if (unmuteLoadingRef.current) {
      setUnmuteLoading(false);
      setMuted(false);
    }
  }

  // TV: powers on (a brief white-line-then-static flourish), then autoplays
  // muted, once 40% of it has scrolled into view (skip for reduced motion,
  // which jumps straight to playing — the power-on is pure flourish, not
  // content).
  useEffect(() => {
    if (placement !== 'tv') return;
    if (typeof window === 'undefined') return;
    if (startWithSound) {
      setPlaying(true);
      return;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          io.disconnect();
          setPoweringOn(true);
          window.setTimeout(() => {
            setPoweringOn(false);
            setPlaying(true);
          }, 450);
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [placement, startWithSound]);

  // Dialog / mobile: start playing with sound the moment it opens (an explicit user gesture).
  useEffect(() => {
    if (placement === 'tv') return;
    if (effectiveOpen) {
      clipRef.current?.restart();
      setEnded(false);
      setMuted(false);
      setPlaying(true);
    } else {
      setPlaying(false);
    }
  }, [effectiveOpen, placement]);

  // Focus trap + Escape for dialog / mobile.
  useEffect(() => {
    if (placement === 'tv' || !effectiveOpen) return;
    const root = rootRef.current;
    if (!root) return;
    const focusable = root.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
    focusable[0]?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose?.();
        return;
      }
      if (event.key !== 'Tab' || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [placement, effectiveOpen, onClose]);

  // Reads the disc's live mid-spin angle (whatever CSS's infinite
  // keyframe animation has it at right now) before the "spinning" class
  // comes off, and eases it forward — never backward, which would read
  // as the spin reversing — to the next full turn, where it holds.
  function settleDiscSpin() {
    const el = discStripRef.current;
    if (!el || typeof window === 'undefined') return;
    const transform = window.getComputedStyle(el).transform;
    let angle = 0;
    const match = transform.match(/^matrix\(([^)]+)\)$/);
    if (match) {
      const [a, b] = match[1].split(',').map(Number);
      angle = (Math.atan2(b, a) * 180) / Math.PI;
      if (angle < 0) angle += 360;
    }
    el.getAnimations().forEach((a) => a.cancel());
    el.style.transform = `rotate(${angle}deg)`;
    el.animate([{ transform: `rotate(${angle}deg)` }, { transform: 'rotate(360deg)' }], {
      duration: 800,
      easing: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
      fill: 'forwards',
    });
  }

  function handleEnded() {
    settleDiscSpin();
    setEnded(true);
    setPlaying(false);
  }

  function handleToggleMute() {
    if (muted) {
      // Unmuting: the clip is already playing (muted) in sync, so this is
      // ever only flipping `.muted` on that live element — instant, no
      // restart — unless the audio itself isn't ready yet, in which case
      // the button shows its loading state and the unmute completes the
      // moment it can play (handleAudioCanPlay above).
      setPlaying(true);
      if (clipRef.current?.isAudioReady()) {
        setMuted(false);
      } else {
        setUnmuteLoading(true);
      }
    } else {
      setMuted(true);
      setUnmuteLoading(false);
    }
  }

  function openCaseStudy() {
    if (placement === 'dialog') {
      onClose?.();
      return;
    }
    router.push('/work/nestwell/');
  }

  function replay() {
    clipRef.current?.restart();
    setEnded(false);
    setPlaying(true);
  }

  function goNext() {
    const next = nextCaseSlug('nestwell');
    router.push(`/work/${next}/`);
  }

  function pickDisc(slug: string) {
    if (slug === 'nestwell') {
      replay();
      return;
    }
    router.push(`/work/${slug}/`);
  }

  const endStats = nestwellCaseStudy.outcome.stats;

  const captionBand = (
    <div className={styles.captionBand}>
      <div ref={captionsRef} className={styles.captionText} aria-live="off" />
    </div>
  );

  const clipChrome = (
    <>
      <div className={styles.clipBox}>
        <NestwellClip
          ref={clipRef}
          variant={variant}
          playing={playing}
          muted={muted}
          captionsRef={captionsRef}
          onEnded={handleEnded}
          onAudioCanPlay={handleAudioCanPlay}
        />
      </div>
      <button
        type="button"
        className={styles.muteBtn}
        onClick={handleToggleMute}
        aria-label={unmuteLoading ? 'Turning sound on' : muted ? 'Turn sound on' : 'Mute'}
        aria-pressed={!muted}
      >
        {unmuteLoading ? (
          <span className={styles.spinner} aria-hidden="true" />
        ) : muted ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M3 9v6h4l5 5V4L7 9H3Z" />
            <path d="M16 9l5 6M21 9l-5 6" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M3 9v6h4l5 5V4L7 9H3Z" />
            <path d="M16 7a5 5 0 0 1 0 10M19 4a9 9 0 0 1 0 16" />
          </svg>
        )}
      </button>
      <div className={`${styles.endCard} ${ended ? styles.show : ''}`} inert={!ended}>
        <div className={styles.endStats}>
          {endStats.map((stat) => (
            <div key={stat.label} className={`${styles.endStat} ${stat.accent ? styles.accent : ''}`}>
              <p className={`${styles.endValue} ${stat.accent ? styles.accent : ''}`}>{stat.value}</p>
              <p className={styles.endLabel}>{stat.label}</p>
            </div>
          ))}
        </div>
        <div className={styles.endActions}>
          <button type="button" className={`${styles.endBtn} ${styles.endBtnPrimary}`} onClick={openCaseStudy}>
            Open the case study
          </button>
          <button type="button" className={styles.endBtn} onClick={replay}>
            Replay
          </button>
          <button type="button" className={styles.endBtn} onClick={goNext}>
            Next project
          </button>
        </div>
      </div>
    </>
  );

  if (placement === 'tv') {
    return (
      <div ref={rootRef} className={styles.tvWrap}>
        <div className={styles.tvBezelArea}>
          <div className={styles.tvScreenBox}>
            {clipChrome}
            {poweringOn && (
              <div className={styles.tvPowerOn} aria-hidden="true">
                <span className={styles.tvPowerLine} />
                <span className={styles.tvStatic} />
              </div>
            )}
          </div>
          {captionBand}
        </div>
        <img
          src={asset('/images/objects/tv.webp')}
          alt=""
          width={680}
          height={486}
          loading="lazy"
          decoding="async"
          className={styles.tvFrame}
        />
      </div>
    );
  }

  if (!effectiveOpen) return null;

  if (placement === 'dialog') {
    return (
      <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Nestwell clip">
        <div ref={rootRef} className={`${styles.dialogBox} ${isNarrow ? styles.dialogBoxPortrait : ''}`}>
          <div className={styles.dialogClip}>{clipChrome}</div>
          {captionBand}
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            &#10005;
          </button>
        </div>
      </div>
    );
  }

  // mobile: full-screen, with a disc strip to switch project
  const featured = getFeaturedProjects();
  const nestwellProject = featured.find((p) => p.slug === 'nestwell');
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Nestwell clip">
      <div ref={rootRef} className={styles.mobileBox}>
        <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
          &#10005;
        </button>
        <div className={styles.mobileScreenWrap}>
          <div className={styles.mobileScreen}>{clipChrome}</div>
          {captionBand}
        </div>
        {nestwellProject && (
          <div className={styles.mobileMeta}>
            <p className={styles.mobileMetaTitle}>{nestwellProject.title}</p>
            <p className={styles.mobileMetaOutcome}>{nestwellProject.outcome}</p>
          </div>
        )}
        <ul className={styles.discStrip}>
          {featured.map((project) => (
            <li key={project.slug}>
              <button
                ref={project.slug === 'nestwell' ? discStripRef : undefined}
                type="button"
                className={`${styles.discStripItem} ${project.slug === 'nestwell' ? styles.active : ''} ${
                  project.slug === 'nestwell' && playing ? styles.spinning : ''
                }`}
                style={project.discImage ? { backgroundImage: `url(${asset(project.discImage)})` } : undefined}
                onClick={() => pickDisc(project.slug)}
                aria-label={project.shortTitle ?? project.title}
                aria-current={project.slug === 'nestwell' ? 'true' : undefined}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
});

export default Player;
