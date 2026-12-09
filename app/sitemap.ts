import type { MetadataRoute } from 'next';
import { PAGE_ORDER } from '../content/caseStudies';
import { thinkPieces } from '../content/content';
import { SITE_URL } from '../lib/paths';

export const dynamic = 'force-static';

// Generated at build time from the same data the pages themselves render
// from (PAGE_ORDER, thinkPieces) — so a case study or think piece can
// never go live without also landing here, and never linger here once
// removed from those lists.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'monthly', priority: 1 },
    ...PAGE_ORDER.map((slug) => ({
      url: `${SITE_URL}/work/${slug}/`,
      lastModified: now,
      changeFrequency: 'yearly' as const,
      priority: 0.8,
    })),
    ...thinkPieces.map((piece) => ({
      url: `${SITE_URL}/writing/${piece.slug}/`,
      lastModified: now,
      changeFrequency: 'yearly' as const,
      priority: 0.5,
    })),
  ];
}
