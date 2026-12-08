'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import styles from './Everything.module.css';
import { getGridProjects, getProjectCounts, type ProjectKind } from '../../content/content';
import { CASE_STUDY_SLUGS } from '../../content/caseStudies';
import { clayCovers, keptCoverShapes } from '../../content/clayCovers';
import ClayCover from '../MyWork/clay/ClayCover';
import DeviceCover, { LockTag } from './DeviceCover';
import { ThemeKey } from '../../motion/state';

type Filter = 'all' | ProjectKind;

// Only projects with a built case study page get a real link; the rest
// stay as inert placeholder tiles until their own page exists.
const HAS_CASE_STUDY = new Set(CASE_STUDY_SLUGS);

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

  // Tile entrance (clip-path + rise, cover zoom) is owned by motion/ —
  // see revealTiles in motion/reveal.ts — via the data-anim="tile" /
  // "tile-cover" attributes below.

  return (
    <section id="case-studies" aria-label="Case studies" className={styles.everything} data-theme={ThemeKey.Dark}>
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
          const clayConfig = clayCovers[project.slug];
          const shape = clayConfig?.shape ?? keptCoverShapes[project.slug] ?? 'square';
          const content = (
            <>
              <span className={styles.tileCover} data-shape={shape}>
                <span className={styles.tileCoverInner} data-anim="tile-cover">
                  {clayConfig ? <ClayCover config={clayConfig} /> : <DeviceCover project={project} />}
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
            <li key={project.slug} className={styles.tile} data-anim="tile" inert={!matches}>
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
