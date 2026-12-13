// A single inline-SVG arrow, standing in for every ↗ ↓ → ← glyph on the
// site (TSX, CSS ::after content and content data alike): iOS renders
// those Unicode characters as colour emoji in running text, which no
// font-family or text-rendering rule can override. Stroke-only,
// currentColor, sized to the surrounding text via 1em.
export type ArrowDirection = 'right' | 'left' | 'down' | 'up-right';

const ROTATION: Record<ArrowDirection, number> = {
  right: 0,
  down: 90,
  left: 180,
  'up-right': -45,
};

export interface ArrowGlyphProps {
  direction?: ArrowDirection;
  className?: string;
}

export default function ArrowGlyph({ direction = 'right', className }: ArrowGlyphProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{
        display: 'inline-block',
        verticalAlign: '-0.125em',
        transform: direction === 'right' ? undefined : `rotate(${ROTATION[direction]}deg)`,
      }}
    >
      <path d="M2.5 8h11M9.5 4l4 4-4 4" />
    </svg>
  );
}
