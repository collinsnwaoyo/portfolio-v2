import { ImageResponse } from 'next/og';
import { getCaseStudy, PAGE_ORDER } from '../../../content/caseStudies';

export function generateStaticParams() {
  return PAGE_ORDER.map((slug) => ({ slug }));
}

export const alt = 'Collins Nwaoyo — case study';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const study = getCaseStudy(slug);
  const title = study?.title ?? 'Case study';
  const accent = study?.accent ?? '#2440ff';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#ffffff',
          color: '#0e0e0e',
          padding: '80px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 16, height: 16, borderRadius: '50%', background: accent, display: 'flex' }} />
          <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.01em' }}>Collins Nwaoyo</div>
        </div>
        <div
          style={{
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: '-0.03em',
            maxWidth: 950,
            display: 'flex',
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: 24, color: '#6b6b6b', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'flex' }}>
          Case study
        </div>
      </div>
    ),
    { ...size }
  );
}
