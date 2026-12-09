// Self-hosted (next/font/google downloads and serves these from our own
// origin, same as app/layout.tsx's Inter/Inter Tight/JetBrains Mono — no
// request ever leaves for Google's own font CDN). Latin subset only.
//
// This module is imported only from SpecimenDashboard.tsx, which is
// itself next/dynamic-loaded (see index.tsx) — so these three families
// live in a chunk that is fetched, and only then requested from the
// browser's font cache, the moment the specimen actually scrolls into
// view. Every other case-study page, and the homepage, never reference
// this module at all.
//
// Meridian's body text deliberately reuses the site's own existing
// --font-body (Inter, already loaded globally) rather than a fourth new
// family — "a serif for headings with a sans body" doesn't require the
// body half to be new, and not loading one more file keeps the specimen
// itself lighter.
import { Jost, Fraunces, Space_Grotesk } from 'next/font/google';

export const harbourFont = Jost({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
});

export const meridianHeadingFont = Fraunces({
  subsets: ['latin'],
  weight: ['600', '700'],
  display: 'swap',
});

export const kestrelFont = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
});
