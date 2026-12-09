// Four-tier token architecture backing the specimen, mirroring the case
// study's own diagram: primitives -> brand variants -> responsive/density
// -> component tokens. Everything resolves in JS to literal values (not
// left as unresolved CSS var() chains) so the click-to-inspect panel and
// the contrast badge can both read exactly what the screen paints.

// ---- Tier 1: primitives ----
// Raw palette and scale, named for what they are, never for what they do.
// Every colour here was checked for contrast (see contrastRatio below)
// before any brand could use it — the *-300 tints exist specifically so
// each brand has a legible "primary text on a dark surface" option in
// dark mode, rather than reusing the same saturated shade everywhere.
export const PRIMITIVES = {
  'blue-700': '#1D4E89',
  'blue-300': '#8FB8E0',
  'amber-500': '#F2A541',
  'teal-700': '#1B6E62',
  'teal-300': '#7FD1C3',
  'red-500': '#D94F4F',
  'violet-700': '#5B3A8E',
  'violet-300': '#C3A8F0',
  'cyan-600': '#2BB5A0',
  white: '#FFFFFF',
  'gray-50': '#F4F5F7',
  'gray-600': '#6B7280',
  'gray-400': '#9CA3AF',
  'gray-800': '#1E2128',
  'gray-900': '#15171C',
  'radius-sm': '4px',
  'radius-md': '10px',
  'radius-lg': '20px',
} as const;

export type PrimitiveName = keyof typeof PRIMITIVES;

// ---- Tier 2: brand variants ----
// Each brand maps the same semantic role names onto its own primitives.
// Light and dark are modes on every brand, not separate brands — the
// role names below never change, only which primitive backs them.
//
// primaryButton deliberately stays the brand's saturated light-mode
// colour in dark mode too (not the lighter -300 tint used for `primary`
// text): a button is its own filled surface regardless of mode, so it
// only has to keep passing contrast against its own (always white)
// label, not against the page behind it. `primary` does change between
// modes, because that role is used as text sitting directly on the
// screen's own background, which does change.
export interface BrandMode {
  primary: PrimitiveName;
  primaryButton: PrimitiveName;
  accent: PrimitiveName;
  surface: PrimitiveName;
  surfaceAlt: PrimitiveName;
  text: PrimitiveName;
  neutralText: PrimitiveName;
  radius: PrimitiveName;
  weight: string;
}

export type BrandKey = 'harbour' | 'meridian' | 'kestrel';

export interface BrandDef {
  key: BrandKey;
  name: string;
  light: BrandMode;
  dark: BrandMode;
}

export const BRANDS: BrandDef[] = [
  {
    key: 'harbour',
    name: 'Harbour',
    light: {
      primary: 'blue-700',
      primaryButton: 'blue-700',
      accent: 'amber-500',
      surface: 'white',
      surfaceAlt: 'gray-50',
      text: 'gray-900',
      neutralText: 'gray-600',
      radius: 'radius-md',
      weight: '700',
    },
    dark: {
      primary: 'blue-300',
      primaryButton: 'blue-700',
      accent: 'amber-500',
      surface: 'gray-900',
      surfaceAlt: 'gray-800',
      text: 'white',
      neutralText: 'gray-400',
      radius: 'radius-md',
      weight: '700',
    },
  },
  {
    key: 'meridian',
    name: 'Meridian',
    light: {
      primary: 'teal-700',
      primaryButton: 'teal-700',
      accent: 'red-500',
      surface: 'white',
      surfaceAlt: 'gray-50',
      text: 'gray-900',
      neutralText: 'gray-600',
      radius: 'radius-sm',
      weight: '800',
    },
    dark: {
      primary: 'teal-300',
      primaryButton: 'teal-700',
      accent: 'red-500',
      surface: 'gray-900',
      surfaceAlt: 'gray-800',
      text: 'white',
      neutralText: 'gray-400',
      radius: 'radius-sm',
      weight: '800',
    },
  },
  {
    key: 'kestrel',
    name: 'Kestrel',
    light: {
      primary: 'violet-700',
      primaryButton: 'violet-700',
      accent: 'cyan-600',
      surface: 'white',
      surfaceAlt: 'gray-50',
      text: 'gray-900',
      neutralText: 'gray-600',
      radius: 'radius-lg',
      weight: '600',
    },
    dark: {
      primary: 'violet-300',
      primaryButton: 'violet-700',
      accent: 'cyan-600',
      surface: 'gray-900',
      surfaceAlt: 'gray-800',
      text: 'white',
      neutralText: 'gray-400',
      radius: 'radius-lg',
      weight: '600',
    },
  },
];

