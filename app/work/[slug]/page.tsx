import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';
import { getCaseStudy, nextCaseSlug, PAGE_ORDER, type OpenerBlock } from '../../../content/caseStudies';
import { projects } from '../../../content/content';
import PlayClipButton from '../../../components/CaseStudy/PlayClipButton';
import BlockRenderer from '../../../components/CaseStudy/BlockRenderer';
import ArrowGlyph from '../../../components/Icons/ArrowGlyph';

export function generateStaticParams() {
  return PAGE_ORDER.map((slug) => ({ slug }));
}

export const dynamicParams = false;

// The footer's "Next case" link: the case's own title where it differs
// from the card (caseTitle), else the grid's cardLabel/shortTitle (the
// short name, not the longer descriptive title), falling back to the
// title for cases that never got one.
function projectTitleFor(slug: string) {
  const project = projects.find((p) => p.slug === slug);
  return project?.caseTitle ?? project?.cardLabel ?? project?.shortTitle ?? project?.title ?? slug;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const study = getCaseStudy(slug);
  if (!study) return { title: 'Case study' };
  const opener = study.blocks.find((b): b is OpenerBlock => b.type === 'opener');
  return {
    title: `${study.title.replace(/\.$/, '')} | Collins Nwaoyo`,
    description: opener?.intro ?? study.title,
  };
}

function NextCase({ slug }: { slug: string }) {
  const next = nextCaseSlug(slug);
  return (
    <Link href={`/work/${next}`} className={styles.nextCase}>
      <span className={styles.nextCaseText}>
        <span className={styles.nextCaseLabel}>NEXT CASE</span>
        <span className={styles.nextCaseTitle}>{projectTitleFor(next)}</span>
      </span>
      <span aria-hidden="true" className={styles.nextCaseArrow}>
        <ArrowGlyph direction="right" />
      </span>
    </Link>
  );
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const study = getCaseStudy(slug);
  if (!study) notFound();

  const caseNumber = PAGE_ORDER.indexOf(slug) + 1;
  const liveUrl = projects.find((p) => p.slug === slug)?.liveUrl;

  return (
    <main className={styles.page} style={{ '--accent': study.accent } as CSSProperties}>
      <div className={`page-container ${styles.topRow}`}>
        <Link href="/#case-studies" className={styles.backLink}>
          <ArrowGlyph direction="left" /> Case studies
        </Link>
        <span className={styles.caseNumber}>
          CASE {String(caseNumber).padStart(2, '0')} OF {PAGE_ORDER.length}
        </span>
      </div>

      {(study.clipSlug || liveUrl) && (
        <div className={`page-container ${styles.playRow}`}>
          {liveUrl && (
            <a href={liveUrl} target="_blank" rel="noopener noreferrer" className={styles.ctaPrimary}>
              Open the live product <ArrowGlyph direction="up-right" />
            </a>
          )}
          {study.clipSlug && <PlayClipButton slug={study.clipSlug} className={styles.ctaSecondary} />}
        </div>
      )}

      {study.blocks.map((block, i) => <BlockRenderer key={i} block={block} />)}

      <div className={`page-container ${styles.footerSection}`}>
        <NextCase slug={study.slug} />
        <div className={styles.footer}>
          <span>&#169; 2026 COLLINS NWAOYO</span>
          <span>DESIGNED AND BUILT BY ME, IN LAGOS</span>
        </div>
      </div>
    </main>
  );
}
