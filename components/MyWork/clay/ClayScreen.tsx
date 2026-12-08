import type { CSSProperties } from 'react';
import { asset } from '../../../lib/paths';

// Fills a device's .scr panel with its screenshot: AVIF first, WebP
// fallback. `align` sets the resting object-position (prototype default is
// "center top"); `pan` is the hover target for the two device screens that
// slowly scroll a long screenshot (monitor + browser) — unset on every
// other screen, where the hover rule in Clay.module.css then falls back to
// `align` and nothing moves.
export default function ClayScreen({ name, align, pan }: { name: string; align?: string; pan?: string }) {
  const style = { '--align': align, '--pan': pan } as CSSProperties;
  return (
    <picture>
      <source srcSet={asset(`/images/covers/${name}.avif`)} type="image/avif" />
      <source srcSet={asset(`/images/covers/${name}.webp`)} type="image/webp" />
      <img src={asset(`/images/covers/${name}.webp`)} alt="" loading="lazy" decoding="async" style={style} />
    </picture>
  );
}