export type Mode = 'light' | 'dark';

// ---- Tier 3: responsive / density ----
// Spacing and type tokens only — density never touches colour, radius
// or weight, which stay whatever the brand/mode above resolved.
export type Density = 'comfortable' | 'compact';

export const DENSITIES: Record<Density, Record<string, string>> = {
  comfortable: {
    spaceXs: '4px',
    spaceSm: '8px',
    spaceMd: '16px',
    spaceLg: '24px',
    fontSm: '11px',
    fontMd: '13px',
    fontLg: '18px',
    fontXl: '20px',
  },
  compact: {
    spaceXs: '3px',
    spaceSm: '6px',
    spaceMd: '10px',
    spaceLg: '16px',
    fontSm: '10px',
    fontMd: '12px',
    fontLg: '16px',
    fontXl: '17px',
  },
};

// ---- Resolving a brand+mode down to literal values ----
export type ResolvedBrand = {
  [K in keyof BrandMode]: BrandMode[K] extends PrimitiveName ? string : BrandMode[K];
} & { names: BrandMode };

export function resolveBrand(brand: BrandDef, mode: Mode): ResolvedBrand {
  const names = mode === 'light' ? brand.light : brand.dark;
  return {
    primary: PRIMITIVES[names.primary],
    primaryButton: PRIMITIVES[names.primaryButton],
    accent: PRIMITIVES[names.accent],
    surface: PRIMITIVES[names.surface],
    surfaceAlt: PRIMITIVES[names.surfaceAlt],
    text: PRIMITIVES[names.text],
    neutralText: PRIMITIVES[names.neutralText],
    radius: PRIMITIVES[names.radius],
    weight: names.weight,
    names,
  };
}

// ---- Tier 4: component tokens ----
// Each dashboard element's own token, scoped to one job, pointing up the
// chain to a brand role rather than a literal colour. The specimen's CSS
// module reads these same var names directly (--sp-primary-button etc.);
// this map exists so the inspector can show the same chain in words.
export const COMPONENT_TOKENS: { component: string; cssVar: string; role: keyof BrandMode }[] = [
  { component: 'Header title text', cssVar: '--sp-primary', role: 'primary' },
  { component: 'Button background', cssVar: '--sp-primary-button', role: 'primaryButton' },
  { component: 'KPI tile accent border', cssVar: '--sp-accent', role: 'accent' },
  { component: 'KPI tile background', cssVar: '--sp-surface-alt', role: 'surfaceAlt' },
  { component: 'Bar chart fill', cssVar: '--sp-primary-button', role: 'primaryButton' },
  { component: 'Active filter chip background', cssVar: '--sp-primary-button', role: 'primaryButton' },
  { component: 'Table header text', cssVar: '--sp-neutral-text', role: 'neutralText' },
  { component: 'Selected table row background', cssVar: '--sp-surface-alt', role: 'surfaceAlt' },
];

export function chainFor(resolved: ResolvedBrand, component: string, role: keyof BrandMode) {
  const primitiveName = resolved.names[role];
  const value = resolved[role];
  return {
    component,
    cssVar: `--sp-${role === 'primaryButton' ? 'primary-button' : role === 'neutralText' ? 'neutral-text' : role === 'surfaceAlt' ? 'surface-alt' : role}`,
    primitiveName: typeof primitiveName === 'string' ? primitiveName : String(primitiveName),
    value: String(value),
  };
}

export type TokenChain = ReturnType<typeof chainFor>;

// ---- WCAG 2 relative-luminance contrast ----
function channel(v: number): number {
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const n = hex.replace('#', '');
  const r = parseInt(n.slice(0, 2), 16) / 255;
  const g = parseInt(n.slice(2, 4), 16) / 255;
  const b = parseInt(n.slice(4, 6), 16) / 255;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = luminance(hexA);
  const l2 = luminance(hexB);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

export function describeAA(ratio: number): string {
  return `AA ${ratio >= 4.5 ? 'pass' : 'fail'} ${ratio.toFixed(1)}:1`;
}
