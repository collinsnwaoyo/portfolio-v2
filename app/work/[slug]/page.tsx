import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';
import { getCaseStudy, nextCaseSlug, PAGE_ORDER, type OpenerBlock } from '../../../content/caseStudies';
import { projects } from '../../../content/content';
import PlayClipButton from '../../../components/CaseStudy/PlayClipButton';
import BlockRenderer from '../../../components/CaseStudy/BlockRenderer';

export function generateStaticParams() {
  return PAGE_ORDER.map((slug) => ({ slug }));
}

export const dynamicParams = false;

function projectTitleFor(slug: string) {
  return projects.find((p) => p.slug === slug)?.title ?? slug;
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
        &#8594;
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
          &#8592; Case studies
        </Link>
        <span className={styles.caseNumber}>
          CASE {String(caseNumber).padStart(2, '0')} OF {PAGE_ORDER.length}
        </span>
      </div>

      {(study.clipSlug || liveUrl) && (
        <div className={`page-container ${styles.playRow}`}>
          {liveUrl && (
            <a href={liveUrl} target="_blank" rel="noopener noreferrer" className={styles.ctaPrimary}>
              Open the live product <span aria-hidden="true">&#8599;</span>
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
