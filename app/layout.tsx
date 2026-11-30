import type { Metadata } from 'next';
import { Inter, Inter_Tight, JetBrains_Mono } from 'next/font/google';
import '../styles/tokens.css';
import './globals.css';
import Loader from '../components/Loader/Loader';
import ScrollTheme from '../components/ScrollTheme/ScrollTheme';

const interTight = Inter_Tight({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

const CURRENT_SITE_URL = 'https://collinsnwaoyo.github.io/portfolio/';
const SITE_DESCRIPTION =
  'Product designer and builder. Nine years turning messy, rule-heavy products into simple ones — fintech, proptech, compliance and AI tools. Now I build them too.';

export const metadata: Metadata = {
  metadataBase: new URL('https://collinsnwaoyo.github.io/portfolio-v2/'),
  title: 'Collins Nwaoyo',
  description: SITE_DESCRIPTION,
  robots: { index: false, follow: false },
  alternates: { canonical: CURRENT_SITE_URL },
  openGraph: {
    title: 'Collins Nwaoyo',
    description: SITE_DESCRIPTION,
    type: 'website',
    images: [{ url: '/images/share.png', width: 1200, height: 630, alt: 'Collins Nwaoyo — product designer and builder' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Collins Nwaoyo',
    description: SITE_DESCRIPTION,
    images: ['/images/share.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${interTight.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        {/* Critical, inline, no external stylesheet dependency: the cobalt
            overlay below is server-rendered HTML, so it paints on frame
            one no matter how slow CSS/JS arrive. It's only ever hidden by
            the attribute selector here, driven by the data-loader value
            the next script sets before paint (or by Loader.tsx's own
            finish()/handleSkip() later) — nothing else ever touches it. */}
        <style
          dangerouslySetInnerHTML={{
            __html:
              "#loader-overlay{position:fixed;inset:0;z-index:500;background:#2440ff;pointer-events:none}html[data-loader='done'] #loader-overlay{display:none}",
          }}
        />
        <script
          // Runs first, before any other script, and before first paint:
          // adds "js" to <html> so CSS can hide scroll-reveal targets by
          // default (globals.css, component CSS) only when JS can actually
          // run the reveal — never by a useEffect's gsap.set() after the
          // content has already painted, and never at all with JS off, so
          // everything shows normally. Also takes scroll restoration back
          // from the browser (a smooth-scroll library is never fighting it
          // on back/forward or bfcache) and pins every load to the top
          // unless the URL carries a hash, then decides up front whether
          // the loader will play at all (a ?intro query param always
          // forces it, for testing/sharing) — that same decision is what
          // the inline style above keys off of to show or hide the cobalt
          // overlay before anything else paints.
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('js');(function(){try{if('scrollRestoration' in history){history.scrollRestoration='manual';}}catch(e){}function toTop(){try{if(!location.hash){window.scrollTo(0,0);}}catch(e){}}toTop();window.addEventListener('pageshow',toTop);try{var forced=new URLSearchParams(location.search).get('intro')!==null;if(forced){document.documentElement.dataset.loader='pending';}else{var played=localStorage.getItem('loader-played')==='1';var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;document.documentElement.dataset.loader=(played||reduce)?'done':'pending';}}catch(e){document.documentElement.dataset.loader='done';}})();",
          }}
        />
      </head>
      <body>
        <div id="loader-overlay" aria-hidden="true" />
        <ScrollTheme />
        <Loader />
        {children}
      </body>
    </html>
  );
}
