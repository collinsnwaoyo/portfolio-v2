// Self-hosted (next/font/google downloads and serves these from our own
// origin, same as app/layout.tsx's Inter/Inter Tight/JetBrains Mono and
// Specimen/fonts.ts's three families) — no request ever leaves for
// Google's own font CDN. Latin subset only.
//
// A brandSpecimen's body role always renders with the site's own global
// --font-body (Inter, already loaded in app/layout.tsx) rather than a
// second copy of the same family — see BrandSpecimen.tsx. Only each
// brand's own display face is a new family, looked up here by key
// (displayFontKey in content/caseStudies.ts); add one per new brand.
import { Plus_Jakarta_Sans } from 'next/font/google';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  display: 'swap',
});

export const displayFonts: Record<string, { className: string }> = {
  plusJakartaSans,
};
