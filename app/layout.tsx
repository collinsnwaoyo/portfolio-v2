import type { Metadata } from 'next';
import { Inter, Inter_Tight, JetBrains_Mono } from 'next/font/google';
import '../styles/tokens.css';
import './globals.css';
import Loader from '../components/Loader/Loader';
import ScrollTheme from '../components/ScrollTheme/ScrollTheme';
import Motion from '../motion';
import { LoaderState, DOM_FLAG_SET, LOADER_PLAYED_STORAGE_KEY } from '../motion/state';
import { SITE_URL } from '../lib/paths';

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

const SITE_DESCRIPTION =
  'Product designer and builder. Nine years turning messy, rule-heavy products into simple ones: fintech, proptech, compliance and AI tools. Now I build them too.';

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: 'Collins Nwaoyo',
  description: SITE_DESCRIPTION,
  robots: { index: false, follow: false },
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    title: 'Collins Nwaoyo',
    description: SITE_DESCRIPTION,
    type: 'website',
    images: [{ url: '/images/share.png', width: 1200, height: 630, alt: 'Collins Nwaoyo, product designer and builder' }],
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
      // The inline script below sets the "js" class and data-loader
      // dataset before React ever hydrates, by design (it has to run
      // before any bundle, including this one, to avoid a flash of
      // unanimated content) — React's hydration check sees that as a
      // mismatch against the SSR markup, which doesn't know either, and
      // logs a dev-only warning even though nothing is actually wrong.
      suppressHydrationWarning
    >
      <head>
        {/* Critical, inline, no external stylesheet dependency: the cobalt
            overlay below is server-rendered HTML, so it paints on frame
            one no matter how slow CSS/JS arrive — covering the screen
            before Loader.tsx has even mounted, let alone painted its own
            curtain. It hands off the instant that's no longer true:
            Loader.tsx flips data-loader to 'running' one rAF after its
            own curtain has painted (never 'done', which only fires once
            the whole sequence — including the handover — is actually
            over), and that's this rule's other hiding condition. From
            'running' onward the curtain is the only blue layer; without
            this, the curtain lift, the FLIP and the hero reveal all play
            underneath this static overlay, which only lifts at 'done',
            reading as a dead hold followed by a hard cut. */}
        <style
          dangerouslySetInnerHTML={{
            // Baked in at build time from motion/state.ts's own
            // LoaderState — the one source for these values, even
            // though this has to ship as a plain string (it runs
            // before any bundle, including this one, has loaded).
            __html: `#loader-overlay{position:fixed;inset:0;z-index:500;background:#2440ff;pointer-events:none}html[data-loader='${LoaderState.Running}'] #loader-overlay,html[data-loader='${LoaderState.Done}'] #loader-overlay{display:none}`,
          }}
        />
        <script
          // Runs first, before any other script, and before first paint:
          // adds "js" to <html> so CSS can hide scroll-reveal targets by
          // default (globals.css) only when JS can actually run the
          // reveal — never by a useEffect's gsap.set() after the content
          // has already painted, and never at all with JS off, so
          // everything shows normally. Also takes scroll restoration back
          // from the browser, so nothing fights ScrollTheme (the single
          // owner of scroll position and theme) on back/forward or
          // bfcache — this script's only job here, it never scrolls
          // anywhere itself — then decides up front whether the loader
          // will play at all (a ?intro query param always forces it, for
          // testing/sharing) — that same decision is what the inline
          // style above keys off of to show or hide the cobalt overlay
          // before anything else paints.
          dangerouslySetInnerHTML={{
            // Same build-time interpolation as the <style> above —
            // motion/state.ts is the one source, baked into this
            // otherwise-unavoidable plain string.
            __html: `document.documentElement.classList.add('js');(function(){try{if('scrollRestoration' in history){history.scrollRestoration='manual';}}catch(e){}try{var forced=new URLSearchParams(location.search).get('intro')!==null;if(forced){document.documentElement.dataset.loader='${LoaderState.Pending}';}else{var played=localStorage.getItem('${LOADER_PLAYED_STORAGE_KEY}')==='${DOM_FLAG_SET}';var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;document.documentElement.dataset.loader=(played||reduce)?'${LoaderState.Done}':'${LoaderState.Pending}';}}catch(e){document.documentElement.dataset.loader='${LoaderState.Done}';}})();`,
          }}
        />
      </head>
      <body>
        <div id="loader-overlay" aria-hidden="true" />
        <ScrollTheme />
        <Motion />
        <Loader />
        {children}
        {/* Cloudflare Web Analytics: privacy-first, no cookies, no individual
            visitor tracking. async, not defer: a deferred script holds back
            DOMContentLoaded until it has loaded (about 0.5s), which broke the
            loader-sequence test that attaches its observer on that event. */}
        <script
          async
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "c32f143cd0104de49310abc7ef0404e9"}'
        />
      </body>
    </html>
  );
}
