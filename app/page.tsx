import Hero from '../components/Hero/Hero';
import MyWork from '../components/MyWork/MyWork';
import Everything from '../components/Everything/Everything';
import WhatIDo from '../components/WhatIDo/WhatIDo';
import ThinkPieces from '../components/ThinkPieces/ThinkPieces';
import Contact from '../components/Contact/Contact';
import { asset } from '../lib/paths';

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
      <Hero />
      <MyWork />
      <Everything />
      <WhatIDo />
      <ThinkPieces />
      <Contact />
    </main>
  );
}
