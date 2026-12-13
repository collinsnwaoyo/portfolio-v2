'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import styles from './Everything.module.css';
import { getGridProjects, getProjectCounts, PROJECT_FORMATS, type ProjectFormat } from '../../content/content';
import { CASE_STUDY_SLUGS, getReadingMinutes } from '../../content/caseStudies';
import { clayCovers } from '../../content/clayCovers';
import ClayCover from '../MyWork/clay/ClayCover';
import { ThemeKey } from '../../motion/state';
import ArrowGlyph from '../Icons/ArrowGlyph';

type Filter = 'all' | ProjectFormat;

const MASONRY_ROW = 4; // px; keep in sync with .grid[data-masonry] in the CSS

// Only projects with a built case study page get a real link; the rest
// stay as inert placeholder tiles until their own page exists.
const HAS_CASE_STUDY = new Set(CASE_STUDY_SLUGS);

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  ...PROJECT_FORMATS.map((format) => ({ value: format as Filter, label: format })),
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

  // True masonry. A plain grid row is as tall as its tallest tile, which
  // left gaps under every shorter tile. Instead the grid runs on tiny
  // rows (MASONRY_ROW px) and each tile spans as many as its own height
  // needs, so grid auto-placement drops every tile into the shortest
  // column. DOM order stays the locked GRID_ORDER, so keyboard and screen
  // reader order are unchanged. Until this runs (no JS, or before
  // hydration) the grid falls back to plain rows: never overlapping.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    let lastWidth = -1;
    const layout = () => {
      const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
      const tiles = Array.from(grid.children) as HTMLElement[];
      // Read every tile's height first, then write every span — reading a
      // rect after a previous iteration's own write forces a synchronous
      // reflow per tile (17 of them); batching reads before writes costs
      // one reflow for the whole pass instead.
      const spans = tiles.map((li) => {
        const inner = li.firstElementChild as HTMLElement | null;
        return inner ? Math.ceil((inner.getBoundingClientRect().height + gap) / MASONRY_ROW) : null;
      });
      tiles.forEach((li, i) => {
        const span = spans[i];
        if (span === null) return;
        const value = `span ${span}`;
        if (li.style.gridRowEnd !== value) li.style.gridRowEnd = value;
      });
      grid.dataset.masonry = 'on';
    };
    layout();
    lastWidth = grid.getBoundingClientRect().width;
    const ro = new ResizeObserver(() => {
      // A tile's own height never depends on the grid's rendered height —
      // only its column width does (breakpoint/viewport changes). Without
      // this check, the layout pass above's own span writes change the
      // grid's total height, which re-triggers this same observer (it
      // watches the grid element), running a full re-layout every time for
      // no reason.
      const width = grid.getBoundingClientRect().width;
      if (width === lastWidth) return;
      lastWidth = width;
      layout();
    });
    ro.observe(grid);
    return () => ro.disconnect();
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
        <div
          role="tablist"
          aria-label="Filter work"
          className={styles.tabs}
          data-scroll-ok="swipeable filter tab row"
        >
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              className={filter === value ? styles.tabActive : styles.tab}
              onClick={() => setFilter(value)}
            >
              {label} {counts[value]}
            </button>
          ))}
        </div>
      </div>

      <ul className={styles.grid} ref={gridRef}>
        {gridProjects.map((project) => {
          const matches = filter === 'all' || project.format === filter;
          const subtitle =
            project.role && project.year
              ? `${project.role.toUpperCase()} · ${project.year}`
              : project.kind.toUpperCase();

          const hasCaseStudy = HAS_CASE_STUDY.has(project.slug);
          const clayConfig = clayCovers[project.slug];
          const readTime = hasCaseStudy ? getReadingMinutes(project.slug) : null;
          // The grid's own identifier for a case: the short product name
          // where one is listed (content/content.ts's cardLabel), the
          // descriptive title otherwise — used for a11y text and the
          // hover bar's name, never the case study page itself.
          const accessibleName = project.cardLabel ?? project.title;
          const content = (
            <>
              <span className={styles.tileCover} data-shape={clayConfig.shape}>
                <span className={styles.tileCoverInner} data-anim="tile-cover">
                  <ClayCover config={clayConfig} />
                </span>
                <span className={styles.industryTag}>{project.industry}</span>
                {hasCaseStudy ? (
                  <span className={styles.titleBar} aria-hidden="true">
                    <span className={styles.titleBarText}>
                      <span className={styles.titleBarName}>{accessibleName}</span>
                      <span className={styles.titleBarSubtitle}>{subtitle}</span>
                    </span>
                    <ArrowGlyph direction="up-right" />
                  </span>
                ) : (
                  <span className={styles.titleBar} aria-hidden="true">
                    <span className={styles.titleBarCta}>
                      Walkthrough on request <ArrowGlyph direction="right" />
                    </span>
                  </span>
                )}
              </span>
              <span className={styles.tileMeta}>
                <span className={styles.tileTitleBlock}>
                  {project.cardLabel && (
                    <span className={styles.tileCardLabel}>{project.cardLabel}</span>
                  )}
                  <span className={styles.tileTitle}>{project.title}</span>
                </span>
                <span className={styles.tileKind}>{readTime ? `${readTime} min read` : 'On request'}</span>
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
                  <span className={styles.srOnly}>Open {accessibleName} case study</span>
                  {content}
                </Link>
              ) : (
                <Link
                  href="/#contact"
                  className={`${styles.tileButton} ${styles.tileButtonInert}`}
                  style={{ opacity: matches ? 1 : 0.15 }}
                >
                  <span className={styles.srOnly}>
                    {accessibleName}: walkthrough on request, get in touch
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
