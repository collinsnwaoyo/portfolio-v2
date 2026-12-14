import { GRID_ORDER } from './clayCovers';
import { asset } from '../lib/paths';

export type Confidentiality = 'public' | 'anonymised' | 'internal';
export type ProjectKind = 'project' | 'snippet' | 'illustration';
export type CoverVariant = 'browser' | 'phone' | 'tilted' | 'disc' | 'terminal' | 'text' | 'image';
export type ProjectFormat = 'Mobile app' | 'Web app' | 'Website' | 'Internal tool' | 'Brand & print';

// The Case studies grid's filter tabs, in display order.
export const PROJECT_FORMATS: ProjectFormat[] = [
  'Mobile app',
  'Web app',
  'Website',
  'Internal tool',
  'Brand & print',
];

export interface ProjectCover {
  variant: CoverVariant;
  image?: string;
  bg?: string;
  label?: string;
  rotate?: boolean;
}

export interface Project {
  slug: string;
  title: string;
  shortTitle?: string;
  /** Case studies grid only: the product name shown as a small label
   *  above the descriptive title. Unset where no name is listed (the
   *  title already reads as a title on its own) — see the Everything
   *  grid's tileCardLabel. Never used on the case study page itself. */
  cardLabel?: string;
  /** The next-case link's name for this case, where it should differ from
   *  the card label. Matches the case study's title (caseStudies.ts). */
  caseTitle?: string;
  role?: string;
  year?: string;
  outcome: string;
  kind: ProjectKind;
  featured?: number;
  confidentiality: Confidentiality;
  cover: ProjectCover;
  liveUrl?: string;
  discImage?: string;
  /** Case studies grid: the industry chip on the cover. */
  industry: string;
  /** Case studies grid: the filter tabs. */
  format: ProjectFormat;
}

