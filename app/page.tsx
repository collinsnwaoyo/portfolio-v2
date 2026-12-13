import Hero from '../components/Hero/Hero';
import MyWork from '../components/MyWork/MyWork';
import Everything from '../components/Everything/Everything';
import WhatIDo from '../components/WhatIDo/WhatIDo';
import ThinkPieces from '../components/ThinkPieces/ThinkPieces';
import Contact from '../components/Contact/Contact';
import ArrowGlyph from '../components/Icons/ArrowGlyph';
import { asset } from '../lib/paths';
import { getGridProjects } from '../content/content';
import { getReadingMinutes } from '../content/caseStudies';

// Computed here, on the server, and passed down as plain numbers: every
// case study's full block content (all its prose, specimens and gallery
// captions) lives in content/caseStudies.ts, and getReadingMinutes()
// walks that whole content tree to count words. Calling it from inside
// Everything.tsx (a Client Component) would force that entire,
// ever-growing module into the homepage's client bundle just to read off
// a handful of small integers — this keeps the heavy module server-only.
const readingMinutesBySlug = Object.fromEntries(
  getGridProjects().map((project) => [project.slug, getReadingMinutes(project.slug)])
);

// Every arrow on the homepage is rendered once, here, on the server —
// ArrowGlyph itself has no "use client" and no hooks, but each section
// below does, so importing it directly inside one of those files would
// still pull its module into that section's own client bundle (a Client
// Component's JSX always runs client-side, regardless of the imported
// component's own directives). Rendering it here and passing the result
// down as a prop keeps it server-only: React serializes the already-built
// element, not the ArrowGlyph function, into each section's children.
const rightArrow = <ArrowGlyph direction="right" />;
const downArrow = <ArrowGlyph direction="down" />;
const upRightArrow = <ArrowGlyph direction="up-right" />;

export default function Home() {
  return (
    <main>
      {/* The hero photo is the page's LCP element; hint the browser to
          fetch it immediately rather than waiting to discover it after
          CSSOM/hydration. React 19 hoists this into <head>. */}
      <link
        rel="preload"
        as="image"
        type="image/avif"
        href={asset('/images/hero-face-square-400.avif')}
        imageSrcSet={`${asset('/images/hero-face-square-400.avif')} 1x, ${asset('/images/hero-face-square-800.avif')} 2x`}
        fetchPriority="high"
      />
      <Hero scrollArrow={downArrow} />
      <MyWork scrollArrow={downArrow} />
      <Everything
        linkArrow={upRightArrow}
        requestArrow={rightArrow}
        readingMinutesBySlug={readingMinutesBySlug}
      />
      <WhatIDo />
      <ThinkPieces arrow={rightArrow} />
      <Contact externalArrow={upRightArrow} downloadArrow={downArrow} />
    </main>
  );
}
