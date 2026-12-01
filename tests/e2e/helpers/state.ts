// Re-exports motion/state.ts's shared constants for test files, plus a
// couple of small Playwright helpers that thread them across the
// Node/browser boundary — a `page.waitForFunction` callback is
// serialised and re-evaluated inside the browser, so it can't close
// over a Node-side import directly; the constant has to be passed as
// `waitForFunction`'s own second argument instead. Centralising that
// here means every spec imports the real constant (a renamed/retyped
// value fails type-checking at the import), not a copy of the string.
import type { Page } from '@playwright/test';
import { LoaderState, ThemeKey, PageTheme, HeroReveal, ScrubTarget, DiscAnim, DOM_FLAG_SET, LOADER_PLAYED_STORAGE_KEY } from '../../../motion/state';

export { LoaderState, ThemeKey, PageTheme, HeroReveal, ScrubTarget, DiscAnim, DOM_FLAG_SET, LOADER_PLAYED_STORAGE_KEY };

export async function waitForLoaderState(page: Page, state: LoaderState, timeout = 10_000) {
  await page.waitForFunction((s) => document.documentElement.dataset.loader === s, state, { timeout });
}

/** [data-anim="..."] selector text for one of DiscAnim's values. */
export function discAnimSelector(value: DiscAnim): string {
  return `[data-anim="${value}"]`;
}

/** [data-scrub="..."] selector text for one of ScrubTarget's values. */
export function scrubSelector(value: ScrubTarget): string {
  return `[data-scrub="${value}"]`;
}