export const projects: Project[] = [
  {
    slug: 'nestwell',
    title: 'Rent management for a co-living business',
    shortTitle: 'Nestwell',
    cardLabel: 'Nestwell',
    role: 'Product designer and builder',
    year: '2026',
    outcome: 'Rent manager, live, 79 tests',
    kind: 'project',
    featured: 1,
    confidentiality: 'public',
    cover: { variant: 'browser', image: '/images/nestwell-dashboard.jpg' },
    liveUrl: 'https://nestwell-mocha.vercel.app',
    discImage: '/images/discs/nestwell.webp',
    industry: 'Prop tech',
    format: 'Web app',
  },
  {
    slug: 'race-day-companion',
    title: 'Race day companion app',
    outcome: 'A race-day companion app for runners',
    kind: 'project',
    confidentiality: 'public',
    cover: { variant: 'phone', bg: '#E9F5EC', label: 'Race day app' },
    industry: 'Sport & betting',
    format: 'Mobile app',
  },
  {
    slug: 'business-verification',
    title: 'Business verification',
    outcome: 'A business verification flow',
    kind: 'project',
    confidentiality: 'anonymised',
    cover: { variant: 'phone', bg: '#DCE4F7', label: 'Business verification', rotate: true },
    industry: 'Fintech',
    format: 'Mobile app',
  },
  {
    slug: 'ai-scoping-workbench',
    title: 'AI scoping and estimation tool',
    shortTitle: 'AI Workbench',
    cardLabel: 'AI Workbench',
    outcome: 'Brief to draft in under 8 hours',
    kind: 'project',
    featured: 3,
    confidentiality: 'internal',
    cover: { variant: 'tilted', bg: '#E7E7E7', label: 'AI Workbench' },
    discImage: '/images/discs/ai-workbench.webp',
    industry: 'AI tools',
    format: 'Internal tool',
  },
  {
    slug: 'stradha',
    title: 'Pre-order dining app for guests and kitchens',
    shortTitle: 'Stradha',
    cardLabel: 'Stradha',
    outcome: 'Two-sided dining app, in development',
    kind: 'project',
    featured: 4,
    confidentiality: 'public',
    cover: { variant: 'phone', bg: '#F7E6D6', label: 'Stradha' },
    discImage: '/images/discs/stradha.webp',
    industry: 'Food tech',
    format: 'Mobile app',
  },
  {
    slug: 'employee-relocation',
    title: 'Employee relocation platform',
    outcome: 'An employee relocation platform',
    kind: 'project',
    confidentiality: 'anonymised',
    cover: { variant: 'phone', bg: '#EFE7FA', label: 'Employee relocation', rotate: true },
    industry: 'HR & mobility',
    format: 'Mobile app',
  },
  {
    slug: 'bible-match',
    title: 'Scripture card game for children',
    cardLabel: 'Bible Match',
    outcome: '100,000 units produced',
    kind: 'illustration',
    confidentiality: 'public',
    cover: { variant: 'text', label: 'Bible Match illustration' },
    industry: "Children's education",
    format: 'Brand & print',
  },
  {
    slug: 'design-system',
    title: 'Multi-brand design system',
    shortTitle: 'Design System',
    outcome: 'Two client products, one token system',
    kind: 'project',
    featured: 5,
    confidentiality: 'anonymised',
    cover: { variant: 'text', label: 'Design system components' },
    discImage: '/images/discs/design-system.webp',
    industry: 'SaaS',
    format: 'Internal tool',
  },
  {
    slug: 'sirjhoe',
    title: 'Sirjhoe, Shopify build',
    outcome: 'A Shopify storefront build',
    kind: 'snippet',
    confidentiality: 'public',
    cover: { variant: 'text', label: 'Sirjhoe store' },
    industry: 'E-commerce',
    format: 'Website',
  },
  {
    slug: 'liveable',
    title: 'Tenant-listed rental platform, Lagos',
    shortTitle: 'Liveable',
    cardLabel: 'Liveable',
    outcome: '300+ people signed up',
    kind: 'project',
    featured: 2,
    confidentiality: 'public',
    cover: { variant: 'tilted', bg: '#E4EFE7', label: 'Liveable listings' },
    discImage: '/images/discs/liveable.webp',
    industry: 'Prop tech',
    format: 'Web app',
  },
  {
    slug: 'alphagaps',
    title: 'Brand and website for a venture platform',
    cardLabel: 'AlphaGaps',
    outcome: 'Brand and site live at alphagaps.com',
    kind: 'project',
    confidentiality: 'public',
    liveUrl: 'https://alphagaps.com',
    cover: { variant: 'image', label: 'AlphaGaps' },
    industry: 'Venture capital',
    format: 'Website',
  },
  {
    slug: 'agency-rebrand',
    title: 'Rebrand for a digital transformation consultancy',
    shortTitle: 'Agency rebrand',
    cardLabel: 'Steer73 rebrand',
    caseTitle: 'Consultancy rebrand',
    outcome: 'New identity, used in the next pitches',
    kind: 'project',
    confidentiality: 'anonymised',
    cover: { variant: 'image', label: 'Agency rebrand' },
    industry: 'Consultancy',
    format: 'Brand & print',
  },
  {
    slug: 'reporting-system',
    title: 'Project reporting system',
    outcome: 'Three team-scoped reporting views',
    kind: 'project',
    confidentiality: 'anonymised',
    cover: { variant: 'image', label: 'Project reporting system' },
    industry: 'Energy',
    format: 'Internal tool',
  },
];

export function getFeaturedProjects(): Project[] {
  return projects
    .filter((p): p is Project & { featured: number } => typeof p.featured === 'number')
    .sort((a, b) => a.featured - b.featured);
}

// The five discs on the TV, in the order they cycle (Player.tsx's
// goNext) — matches getFeaturedProjects()'s own order above. Lives here,
// not in content/caseStudies.ts, so Player.tsx (a Client Component) never
// has to import that much heavier, ever-growing module just for this.
const FEATURED_CLIP_ORDER = ['nestwell', 'liveable', 'ai-scoping-workbench', 'stradha', 'design-system'];

export function nextFeaturedSlug(slug: string): string {
  const i = FEATURED_CLIP_ORDER.indexOf(slug);
  return FEATURED_CLIP_ORDER[(i + 1) % FEATURED_CLIP_ORDER.length];
}

// The Everything grid, in the masonry order locked 8 December
// (content/clayCovers.ts's GRID_ORDER) — row by row, not featured-first.
export function getGridProjects(): Project[] {
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  return GRID_ORDER.map((slug) => bySlug.get(slug)).filter((p): p is Project => !!p);
}

export function getProjectCounts(): Record<'all' | ProjectFormat, number> {
  const counts = { all: projects.length } as Record<'all' | ProjectFormat, number>;
  for (const format of PROJECT_FORMATS) {
    counts[format] = projects.filter((p) => p.format === format).length;
  }
  return counts;
}

