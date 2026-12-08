// Clay cover configuration per grid tile, ported from the approved
// docs/prototypes/covers/index.html (8 December). Screen images live in
// public/images/covers/ (converted from docs/prototypes/covers/img/, the
// prototype's own anonymised screenshots) and are referenced here by
// basename only — ClayScreen resolves the AVIF/WebP pair.
export type ClayVariant =
  | 'monitor'
  | 'laptop'
  | 'laptop-dark'
  | 'laptop-phone'
  | 'browser'
  | 'phone'
  | 'phone-duo'
  | 'monitor-phone-card'
  | 'monitor-phone'
  | 'slabs'
  | 'pack';

export type CoverShape = 'wide' | 'tall' | 'square';

export interface ClayCoverConfig {
  variant: ClayVariant;
  accent: string;
  shape: CoverShape;
  // Single-screen variants: monitor, laptop, laptop-dark, browser, phone.
  screen?: string;
  screenAlign?: string;
  // Monitor/browser only: hover target for the slow scroll-pan across a
  // long screenshot. Unset everywhere else — the hover rule then falls
  // back to `screenAlign` and nothing moves.
  screenPan?: string;
  // Two-screen variants, in DOM order: laptop-phone [laptop, phone],
  // phone-duo [rear, front], monitor-phone [monitor, phone].
  screens?: [string, string];
  // pack only: the three card faces [a, b, c].
  cards?: [string, string, string];
}

export const clayCovers: Record<string, ClayCoverConfig> = {
  nestwell: { variant: 'monitor', accent: '#8A6A45', shape: 'wide', screen: 'scr-nestwell-desk', screenAlign: 'left top' },
  liveable: { variant: 'browser', accent: '#78B4CC', shape: 'wide', screen: 'scr-liveable-long', screenPan: 'center 38%' },
  'ai-scoping-workbench': { variant: 'laptop', accent: '#5B3FE0', shape: 'wide', screen: 'scr-aiwb' },
  stradha: { variant: 'laptop-phone', accent: '#1F5C45', shape: 'square', screens: ['scr-stradha-orders', 'scr-stradha-home'] },
  'design-system': { variant: 'slabs', accent: '#8A8F98', shape: 'square' },
  'bible-match': { variant: 'pack', accent: '#1E5BB8', shape: 'tall', cards: ['card-isaiah', 'card-romans', 'card-genesis'] },
  'race-day-companion': { variant: 'phone', accent: '#E8613C', shape: 'tall', screen: 'scr-raceday' },
  'employee-relocation': { variant: 'phone', accent: '#5B4FC4', shape: 'tall', screen: 'scr-relocation-home' },
  'reporting-system': { variant: 'laptop-dark', accent: '#3D4B66', shape: 'wide', screen: 'scr-reporting', screenAlign: 'left top' },
  alphagaps: { variant: 'monitor', accent: '#D7264A', shape: 'wide', screen: 'scr-alphagaps-long', screenPan: 'center 62%' },
  'agency-rebrand': { variant: 'monitor-phone-card', accent: '#8C9EF5', shape: 'square' },
  'business-verification': { variant: 'phone-duo', accent: '#2B5F95', shape: 'tall', screens: ['scr-cbp-flow', 'scr-cbp-done'] },
  sirjhoe: { variant: 'monitor-phone', accent: '#F3E6C8', shape: 'square', screens: ['scr-sirjhoe-desktop', 'scr-sirjhoe-product'] },
};

// Shapes for the 4 tiles that keep their existing DeviceCover rendering
// (cover component, not shape) but still take part in the locked masonry.
export const keptCoverShapes: Record<string, CoverShape> = {
  'nestwell-build-log': 'wide',
  'voice-synced-clip': 'wide',
  'trade-pre-clearance': 'tall',
  'cd-player': 'square',
};

// Locked grid order, row by row (8 December). Everything.tsx sorts
// getGridProjects() by this instead of declaration order in content.ts.
export const GRID_ORDER = [
  'reporting-system',
  'bible-match',
  'employee-relocation',
  'nestwell',
  'agency-rebrand',
  'alphagaps',
  'race-day-companion',
  'ai-scoping-workbench',
  'business-verification',
  'liveable',
  'stradha',
  'design-system',
  'sirjhoe',
  'cd-player',
  'trade-pre-clearance',
  'nestwell-build-log',
  'voice-synced-clip',
];
