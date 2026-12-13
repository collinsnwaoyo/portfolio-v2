import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: '/portfolio-v2',
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: __dirname },
  // Default CSS chunking (cssChunking: true) merges CSS across routes to
  // cut requests, which pulled case-study-only @font-face rules (e.g.
  // BrandSpecimen's Manrope/Public Sans, used on exactly one case study)
  // into the homepage's own render-blocking stylesheet. 'graph' prices
  // each byte of CSS a route never imported against the cost of an
  // extra request, so a chunk only a single route needs splits off
  // instead of riding along with every route that shares its neighbors.
  experimental: { cssChunking: { type: 'graph', requestCost: 1000 } },
};

export default nextConfig;