export interface ThinkPieceBlock {
  type: 'p' | 'quote';
  text: string;
}

export interface ThinkPiece {
  slug: string;
  title: string;
  date: string;
  body: ThinkPieceBlock[];
}

export const thinkPieces: ThinkPiece[] = [
  {
    slug: 'design-is-the-discipline-of-installing-rules',
    title: 'Design is the discipline of installing rules.',
    date: '2026-01',
    body: [
      {
        type: 'p',
        text: "Most people, when they hear the word design, picture something visual. A colour palette. A logo. A screen that looks clean. That's understandable. It's the part you can point to.",
      },
      { type: 'p', text: "But that's the output. The work is underneath it." },
      {
        type: 'p',
        text: 'Every designer, regardless of what they design, is doing one thing: writing rules. Not visual rules specifically, though those exist too. Rules about how something gets used. How it behaves under pressure. What it allows, what it resists, where it draws the line.',
      },
      {
        type: 'p',
        text: "An architect isn't arranging bricks. They're deciding how people will move through a space, where light falls, which rooms feel private, which ones invite gathering. Those decisions are rules. The building is just what the rules look like when they're finished.",
      },
      {
        type: 'p',
        text: "Product design works the same way. When I design an ecommerce card, with its image, product name, price, and the spacing between them, I'm not making an aesthetic choice. I'm making a structural one. I'm deciding what the user sees first, what context they need before they can make a decision, how much information is too much.",
      },
      { type: 'p', text: 'That is a rule. It just happens to be rendered in pixels.' },
      {
        type: 'p',
        text: 'The distinction matters because it changes how you evaluate work. A beautiful interface with bad rules is a disaster waiting to happen. A plain interface with good rules is something people use for years without thinking about it.',
      },
      { type: 'p', text: "That's actually the goal." },
      {
        type: 'p',
        text: "Good design disappears. It doesn't call attention to itself, because it doesn't need to. This is also why design is different from art. Art is expression, the artist's internal world made external. There's no wrong answer. Design has constraints, users, consequences. A painting can confuse you and still be brilliant. A product that confuses you has failed, regardless of how it looks.",
      },
      { type: 'quote', text: 'The rules are the work. The rest is just what the rules look like.' },
    ],
  },
  {
    slug: 'the-autopilot-has-always-been-there',
    title: 'The autopilot has always been there. The pilot still matters.',
    date: '2026-01',
    body: [
      {
        type: 'p',
        text: "Autopilot has been a feature of commercial aviation since the 1930s. It handles altitude, speed, heading, fuel management, and it does all of it with far less error than a human would over a long flight. The mathematics are cleaner. The reactions are faster. It doesn't get tired at hour nine over the Atlantic.",
      },
      { type: 'p', text: 'And yet nobody is seriously proposing we remove the pilot.' },
      {
        type: 'p',
        text: "Not because of sentiment, or regulation, or liability, though all of those play a role. Because there are situations autopilot was never designed for. Moments where the variables aren't in the dataset, where the right call requires reading something the instruments can't measure.",
      },
      { type: 'p', text: "That's where the human comes in. Not as a backup. As the point." },
      {
        type: 'p',
        text: "The US Airways flight that landed in the Hudson River in 2009 is the well-known example. The decision made in those 208 seconds, to ditch in the river, wasn't derivable from the flight manual. It came from decades of accumulated judgment, from a felt sense of what the aircraft could and couldn't do in that moment.",
      },
      { type: 'p', text: 'AI is the autopilot of our era.' },
      {
        type: 'p',
        text: 'It is genuinely good at what it was built for: synthesis, pattern recognition, moving fast across large amounts of information, generating competent output in domains with clear rules. I use it constantly. It has made me faster and more thorough in ways that would have seemed unrealistic five years ago.',
      },
      {
        type: 'p',
        text: "But the work that matters most in design is figuring out what the rules should be, before any of them exist. That requires something AI doesn't have: the ability to know what questions to ask before the data exists.",
      },
      {
        type: 'p',
        text: "Designing for children is the clearest example I can give. You can't run a standard user research session on a six-year-old. The methods that work for adults fall apart. A child can't articulate why a red button feels more exciting than a blue one. They can barely articulate that they have a preference at all.",
      },
      {
        type: 'p',
        text: "What you're left with is observation, inference, informal testing, and judgment calls made on the fly.",
      },
      {
        type: 'p',
        text: "You have to know what you're looking for in order to find it. AI can help you process what you find. It cannot help you know where to look.",
      },
      {
        type: 'p',
        text: 'The ceiling of AI-assisted design is set entirely by the designer directing it. Give an inexperienced designer an AI tool and you get faster mediocrity. Give a strong designer the same tool and the ceiling moves higher.',
      },
      { type: 'quote', text: 'The pilot still matters. Not despite autopilot. Because of it.' },
    ],
  },
  {
    slug: 'a-design-system-is-a-contract',
    title: 'A design system is a contract.',
    date: '2026-02',
    body: [
      {
        type: 'p',
        text: "When most teams talk about a design system, they're talking about a library. A set of reusable components, documented and organised, ready to be pulled into a design file or a codebase. That's part of it. But if that's the whole definition, something important is being missed.",
      },
      {
        type: 'quote',
        text: "A design system is a contract. It's an agreement between the design team and everyone else involved in building the product.",
      },
      {
        type: 'p',
        text: 'It says: this is how this product behaves. These are the rules. This is why those rules exist, and this is what happens when you follow them consistently.',
      },
      { type: 'p', text: 'The component library is just the written form of that agreement.' },
      {
        type: 'p',
        text: 'To understand what a real design system does, it helps to look at one that has nothing to do with screens. When an architect hands over drawings for a building, they’re handing over a design system. Every decision about columns, windows, doors, and materials has been made and documented. The structural engineer picks it up and understands it. The M&E team picks it up and understands it. The production team on site knows what’s expected of them before the first block is laid.',
      },
      {
        type: 'p',
        text: "When something can't be built exactly as drawn, the solution doesn't require starting from scratch. You pull from what the system already defines. Different window size, same window. The building still comes out looking like itself.",
      },
      { type: 'p', text: 'Walk through the historic centre of Paris. Look at the buildings in Prague.' },
      {
        type: 'p',
        text: 'They were designed by different hands, built in different decades, occupied by different people for different purposes. And they look like they were conceived by the same mind. Not because of a mood board or a style guide. Because the rules were that well defined and that consistently applied.',
      },
      { type: 'p', text: "That's what a mature design system does." },
      {
        type: 'p',
        text: 'Getting there takes discipline at the start. Building a design system without a clear picture of what the final product should feel like is a difficult journey. A better path is to design some of the major screens first. Rough, exploratory, good enough to reveal the patterns. Then use those to define the system. Let the design inform the system before the system starts shaping the design.',
      },
      {
        type: 'p',
        text: "The system lives in two places: in the design file and in the codebase. Both of them. If those two fall out of sync, the contract breaks. It might be something small. A caret swapped for a triangle, a radius value that drifted by two pixels. Nobody can say exactly what's wrong, but something feels off.",
      },
      { type: 'p', text: 'That feeling is the cost of a broken system.' },
      {
        type: 'p',
        text: "Maintaining it is genuinely hard. It requires the right tooling, a clear owner, and enough communication between design and engineering that a change in one place reflects immediately in the other. When it works, new features get built faster, QA cycles get shorter, and designers stop making decisions they've already made.",
      },
      {
        type: 'p',
        text: 'The system becomes the shared language of the team. And when everyone is speaking the same language, the work shows it.',
      },
    ],
  },
  {
    slug: 'handoff-is-not-a-moment',
    title: 'Handoff breaks down long before the handoff meeting.',
    date: '2026-02',
    body: [
      {
        type: 'p',
        text: "There's a version of events that plays out in design teams everywhere. The work gets done. The presentation lands well. The room is energised. And then the questions start.",
      },
      {
        type: 'p',
        text: '"We\'re calling a specific API for authentication at that point. The animation you\'ve designed won\'t work in that window."',
      },
      { type: 'p', text: '"That interaction is possible, but the framework handles it differently."' },
      { type: 'p', text: '"This component would need to be built from scratch. That\'s six weeks."' },
      {
        type: 'p',
        text: "Each answer is fine on its own. You adjust, move on. But by the time you've moved on from twenty or thirty of those adjustments, what you're looking at in staging is a negotiated version of what you designed, shaped by constraints that were always there and never surfaced early enough.",
      },
      { type: 'p', text: "This is the handoff problem. And it's almost never about the handoff itself." },
      {
        type: 'p',
        text: "The real problem starts at the beginning, when designers go into isolation to do the work. The production team doesn't know what's coming. When the design lands in their inbox, they're encountering it for the first time, and all their constraints come out as questions after the fact.",
      },
      {
        type: 'p',
        text: 'Design is the making of rules. And when you’re making rules, you need to involve the people who will implement them as early as possible.',
      },
      {
        type: 'p',
        text: "An architect who doesn't know the available materials can't write accurate specifications. If the only blocks on site are three inches wide, and your drawing calls for a curve that requires one-inch precision, the curve doesn't get built. The design problem was there from the first drawing, long before anyone called it a construction one, and it waited until the worst possible moment to surface.",
      },
      { type: 'p', text: 'Before the work starts, sit with the production team.' },
      {
        type: 'p',
        text: "Understand the tool stack. Know what the framework handles natively and what has to be custom built. You don't need to understand every technical decision in depth. You need enough working knowledge to know whether what you're about to design is achievable with what's available.",
      },
      {
        type: 'p',
        text: "Then keep them involved as the work develops. A cold handoff at the first visual stage, while it's rough, unfinished, and clearly a work in progress, costs almost nothing. What it does is let the development team start predicting. Start flagging. Start contributing their own knowledge to the shape of the work before it's too late to change anything.",
      },
      { type: 'quote', text: "By the time the final handoff happens, it shouldn't feel like a handoff at all." },
      {
        type: 'p',
        text: "It should feel like a confirmation of things already understood. Fewer surprises. Fewer flags in QA. Less of that particular kind of disappointment, the one where you see the work in staging and feel the gap between what you designed and what got built, and you're not sure whose fault it is.",
      },
      { type: 'p', text: 'What mattered was whether that conversation happened early enough to matter.' },
    ],
  },
];

