'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import styles from './Everything.module.css';
import { getGridProjects, getProjectCounts, type ProjectKind } from '../../content/content';
import { nestwellCaseStudy, stubCaseStudies } from '../../content/caseStudies';
import DeviceCover, { LockTag } from './DeviceCover';
import { whenNear, prefersReducedMotion } from '../../lib/motion';

type Filter = 'all' | ProjectKind;

// Only projects with a built case study page get a real link; the rest
// stay as inert placeholder tiles until their own page exists.
const HAS_CASE_STUDY = new Set([nestwellCaseStudy.slug, ...stubCaseStudies.map((s) => s.slug)]);

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'project', label: 'Projects' },
  { value: 'snippet', label: 'Snippets' },
  { value: 'illustration', label: 'Illustration' },
];

export default function Everything() {
  const counts = getProjectCounts();
  const gridProjects = getGridProjects();
  const [filter, setFilter] = useState<Filter>('all');
  const gridRef = useRef<HTMLUListElement>(null);

  // Tiles start hidden and rise in as they're scrolled to — ScrollTrigger's
  // batch() staggers each tile by when it actually crosses the trigger
  // line, which in a column-based masonry (items fill one column before
  // the next) reads as "by row" far more reliably than guessing row
  // membership from DOM order would.
  // A bookmarked or cached #everything link (the section's old anchor)
  // still needs to land here: rewrite the hash and jump to the renamed
  // section, since the browser's own fragment-scroll already failed to
  // find an element by the old id by the time this runs.
  useEffect(() => {
    if (window.location.hash === '#everything') {
      window.history.replaceState(null, '', '#case-studies');
      document.getElementById('case-studies')?.scrollIntoView();
    }
  }, []);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const tiles = Array.from(grid.querySelectorAll<HTMLElement>(`.${styles.tile}`));
    if (tiles.length === 0) return;
    if (prefersReducedMotion()) return;

    let cancelled = false;
    whenNear(grid).then(({ gsap, ScrollTrigger }) => {
      if (cancelled) return;
      // Hidden starting state (translateY + clip-path, cover scaled up)
      // lives in CSS (Everything.module.css, html.js .tile), applied
      // before first paint — not set here after the grid has already
      // rendered, which would flash the tiles visible then snap them
      // hidden the moment GSAP finally loads.
      ScrollTrigger.batch(tiles, {
        start: 'top 90%',
        onEnter: (batch) => {
          gsap.to(batch, {
            y: 0,
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.8,
            stagger: 0.08,
            ease: 'power3.out',
            onComplete: () => gsap.set(batch, { clearProps: 'transform,clipPath' }),
          });
          const covers = batch
            .map((tile) => tile.querySelector<HTMLElement>(`.${styles.tileCoverInner}`))
            .filter((el): el is HTMLElement => !!el);
          gsap.to(covers, {
            scale: 1,
            duration: 0.8,
            stagger: 0.08,
            ease: 'power3.out',
            onComplete: () => gsap.set(covers, { clearProps: 'transform' }),
          });
        },
        once: true,
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id="case-studies" aria-label="Case studies" className={styles.everything} data-theme="dark">
      <div className="page-container">
      <div className={styles.header}>
        <div>
          <h2 className={styles.title} data-anim="title">Case studies.</h2>
          <p className={styles.desc} data-anim="body">
            Most of what I design lives behind a login: internal tools, compliance systems,
            client platforms. Case studies here are anonymised. I can walk you through more on a
            call.
          </p>
        </div>
        <div role="tablist" aria-label="Filter work" className={styles.tabs}>
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              className={filter === value ? styles.tabActive : styles.tab}
              onClick={() => setFilter(value)}
            >
              {label} {value === 'all' ? counts.all : counts[value]}
            </button>
          ))}
        </div>
      </div>

      <ul className={styles.grid} ref={gridRef}>
        {gridProjects.map((project) => {
          const matches = filter === 'all' || project.kind === filter;
          const subtitle =
            project.role && project.year
              ? `${project.role.toUpperCase()} · ${project.year}`
              : project.kind.toUpperCase();

          const hasCaseStudy = HAS_CASE_STUDY.has(project.slug);
          const content = (
            <>
              <span className={styles.tileCover} data-cover={project.cover.variant}>
                <span className={styles.tileCoverInner}>
                  <DeviceCover project={project} />
                </span>
                <LockTag confidentiality={project.confidentiality} />
                {hasCaseStudy ? (
                  <span className={styles.titleBar} aria-hidden="true">
                    <span className={styles.titleBarText}>
                      <span className={styles.titleBarName}>{project.title}</span>
                      <span className={styles.titleBarSubtitle}>{subtitle}</span>
                    </span>
                    <span>&#8599;</span>
                  </span>
                ) : (
                  <span className={styles.titleBar} aria-hidden="true">
                    <span className={styles.titleBarCta}>Walkthrough on request &#8594;</span>
                  </span>
                )}
              </span>
              <span className={styles.tileMeta}>
                <span className={styles.tileTitle}>{project.title}</span>
                <span className={styles.tileKind}>{project.kind.toUpperCase()}</span>
              </span>
            </>
          );

          return (
            <li key={project.slug} className={styles.tile} inert={!matches}>
              {hasCaseStudy ? (
                <Link
                  href={`/work/${project.slug}`}
                  className={styles.tileButton}
                  style={{ opacity: matches ? 1 : 0.15 }}
                >
                  <span className={styles.srOnly}>Open {project.title} case study</span>
                  {content}
                </Link>
              ) : (
                <Link
                  href="/#contact"
                  className={`${styles.tileButton} ${styles.tileButtonInert}`}
                  style={{ opacity: matches ? 1 : 0.15 }}
                >
                  <span className={styles.srOnly}>
                    {project.title}: walkthrough on request, get in touch
                  </span>
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      <p className={styles.note}>Counts update from the content model as you filter.</p>
      </div>
    </section>
  );
}
