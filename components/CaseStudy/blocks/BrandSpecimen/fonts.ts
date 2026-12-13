// Self-hosted (next/font/google downloads and serves these from our own
// origin, same as app/layout.tsx's Inter/Inter Tight/JetBrains Mono and
// Specimen/fonts.ts's three families) — no request ever leaves for
// Google's own font CDN. Latin subset only.
//
// A brandSpecimen's body role renders with the site's own global
// --font-body (Inter, already loaded in app/layout.tsx) unless the
// block sets a bodyFontKey — reserved for a brand whose own body face is
// a genuine, different licensed web font (see BrandSpecimen.tsx). Each
// key is looked up by displayFontKey/bodyFontKey in content/caseStudies.ts;
// add one per new brand.
import { Plus_Jakarta_Sans, Manrope, Public_Sans } from 'next/font/google';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['300', '400', '500', '800'],
  display: 'swap',
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  display: 'swap',
});

export const displayFonts: Record<string, { className: string }> = {
  plusJakartaSans,
  manrope,
};

export const bodyFonts: Record<string, { className: string }> = {
  publicSans,
};