export const site = {
  name: 'Collins Nwaoyo',
  role: 'Product designer, builder, illustrator',
  location: 'Based in Lagos',
  availability: 'Working worldwide, remote',
  email: 'collinsnwaoyo@gmail.com',
  linkedin: 'https://www.linkedin.com/in/collinsnwaoyo/',
  linkedinLabel: '/in/collinsnwaoyo',
  // Not yet decided (PRD open items): null hides the row/link entirely
  // rather than ever rendering a dead href="#" — set the real URL once
  // Collins provides it.
  cvHref: asset('/cv/collins-nwaoyo-cv.pdf') as string | null,
  bookingHref: null as string | null,
};

/**
 * The intro loader's own slideshow (Part 3, standing requirement B):
 * what plays on the cobalt screen while it counts up, in order. Editing
 * which case study covers show there is just editing this list — never
 * Loader.tsx itself. Every frame is preloaded and decoded (img.decode())
 * before it's ever shown, so none of them can pop in half-loaded; a
 * frame with no `image` is a deliberate blank beat, not a missing one.
 * The last frame is always the portrait — Loader.tsx's own handover
 * animation flips it onto the hero photo, so changing which photo closes
 * the loader means changing the last entry here, nothing else.
 */
export interface LoaderFrame {
  /** Path under /public, or null for a deliberate blank beat. */
  image: string | null;
  alt: string;
  /** A second image composited on top (e.g. a disc label on its case). */
  overlayImage?: string | null;
  overlayAlt?: string;
}

export const loaderFrames: LoaderFrame[] = [
  { image: '/images/loader/01-nestwell.webp', alt: '' },
  { image: '/images/loader/02-race-day.webp', alt: '' },
  { image: '/images/loader/03-bible-match.webp', alt: '' },
  { image: '/images/loader/04-reporting.webp', alt: '' },
  { image: '/images/loader/05-relocation.webp', alt: '' },
  { image: '/images/loader/06-alphagaps.webp', alt: '' },
  { image: '/images/hero-face-square-400.webp', alt: 'Collins Nwaoyo' },
];

// Seed list for the "what I do" industry word reel — edit freely, any
// length. The sentence's own six words (and the reel's hidden
// screen-reader list) are drawn from this.
export const industries = [
  'fintech',
  'healthtech',
  'proptech',
  'mobility',
  'logistics',
  'energy',
  'betting',
  'compliance',
  'AI',
  'property',
  'dining',
  'e-commerce',
  'SaaS',
];
