export const BASE_PATH = '/portfolio-v2';

// The one deployed origin, basePath included — every absolute URL (sitemap
// entries, metadataBase, canonical links) is built from this, so there's
// only one place to fix if the host or path ever changes.
export const SITE_URL = `https://collinsnwaoyo.github.io${BASE_PATH}`;

export function asset(path: string): string {
  return `${BASE_PATH}${path}`;
}
