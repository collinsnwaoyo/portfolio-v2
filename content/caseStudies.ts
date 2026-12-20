import { GRID_ORDER } from './clayCovers';

// Block-based case study content (build brief, 7 December). Replaces the
// old fixed CaseStudy/StubCaseStudy schema. Copy is the approved text from
// docs/copy/featured-four.md and docs/copy/rest-of-portfolio.md; block
// choice per case follows docs/copy/treatments.md. Each case picks the
// blocks that suit its story, in its own order — see
// components/CaseStudy/blocks/ and BlockRenderer.tsx for how each type
// renders, and app/work/[slug]/page.tsx for how a case becomes a page.

// A device chrome a screenshot renders inside — 'none' is a bare image.
export type Frame = 'browser' | 'phone' | 'none';

// A wired-in image: real pixel dimensions (from the delivered file),
// carried alongside the path so every <img> gets explicit width/height
// without a separate lookup table. See docs/CASE_IMAGES.md.
export interface ImageRef {
  src: string;
  width: number;
  height: number;
}

// Case pages sit on a 12-column grid (globals.css, .cg). A block is 'wide'
// (columns 4-12) by default; `full` stretches it across all twelve.
export interface BlockLayout {
  full?: boolean;
}

export interface OpenerBlock extends BlockLayout {
  type: 'opener';
  variant: 'statement' | 'number' | 'timeline' | 'triptych' | 'imageLed' | 'before' | 'motion';
  eyebrow?: string;
  /** A single figure, or a before/after pair rendered with an arrow
   *  between them (never a literal arrow character in the data itself —
   *  iOS renders that as emoji in running text). */
  bigFigure?: string | [string, string];
  events?: { time: string; label: string }[];
  panels?: { label: string; image?: ImageRef }[];
  image?: ImageRef;
  frame?: Frame;
  title: string;
  intro: string;
}
export interface MetaRowBlock extends BlockLayout {
  type: 'metaRow';
  items: { label: string; value: string }[];
}
export interface ProseBlock extends BlockLayout {
  type: 'prose';
  heading?: string;
  paragraphs: string[];
}
export interface PullQuoteBlock extends BlockLayout {
  type: 'pullQuote';
  text: string;
}
export interface StatRowBlock extends BlockLayout {
  type: 'statRow';
  stats: { value: string; label: string }[];
}
export interface EvolutionStripBlock extends BlockLayout {
  type: 'evolutionStrip';
  heading?: string;
  steps: { heading: string; body: string }[];
}
export interface TimelineBlock extends BlockLayout {
  type: 'timeline';
  heading?: string;
  events: { time: string; label: string }[];
}
export interface StepperBlock extends BlockLayout {
  type: 'stepper';
  heading?: string;
  steps: { heading: string; body: string; screen?: string; screenImage?: ImageRef }[];
  frame?: Frame;
  caption?: string;
}
export interface SplitBlock extends BlockLayout {
  type: 'split';
  heading?: string;
  left: { heading: string; body: string; image?: ImageRef; frame?: Frame };
  right: { heading: string; body: string; image?: ImageRef; frame?: Frame };
}
export interface ThreeColumnBlock extends BlockLayout {
  type: 'threeColumn';
  heading?: string;
  body?: string;
  columns: { heading: string; items: string[] }[];
}
export interface TableBlock extends BlockLayout {
  type: 'table';
  heading?: string;
  headers: string[];
  rows: string[][];
}
export interface CardsBlock extends BlockLayout {
  type: 'cards';
  heading?: string;
  items: { heading: string; body: string; image?: ImageRef; frame?: Frame }[];
}
export interface GalleryBlock extends BlockLayout {
  type: 'gallery';
  heading?: string;
  caption?: string;
  layout: 'masonry' | 'filmstrip' | 'fullBleed';
  count: number;
  images?: ImageRef[];
  frame?: Frame;
}
// The Stradha arrival timeline: one table on one night, two ways. The times,
// states and per-lane copy live in the component (they are the scenario's
// logic); the block carries only the words around it.
export interface ArrivalTimelineBlock extends BlockLayout {
  type: 'arrivalTimeline';
  heading?: string;
  body?: string;
  note?: string;
}
// A hand of cards that turn over to show their verse. Each card is a pair of
// images (`<imageDir>/<id>-front.webp`, `-back.webp`); the verse is live
// text laid over the back, in the card's own colour.
export interface FlipCardsBlock extends BlockLayout {
  type: 'flipCards';
  heading?: string;
  body?: string;
  note?: string;
  imageDir: string;
  cards: { id: string; reference: string; color: string; verse: string }[];
}
export interface BeforeAfterBlock extends BlockLayout {
  type: 'beforeAfter';
  caption?: string;
}
export interface TallScrollBlock extends BlockLayout {
  type: 'tallScroll';
  caption?: string;
  image?: ImageRef;
}
export interface SignatureBlock extends BlockLayout {
  type: 'signature';
  kind: 'questionReveal' | 'fiveSecondGlance' | 'mockupSystem' | 'voiceSequence' | 'threeAudience' | 'structureDiagram' | 'specimen';
  heading?: string;
  body?: string;
  items?: string[];
  steps?: { heading: string; body: string; screenImage?: ImageRef }[];
  image?: ImageRef;
  screens?: ImageRef[];
  frame?: Frame;
  caption?: string;
}
export interface MyRoleBlock extends BlockLayout {
  type: 'myRole';
  text: string;
  tools: string;
}
export interface ReflectionBlock extends BlockLayout {
  type: 'reflection';
  text: string;
}
// Real brand guidelines rendered as responsive HTML (swatches with name,
// token and hex; a type specimen set in the brand's own faces), built
// from the delivered palette/type-specimen screenshots' actual values —
// never a screenshot of those files, so it reads and wraps on a phone.
export interface BrandSpecimenTypeSample {
  label: string;
  meta: string;
  usage: string;
  sample: string;
  role: 'display' | 'body';
  /** A sample's own colour, where the brand's guidelines show one (e.g.
   *  an accent-coloured display variant) rather than the default ink. */
  color?: string;
}
export interface BrandSpecimenBlock extends BlockLayout {
  type: 'brandSpecimen';
  heading?: string;
  intro?: string;
  colorGroups: { heading: string; swatches: { name: string; token?: string; hex: string }[] }[];
  typeSamples: BrandSpecimenTypeSample[];
  /** Names the faces actually used below, and says plainly when one is a
   *  closest licensed match rather than the brand's own (unlicensed for
   *  web use) face. */
  fontNote: string;
  /** Looked up in BrandSpecimen/fonts.ts; picks the self-hosted display
   *  family. */
  displayFontKey: string;
  /** Looked up in BrandSpecimen/fonts.ts; set only when the brand's own
   *  body face is a genuine, licensed web font worth self-hosting in
   *  full. Omit to render body-role samples in the site's own global
   *  --font-body (Inter) instead of a second, near-identical face. */
  bodyFontKey?: string;
}

export type Block =
  | OpenerBlock
  | MetaRowBlock
  | ProseBlock
  | PullQuoteBlock
  | StatRowBlock
  | EvolutionStripBlock
  | TimelineBlock
  | StepperBlock
  | SplitBlock
  | ThreeColumnBlock
  | TableBlock
  | CardsBlock
  | GalleryBlock
  | ArrivalTimelineBlock
  | FlipCardsBlock
  | BeforeAfterBlock
  | TallScrollBlock
  | SignatureBlock
  | MyRoleBlock
  | ReflectionBlock
  | BrandSpecimenBlock;

export interface CaseStudy {
  slug: string;
  title: string;
  accent: string;
  /** Slug clipCaptions.ts has a clip under — only the 5 featured cases. */
  clipSlug?: string;
  blocks: Block[];
}

// ---------------------------------------------------------------------
// Nestwell
// ---------------------------------------------------------------------
const nestwell: CaseStudy = {
  slug: 'nestwell',
  title: 'Nestwell',
  accent: '#3F6B4F',
  clipSlug: 'nestwell',
  blocks: [
    {
      type: 'opener',
      variant: 'statement',
      title: 'A rent manager for my own co-living business, designed by me, then built and shipped with Claude Code.',
      intro: 'Four properties, each tenant on a different due day. I built Nestwell to tell me who owes what, before the day I would normally find out.',
    },
    {
      type: 'gallery',
      layout: 'filmstrip',
      count: 1,
      frame: 'browser',
      images: [{ src: '/images/case-studies/nestwell/dashboard.webp', width: 1440, height: 900 }],
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Product designer and builder' },
        { label: 'Stack', value: 'Next.js, Supabase, Vercel' },
        { label: 'Engineer', value: 'Claude Code' },
        { label: 'Status', value: 'Live' },
      ],
    },
    {
      type: 'prose',
      heading: 'Context',
      paragraphs: [
        'My business leases flats a year upfront, furnishes them and lets them out room by room, with power, internet and cleaning included. Four properties, eleven beds, and every tenant on a different due day, each with their own reminders and their own account of what they have paid.',
      ],
    },
    {
      type: 'evolutionStrip',
      heading: 'How it got here',
      steps: [
        {
          heading: 'The notebook',
          body: 'A payment would land, the receipt arrived on WhatsApp, and I checked it against my bank account and wrote it down. Then I worked out from the calendar when that tenant was next due, and had to remember to look again.',
        },
        {
          heading: 'The tracker',
          body: 'I built a tracker with Claude, first as an artifact, then running on my own machine. It showed who had paid and who was close to due. It was still a list I had to remember to open, and every reminder was a message I typed by hand.',
        },
        {
          heading: 'Nestwell',
          body: 'The system notices the due date before I do and has the reminder ready.',
        },
      ],
    },
    {
      type: 'prose',
      heading: 'Problem',
      paragraphs: [
        'The real cost was timing. I usually found out a payment was due the day before, or on the day itself, and most tenants had simply forgotten. Nobody reminded them early enough, so by the time I chased a payment, the follow-up was already late too.',
      ],
    },
    { type: 'pullQuote', text: 'Most tenants who paid late had simply forgotten. The reminder reached them after the day had passed.' },
    {
      type: 'prose',
      heading: 'The brief',
      paragraphs: [
        'An operator needs one answer every morning: who owes what, and what to do about it today. Rent is due on each tenant’s move-in day, with a three-day grace period, a late fee after that, and reminders before, on and after the due date. The design question was how to make the one thing that needed doing today impossible to miss.',
      ],
    },
    {
      type: 'cards',
      full: true,
      heading: 'Four decisions',
      items: [
        {
          heading: 'Statuses are computed, never stored',
          body: 'Paid, due soon, overdue and on notice are worked out from payments and dates every time, so they cannot drift. Every change writes to an append-only log, so there is always an audit trail.',
          image: { src: '/images/case-studies/nestwell/dashboard.webp', width: 1440, height: 900 },
          frame: 'browser',
        },
        {
          heading: 'The reminder is written; I press send',
          body: 'Reminders go out through WhatsApp click-to-chat links. The message is ready on the right day and I send it with one tap. The app only claims what it can know: ready, opened, sent. Never delivered or read.',
          image: { src: '/images/case-studies/nestwell/messages.webp', width: 1440, height: 900 },
          frame: 'browser',
        },
        {
          heading: 'People make the hard calls',
          body: 'The app flags a tenant for notice but never issues it on its own. That call stays mine.',
          image: { src: '/images/case-studies/nestwell/tenant-detail.webp', width: 1440, height: 900 },
          frame: 'browser',
        },
        {
          heading: 'Rent priced like a business',
          body: 'Rents come from a cost-plus model: the lease and agency fees, furnishing written off over three years, and the bills the business covers, priced for a 20% margin at 90% occupancy.',
          image: { src: '/images/case-studies/nestwell/properties.webp', width: 1440, height: 900 },
          frame: 'browser',
        },
      ],
    },
    {
      type: 'prose',
      heading: 'Build log',
      paragraphs: [
        'I worked the way I would with an engineering team, except the engineer was Claude Code: a spec first, a rules file it followed every session, a build log after every session, and every feature built, run, tested and committed before the next one started. My job was the decisions and the checking. Some of the most useful fixes came straight out of that checking: demo data that only told the right story on one date, tooltips clipped by their own cards, colours that failed contrast. The interface went through five directions before it settled on a calm, light system where colour only shows up when it means something.',
      ],
    },
    {
      type: 'timeline',
      heading: 'One tenant’s month',
      events: [
        { time: '−03 days', label: 'Reminder ready' },
        { time: '−03 days', label: 'Sent with a tap' },
        { time: '−02 days', label: 'Opened' },
        { time: 'Due day −1', label: 'Paid' },
        { time: 'Due day', label: 'Status turns green without me touching it' },
      ],
    },
    {
      type: 'prose',
      heading: 'Outcome',
      paragraphs: [
        'Tenants started paying earlier. The ones who had simply forgotten now pay before the due date, and I no longer find out the day rent is due. The product runs on a real database at a public link, with demo data that resets nightly so anyone can click through it. 79 automated tests cover the business rules, and every page scores 100 for accessibility.',
        'Most months now, the first I hear of rent is the payment landing.',
      ],
    },
    {
      type: 'reflection',
      text: 'I still confirm each payment by hand against my bank statement. The next step is connecting payments directly, so a transfer confirms itself and the record updates without me.',
    },
    {
      type: 'myRole',
      text: 'Owner, product designer and builder: product strategy, specification, data and business rules, interaction and visual design, QA and deployment. I run it every week.',
      tools: 'Claude Code, Figma, Next.js, Supabase, Vercel.',
    },
  ],
};

// ---------------------------------------------------------------------
// Liveable
// ---------------------------------------------------------------------
const liveable: CaseStudy = {
  slug: 'liveable',
  title: 'Liveable Lagos',
  accent: '#78B4CC',
  clipSlug: 'liveable',
  blocks: [
    {
      type: 'opener',
      variant: 'motion',
      title: 'A Lagos rental platform where the tenant moving out lists the flat and earns the agency fee.',
      intro: 'The flat passed down a chain of agents before a renter ever saw it, each one adding a fee. Liveable skipped the chain and paid the fee to the person who actually knew the place.',
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Co-founder and design lead' },
        { label: 'Years', value: '2020 to 2021' },
        { label: 'Sector', value: 'Real estate' },
        { label: 'Status', value: 'Beta, two Lagos neighbourhoods' },
      ],
    },
    {
      type: 'prose',
      heading: 'Context',
      paragraphs: [
        'Most Lagos landlords do not list their own flats. Some live far from the property, some live in the building, but nearly all hand the listing to an agent. That agent shares it with another, who shares it with more, until the same flat is listed by several agents at once and nobody can tell where the chain started.',
      ],
    },
    {
      type: 'prose',
      heading: 'Problem',
      paragraphs: [
        'A renter pays an agency fee just to be shown flats, often to more than one agent, and may still not find the right place. By the time a deal closes, agency, caution and other fees can reach thirty percent on top of the rent. The photos rarely help: dark, badly framed, and silent on what living there is actually like.',
      ],
    },
    { type: 'pullQuote', text: 'The person moving out knows the flat better than anyone in the chain.' },
    {
      type: 'prose',
      heading: 'Reframe',
      paragraphs: [
        'The outgoing tenant knows when the power drops, whether the water runs, and what the street is like at night. They often know the landlord too. They can give the most honest walkthrough anyone could. On Liveable they listed the flat themselves and earned a flat 10% agency fee, with the platform keeping a commission. One listing and one fee, from the person who had actually lived there.',
      ],
    },
    {
      type: 'prose',
      heading: 'Strategy',
      paragraphs: [
        'Listing had to be easy enough for someone in the middle of moving out. Guided steps took a tenant through the flat room by room, with photo guidance built in, so the pictures finally showed the place as it is.',
      ],
    },
    {
      type: 'tallScroll',
      image: { src: '/images/case-studies/liveable/landing-long.webp', width: 900, height: 2561 },
      caption: 'Sign-up, home and the tenant and renter landing pages, scrolling at reading pace.',
    },
    {
      type: 'statRow',
      stats: [
        { value: '300+', label: 'people signed up' },
        { value: 'Under half', label: 'the time to list, compared with listing through agents (in testing)' },
        { value: '2', label: 'Lagos neighbourhoods in the beta' },
        { value: 'Final stage', label: 'Y Combinator interview' },
      ],
    },
    {
      type: 'prose',
      heading: 'Outcome',
      paragraphs: [
        'Tenant-led listing became the model the whole platform was built on, and it took Liveable to the final interview stage at Y Combinator.',
        'The tenants moving out did the listing, and they were the ones who got paid for it.',
      ],
    },
    {
      type: 'myRole',
      text: 'Co-founder and design lead. I defined the product vision and UX strategy and designed the listing and renting experiences end to end.',
      tools: 'Figma.',
    },
  ],
};

// ---------------------------------------------------------------------
// AI Workbench
// ---------------------------------------------------------------------
const aiWorkbench: CaseStudy = {
  slug: 'ai-scoping-workbench',
  title: 'AI Workbench',
  accent: '#5B3FE0',
  clipSlug: 'ai-scoping-workbench',
  blocks: [
    {
      type: 'opener',
      variant: 'number',
      bigFigure: ['3–4 days', 'under 8 hours'],
      title: 'Every client call ended on the same question: how long, and who do we need? Answering it took three or four days.',
      intro: 'An internal scoping tool for the digital product agency I worked with. It reads everything a client has said and turns it into a breakdown of the work and an estimate for each discipline, built on numbers the agency already trusts.',
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Product designer' },
        { label: 'Sector', value: 'AI tools, internal' },
        { label: 'Team', value: 'Engineering lead and two senior consultants' },
        { label: 'Status', value: 'Agency standard process' },
      ],
    },
    {
      type: 'prose',
      heading: 'Context',
      paragraphs: [
        'Answering that question meant someone going back through briefs, documents, meeting notes and call recordings, working out what was actually being asked for, breaking it into pieces of work, and estimating each piece for design, engineering and delivery. It took days, and two consultants rarely landed on the same number.',
      ],
    },
    {
      type: 'prose',
      heading: 'Problem',
      paragraphs: [
        'The slow part was gathering and restructuring material the agency already had, and repeating estimates it had made many times before on similar projects. The weightings lived in people’s heads and old spreadsheets, and nothing brought them together at the moment a client was waiting for an answer.',
      ],
    },
    { type: 'pullQuote', text: 'An estimate is only as good as what it remembers. The workbench remembers every project we have scoped before.' },
    {
      type: 'threeColumn',
      heading: 'Three-column model',
      body: 'I mapped the scoping work across six recent projects and sorted every step into one of three columns.',
      columns: [
        {
          heading: 'Automated',
          items: [
            'Pulling together briefs, documents, transcripts and recordings',
            'Structuring the material into one format',
            'Matching against similar past projects',
          ],
        },
        {
          heading: 'AI-assisted, a person reviews',
          items: [
            'Synthesis of what the client is asking for',
            'Epics, features and stories, each with a certainty level',
            'Hours per discipline, using the agency’s own weightings',
          ],
        },
        {
          heading: 'Human only',
          items: ['Scope decisions and trade-offs', 'Priorities and phasing', 'The final estimate the client sees'],
        },
      ],
    },
    {
      type: 'stepper',
      heading: 'Six stages',
      caption: 'The weightings are the agency’s own. The AI applies them.',
      frame: 'browser',
      steps: [
        {
          heading: 'Intake',
          body: 'Client materials go in: briefs, documents, meeting transcripts and recordings.',
          screen: 'Project overview',
          screenImage: { src: '/images/case-studies/ai-scoping-workbench/step-intake.webp', width: 1571, height: 865 },
        },
        {
          heading: 'Synthesis',
          body: 'The AI reads all of it and drafts what the client actually needs, with a certainty level on each point.',
          screen: 'Analysis panel',
          screenImage: { src: '/images/case-studies/ai-scoping-workbench/step-synthesis.webp', width: 1571, height: 865 },
        },
        {
          heading: 'Review',
          body: 'A consultant challenges the draft and corrects it. Nothing moves on without this step.',
          screen: 'Business challenges with the AI panel',
          screenImage: { src: '/images/case-studies/ai-scoping-workbench/step-review.webp', width: 1571, height: 865 },
        },
        {
          heading: 'Breakdown',
          body: 'The work is split into epics, features and stories.',
          screen: 'Product requirements',
          screenImage: { src: '/images/case-studies/ai-scoping-workbench/step-breakdown.webp', width: 1571, height: 865 },
        },
        {
          heading: 'Estimate',
          body: 'Each piece is estimated by discipline, design, engineering and delivery, using weightings drawn from past projects, so the total shows who is needed and for how long.',
          screen: 'Estimation and budgeting',
          screenImage: { src: '/images/case-studies/ai-scoping-workbench/step-estimate.webp', width: 1571, height: 865 },
        },
        {
          heading: 'Publish',
          body: 'The scope and estimate go out for engineering planning, scheduling and the client proposal.',
          screen: 'Publish and export',
          screenImage: { src: '/images/case-studies/ai-scoping-workbench/step-publish.webp', width: 1571, height: 865 },
        },
      ],
    },
    {
      type: 'prose',
      heading: 'Interface principle',
      paragraphs: [
        'Every stage has a clear way in, one obvious action and a visible result. People joined a project at different points, so anyone opening it had to see at a glance where the scope stood and what came next.',
      ],
    },
    {
      type: 'prose',
      heading: 'Outcome',
      paragraphs: [
        'In the first month, the time from client brief to a draft scope fell from three or four days to under eight hours. Estimates became consistent from one consultant to the next, and the agency made the workbench its standard process for every new client engagement.',
        'Consultants still set the price. The workbench gives them the history and the arithmetic to set it the same afternoon.',
      ],
    },
    {
      type: 'myRole',
      text: 'Product designer across the workbench: workflow design, UX strategy, interaction design and prototyping. I worked with the agency’s engineering lead and two senior consultants.',
      tools: 'Figma, FigJam.',
    },
  ],
};

// ---------------------------------------------------------------------
// Stradha
// ---------------------------------------------------------------------
const stradha: CaseStudy = {
  slug: 'stradha',
  title: 'Stradha',
  accent: '#1F5C45',
  clipSlug: 'stradha',
  blocks: [
    {
      type: 'opener',
      variant: 'timeline',
      events: [
        { time: '7:30', label: 'Table booked' },
        { time: '7:48', label: 'Guest walks in' },
        { time: '7:49', label: 'The kitchen starts guessing' },
      ],
      title: 'By the time a guest sits down, the kitchen should already know what they want.',
      intro: 'Stradha is a two-sided app: the guest orders by voice before they leave home, and the restaurant sees exactly when to start cooking.',
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Lead product designer' },
        { label: 'Team', value: 'A product manager and a junior designer' },
        { label: 'Sector', value: 'Food tech, AI' },
        { label: 'Surfaces', value: 'Guest app and restaurant admin' },
        { label: 'Status', value: 'In development' },
      ],
    },
    {
      type: 'prose',
      heading: 'Problem',
      paragraphs: [
        'Booking a table is easy. Everything between the booking and the first plate is where the evening goes wrong. The guest arrives late, the kitchen guessed when to start, and the food either waits under a heat lamp or gets rushed in the last two minutes. The guest waits, the kitchen scrambles, and the restaurant loses table time it never gets back.',
      ],
    },
    {
      type: 'arrivalTimeline',
      heading: 'The same table, two ways',
      body: 'The same table on the same night. Without Stradha, the kitchen hears about the order once the guest has sat down. With it, the order is in 30 minutes ahead and the kitchen starts cooking when the guest is 10 minutes away.',
      note: 'Waits without pre-ordering are 25 minutes on a quiet night and 40 at peak. The 5-minute wait with Stradha is a design target, since the product is still in development.',
    },
    {
      type: 'prose',
      heading: 'Discovery',
      paragraphs: [
        'Before designing anything, I wrote interview guides for the founder to run with restaurant owners and managers. The sessions were informal: structured enough to show patterns, loose enough to follow a good tangent. I used GPT to cluster the transcripts and pull out repeated friction. Two weeks of manual synthesis took three days.',
      ],
    },
    {
      type: 'table',
      heading: 'Findings',
      headers: ['Finding', 'What it meant'],
      rows: [
        ['Kitchens start from zero', 'No signal lets a kitchen begin before the guest sits down'],
        ['No-shows create dead time', 'Staff hold a table and food for a call that often never comes'],
        ['Allergies arrive at the table', 'The kitchen adapts on the fly, and the risk is constant'],
        ['Guests do too much', 'Browse, flag, choose, wait: every step adds friction'],
      ],
    },
    { type: 'pullQuote', text: 'The guest should feel the order was handled before they reached the door.' },
    {
      type: 'signature',
      kind: 'voiceSequence',
      heading: 'One order, by voice',
      caption: 'Voice is the main path. Every answer also appears on screen, so the guest can check what the AI heard.',
      frame: 'phone',
      steps: [
        {
          heading: '“I am craving coffee.”',
          body: 'The AI asks about dietary needs before showing anything.',
          screenImage: { src: '/images/case-studies/stradha/voice-1.webp', width: 375, height: 812 },
        },
        {
          heading: 'A nut allergy is noted.',
          body: 'Options nearby, already filtered, arrive as cards.',
          screenImage: { src: '/images/case-studies/stradha/voice-2.webp', width: 375, height: 812 },
        },
        {
          heading: 'A pastry is suggested.',
          body: 'The order and total are confirmed on screen.',
          screenImage: { src: '/images/case-studies/stradha/voice-3.webp', width: 375, height: 812 },
        },
        {
          heading: 'Arrival time.',
          body: 'The guest says when they will arrive. “We will notify the restaurant 10 minutes before you arrive, so your food is freshly prepared.”',
          screenImage: { src: '/images/case-studies/stradha/voice-4.webp', width: 375, height: 812 },
        },
      ],
    },
    {
      type: 'prose',
      heading: 'Three ways to order',
      paragraphs: [
        'Voice works in the car. Tapping works somewhere quiet. Chat works in a meeting. All three lead to the same confirmed order, and the guest can switch between them at any step. Early versions treated voice as a layer on top of a tap-based flow, which created two paths that split and rejoined in ways that confused people in testing. Rebuilding around voice as the main path, with chat and tap as fallbacks at every step, removed the confusion.',
      ],
    },
    {
      type: 'prose',
      heading: 'Dietary needs as infrastructure',
      paragraphs: [
        'Allergies and preferences live in the guest’s profile and load into the AI the moment the app opens. Every suggestion is already safe, so the guest never sees something they cannot eat.',
      ],
    },
    {
      type: 'split',
      heading: 'Guest and restaurant',
      left: {
        heading: 'Guest app',
        body: 'Voice, chat and tap ordering for delivery, pickup and dine-in, with allergies and preferences already loaded.',
        image: { src: '/images/case-studies/stradha/guest.webp', width: 375, height: 812 },
        frame: 'phone',
      },
      right: {
        heading: 'Restaurant side',
        body: 'The kitchen does not track anyone. It works from the arrival time the guest gives. Orders arrive grouped by pickup, delivery and dine-in, staff are reminded when it is time to start preparing a scheduled order, and the team is alerted when a guest arrives to collect. Owners also get their own assistant: they can ask Stradha AI about their customer segments, cancellations or preparation times in plain language.',
        image: { src: '/images/case-studies/stradha/restaurant.webp', width: 1100, height: 783 },
        frame: 'browser',
      },
    },
    {
      type: 'gallery',
      full: true,
      layout: 'fullBleed',
      count: 1,
      frame: 'none',
      images: [{ src: '/images/case-studies/stradha/wireframe-flow.webp', width: 6000, height: 1176 }],
      caption: 'The whole flow mapped before any visual design.',
    },
    {
      type: 'prose',
      heading: 'Where it stands',
      paragraphs: [
        'Stradha is still in development, so there are no launch numbers to report. The goal it is being built and tested against is simple to state: a guest sits down and the food is already on its way.',
        'The idea that held through every version came from the first interviews: restaurants wanted to know what the guest would order, and when they would walk in.',
      ],
    },
    {
      type: 'myRole',
      text: 'Lead product designer, working with the founder and a product manager, and leading a junior designer. I shaped what the product does as much as how it looks: I wrote the research guides, synthesised the findings, set the design direction, and owned the guest app (voice, chat and tap ordering for delivery, pickup and dine-in) and the restaurant admin end to end, reviewing and directing the junior designer’s work along the way.',
      tools: 'Figma, ChatGPT.',
    },
  ],
};

// ---------------------------------------------------------------------
// Design System
// ---------------------------------------------------------------------
const designSystem: CaseStudy = {
  slug: 'design-system',
  title: 'Multi-brand design system',
  accent: '#8A8F98',
  clipSlug: 'design-system',
  blocks: [
    {
      type: 'opener',
      variant: 'imageLed',
      frame: 'none',
      image: { src: '/images/case-studies/design-system/specimen.webp', width: 860, height: 561 },
      title: 'A token-based design system that lets each new client product start from parts we already trust.',
      intro: 'Three client products, one structure underneath. Each product switches on its own brand and inherits the tables, forms and charts already built below it.',
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Design lead on the system' },
        { label: 'Products', value: '3 client products' },
        { label: 'Sector', value: 'SaaS, financial reporting and admin tools' },
        { label: 'Built in', value: 'Figma variables, Tokens Studio and CSS custom properties' },
      ],
    },
    {
      type: 'prose',
      heading: 'Context',
      paragraphs: [
        'The agency kept building products that looked nothing alike and were made of the same things: financial reporting tables, rows and columns, admin screens, and configuration for different user roles. Each new project either started from scratch, or imported an existing design system and spent its early weeks bending colours and components to the client’s brand guidelines.',
      ],
    },
    {
      type: 'prose',
      heading: 'Problem',
      paragraphs: [
        'Neither route kept what we had already learned. Starting over threw away patterns that had been tested on real products. Retheming someone else’s system meant working around decisions that were never made for our kind of work. We needed one structure that could carry many brands without rebuilding for each.',
      ],
    },
    { type: 'pullQuote', text: 'The system lives in the tokens. The components are only the part you can see.' },
    {
      type: 'signature',
      kind: 'structureDiagram',
      heading: 'The structure: four layers',
      body: 'Click a layer to see what it controls.',
      steps: [
        { heading: 'Primitives', body: 'Every colour, type size, spacing step and radius, named for what it is (blue-500). Every colour was checked for contrast here, before any brand could use it.' },
        { heading: 'Brand', body: 'This layer holds every brand at once. Each brand is a variant that maps the same token names onto its own primitives, so a component asking for the primary action colour gets the right one for whichever brand is switched on.' },
        { heading: 'Responsive', body: 'Spacing and type that adjust for desktop, tablet and mobile, and for compact or comfortable density, without touching the component.' },
        { heading: 'Component', body: 'Tokens scoped to one component, like the primary button’s background. They point up the chain to the brand layer, so the button never needs to know which brand it is in.' },
      ],
    },
    {
      type: 'prose',
      heading: 'From Figma to code',
      paragraphs: [
        'I built the tokens as Figma variables and modes, then imported them into Tokens Studio, which turned them into structured JSON. From there they were pushed to the engineering team’s repository, where the engineer I worked with picked them up and turned them into code. My side ended at that push, and I never saw how the build looked on his end. What we did check together was the result: a Figma variable and its CSS variable had to produce the same thing on screen.',
      ],
    },
    {
      type: 'prose',
      heading: 'Contrast came first',
      paragraphs: [
        'Before a colour went into the primitives, we ran it through a contrast sheet and a checking plugin. Only colours that passed were tokenised, so by the time a brand picked its colours, the accessible combinations were already settled. Adding a new brand meant running its palette through the same check first.',
      ],
    },
    {
      type: 'signature',
      kind: 'specimen',
      heading: 'Try it',
      body: 'A small dashboard built from the same four layers. Switch the brand, light or dark mode, density and screen size. Click any element to see the chain of tokens behind it.',
    },
    {
      type: 'prose',
      heading: 'Outcome',
      paragraphs: [
        'The system was built to carry three client products, and two were running on it when I left, each with its own brand variant on the same structure. New client projects stopped starting from zero, and the effort went into what made each product different. One of the engineers said switching a brand had turned into a configuration job.',
      ],
    },
    {
      type: 'reflection',
      text: 'Documentation came last. We built the system, then wrote it up at the end, so the documents recorded what each layer was and left out why we built it that way. I am writing this case study from memory, which says it all. Next time the reasons get written down while the decisions are being made.',
    },
    {
      type: 'myRole',
      text: 'I led the system: the token architecture across all four layers, the brand variants, the contrast checks and the component library in Figma. I worked with engineering to carry it into code through Tokens Studio.',
      tools: 'Figma (variables and modes), Tokens Studio, a contrast checking plugin, CSS custom properties.',
    },
  ],
};

// ---------------------------------------------------------------------
// Race day
// ---------------------------------------------------------------------
const raceDay: CaseStudy = {
  slug: 'race-day-companion',
  title: 'Race day companion app',
  accent: '#E8613C',
  blocks: [
    {
      type: 'opener',
      variant: 'triptych',
      frame: 'phone',
      panels: [
        { label: 'Before', image: { src: '/images/case-studies/race-day-companion/before.webp', width: 428, height: 926 } },
        { label: 'During', image: { src: '/images/case-studies/race-day-companion/during.webp', width: 428, height: 926 } },
        { label: 'After', image: { src: '/images/case-studies/race-day-companion/after.webp', width: 428, height: 926 } },
      ],
      title: 'A race day app built for the minutes between races, when people actually look at their phones.',
      intro: 'Built for a major UK horse racing organisation. Every screen earns its place only in the gap between one race and the next.',
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Product designer' },
        { label: 'Sector', value: 'Sport and live events' },
        { label: 'Team', value: 'Development team of three' },
      ],
    },
    {
      type: 'prose',
      heading: 'Context',
      paragraphs: [
        'The organisation runs race meetings across several courses. The events were well attended and the operation was strong. The digital side was scattered: tickets on one platform, results on another, updates on social media, nothing joined up.',
      ],
    },
    {
      type: 'prose',
      heading: 'Problem',
      paragraphs: [
        'The first instinct was an app that "enhanced" race day. Early research pushed back. Race day is loud, live and physical, and it already works. The moments where digital could help (planning before, the gaps between races, the evening after) were underserved, while the moments that needed nothing were being over-designed.',
      ],
    },
    { type: 'pullQuote', text: 'Design for the moments when attention is free, and leave the racing alone.' },
    {
      type: 'prose',
      heading: 'Strategy',
      paragraphs: [
        'I mapped the whole day into three phases. Before: tickets, the schedule, parking and getting there. During: results and standings between races. After: full results, highlights and the next meeting. A screen only earned its place where attention was naturally available.',
      ],
    },
    {
      type: 'signature',
      kind: 'fiveSecondGlance',
      heading: 'The five-second glance',
      body: 'During racing, people’s eyes are on the horses. Updates were timed to the natural pauses, between races or just after a finish, and every screen in that gap had to be read in under five seconds with no sustained attention.',
      image: { src: '/images/case-studies/race-day-companion/during.webp', width: 428, height: 926 },
      caption: 'Results and standings between races, read in under five seconds. Tap to replay.',
    },
    {
      type: 'prose',
      heading: 'Outcome',
      paragraphs: [
        'The product launched as a light web app with no install, in three modes (before, live, after), and became the organisation’s main channel for race day communication.',
        'Every release after that kept the same rule: the app gets the minutes between races, and the racing keeps the rest.',
      ],
    },
    {
      type: 'reflection',
      text: 'The before phase was under-invested. Parking and finding your way around a course are anxious moments for first-time racegoers, and we treated them as logistics. A more considered welcome for first-timers would have added real value.',
    },
    {
      type: 'myRole',
      text: 'Product designer: UX strategy, journey mapping, interaction design and prototyping, working with a development team of three.',
      tools: 'Figma.',
    },
  ],
};

// ---------------------------------------------------------------------
// Employee relocation
// ---------------------------------------------------------------------
const relocation: CaseStudy = {
  slug: 'employee-relocation',
  title: 'Employee relocation platform',
  accent: '#5B4FC4',
  blocks: [
    {
      type: 'opener',
      variant: 'statement',
      title: 'One platform with two sides: a guided journey for the person moving, and one view of every case for the team moving them.',
      intro: 'Housing, travel, documents, schools: all of it used to live in spreadsheets, email threads and phone calls. Everyone could see their own small piece of the move, and nobody could see the whole of it.',
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Product designer' },
        { label: 'Sector', value: 'Enterprise, HR and mobility' },
        { label: 'Surfaces', value: 'Employee app and operations platform' },
      ],
    },
    {
      type: 'prose',
      heading: 'Context',
      paragraphs: [
        'A relocation company moved employees between cities and countries for enterprise clients: housing, travel, legal documents, school search, settling in, and support afterwards. All of it ran on spreadsheets, email threads and phone calls.',
      ],
    },
    {
      type: 'prose',
      heading: 'Problem',
      paragraphs: [
        'The information existed and the tasks were defined. Nothing connected them. The employee could not see where they were in the process or what came next. The operations team had no single view of every active move, or of which ones needed attention. The gaps were being filled by people chasing updates when they should have been making judgements.',
      ],
    },
    { type: 'pullQuote', text: 'The work was already defined. What was missing was a visible line from one step to the next.' },
    {
      type: 'split',
      heading: 'Two surfaces, one case',
      left: { heading: 'Employee', body: 'Sees their own move at every stage.' },
      right: { heading: 'Coordinator', body: 'Sees the same move, and every other case, at the same moment.' },
    },
    {
      type: 'stepper',
      heading: 'Five phases',
      steps: [
        { heading: 'Before the move', body: 'Documents and eligibility.' },
        { heading: 'Travel', body: 'Flights and accommodation confirmed.' },
        { heading: 'Arrival', body: 'Orientation and local setup.' },
        { heading: 'Settling in', body: 'School, banking and registration.' },
        { heading: 'Ongoing support', body: 'Open-ended help whenever it is needed.' },
      ],
    },
    {
      type: 'prose',
      heading: 'Core features',
      paragraphs: [
        'One itinerary pulled every confirmed commitment into a single timeline, with no duplicate entry for the team. Housing offered a vetted shortlist the employee could mark up, with the team seeing their preferences as they made them. Messaging moved the employee and their coordinator out of email and into one thread that travelled with the case. The operations platform tracked every case, sent reminders for actions due, and flagged the cases that needed a person.',
      ],
    },
    {
      type: 'gallery',
      layout: 'filmstrip',
      count: 2,
      frame: 'browser',
      images: [
        { src: '/images/case-studies/employee-relocation/assignment-detail.webp', width: 1440, height: 891 },
        { src: '/images/case-studies/employee-relocation/assignments-list.webp', width: 1254, height: 669 },
      ],
      caption: 'Every active case, and the detail view behind it.',
    },
    {
      type: 'prose',
      heading: 'Outcome',
      paragraphs: [
        'The operations team finally had one place to see every move without asking for it, and employees could see their own move from the first document to the last appointment.',
        'Every screen answered the same question for whoever was looking at it: what happens next.',
      ],
    },
    {
      type: 'myRole',
      text: 'Product designer across both surfaces: journey design, information architecture, interaction design and prototyping.',
      tools: 'Figma.',
    },
  ],
};

// ---------------------------------------------------------------------
// Reporting system
// ---------------------------------------------------------------------
const reportingSystem: CaseStudy = {
  slug: 'reporting-system',
  title: 'Project reporting system',
  accent: '#3D4B66',
  blocks: [
    {
      type: 'opener',
      variant: 'statement',
      title: 'Finance read the numbers one way, data another, product a third. Nobody was wrong.',
      intro: 'I was hired to redesign the interface. The redesign that mattered most happened in the room, before anyone touched a screen.',
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Product designer' },
        { label: 'Sector', value: 'Power systems' },
        { label: 'Team', value: 'Cross-functional team of eight' },
      ],
    },
    {
      type: 'prose',
      heading: 'Context',
      paragraphs: [
        'The company had built up its reporting over years. Finance, data and product teams all used the same system and asked different questions of it. Reports were being produced. Nobody agreed on what they meant.',
      ],
    },
    {
      type: 'prose',
      heading: 'Problem',
      paragraphs: [
        'About a week of conversations showed where the problem sat. Finance wanted variance against budget. Data wanted pipeline accuracy. Product wanted engagement signals. All three were valid, and none of them matched. A new interface alone could not fix a disagreement that deep.',
      ],
    },
    {
      type: 'gallery',
      layout: 'filmstrip',
      count: 1,
      frame: 'none',
      images: [{ src: '/images/case-studies/reporting-system/before-spreadsheets.webp', width: 1600, height: 802 }],
      caption: 'The reports before: one spreadsheet per question.',
    },
    { type: 'pullQuote', text: 'Before anyone touched a screen, the teams had to agree on what a good week looked like.' },
    {
      type: 'signature',
      kind: 'questionReveal',
      heading: '“What does a good week look like?”',
      items: [
        'Finance: on plan, with a clean reforecast.',
        'Data: every pipeline source accurate.',
        'Product: activation trending up.',
        'Data, again: no anomalies to chase.',
        'Finance, again: no surprise variance.',
        'Product, again: retention holding.',
      ],
    },
    {
      type: 'prose',
      heading: 'Discovery',
      paragraphs: [
        'Structured interviews across all three teams showed where people agreed and where they did not. The data already in the system covered plenty of overlap between the three views. Nothing was missing. Nobody had agreed what to show first, or why.',
      ],
    },
    {
      type: 'prose',
      heading: 'System mapping',
      paragraphs: [
        'A service map of the whole reporting system (where data came from, where it was interpreted, where decisions were made) showed the same numbers being read four different ways before they reached anyone who could act on them.',
      ],
    },
    {
      type: 'table',
      heading: 'Decision framework',
      headers: ['Report', 'Who needs it', 'Decision it enables', 'Minimum data'],
      rows: [
        ['Budget variance', 'Finance', 'Whether the business is on plan, and where to reforecast', 'Actuals against budget by period, with the projection'],
        ['Pipeline health', 'Data', 'Whether the numbers can be trusted, and which source to fix first', 'Pipeline accuracy and anomalies by source'],
        ['Activation and retention', 'Product', 'Which features and journeys to invest in next', 'Activation and retention signals by user group'],
      ],
    },
    {
      type: 'gallery',
      layout: 'filmstrip',
      count: 2,
      frame: 'browser',
      images: [
        { src: '/images/case-studies/reporting-system/after-reports.webp', width: 1400, height: 872 },
        { src: '/images/case-studies/reporting-system/reports-list.webp', width: 1440, height: 896 },
      ],
      caption: 'The new reports screen, team by team.',
    },
    {
      type: 'prose',
      heading: 'Solution',
      paragraphs: [
        'Three views built on the same data, each scoped to a team: finance on variance and projection, data on pipeline health and anomalies, product on activation and retention. A glossary sat inside the interface, defining every term at the point of use, so the definition always travelled with the number.',
      ],
    },
    {
      type: 'prose',
      heading: 'Outcome',
      paragraphs: [
        'Reporting tools are often treated as infrastructure: necessary and unloved. This one got used. The moment I knew it worked was a meeting where a team quoted the framework to settle what a metric meant.',
      ],
    },
    {
      type: 'myRole',
      text: 'Product designer: research, UX strategy, interaction design and prototyping, in a cross-functional team of eight.',
      tools: 'Figma, FigJam.',
    },
  ],
};

// ---------------------------------------------------------------------
// Bible Match
// ---------------------------------------------------------------------
const bibleMatch: CaseStudy = {
  slug: 'bible-match',
  title: 'Bible Match',
  accent: '#1E5BB8',
  blocks: [
    {
      type: 'opener',
      variant: 'imageLed',
      frame: 'none',
      image: { src: '/images/case-studies/bible-match/characters.webp', width: 1400, height: 1120 },
      title: 'A card game about scripture that parents loved watching their kids play.',
      intro: 'I designed the characters, the brand and every print file for a faith-based card game for children aged 6 to 12.',
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Brand designer and illustrator, solo' },
        { label: 'Sector', value: 'Children’s education' },
        { label: 'Format', value: 'Card game, activity book and packaging' },
      ],
    },
    {
      type: 'prose',
      heading: 'Context',
      paragraphs: [
        'The game mechanic was already designed. Everything visual had to be built from nothing: the characters, the identity, and the print-ready files for a full launch.',
      ],
    },
    {
      type: 'flipCards',
      full: true,
      heading: 'Tap a card to turn it over.',
      body: 'Eight of the 60 cards, two from each colour. The reference is on the front, held up by one of the children, and the verse is on the back in the same colour. Tap again to turn it back.',
      note: 'Artwork from the Bible Match 1 print file.',
      imageDir: '/images/case-studies/bible-match/cards',
      cards: [
        { id: 'isa818', reference: 'Isaiah 8:18', color: '#3B68A9', verse: 'I am for signs and wonders' },
        { id: 'mrk923', reference: 'Mark 9:23', color: '#D9B21C', verse: 'Anything is possible if a person believes' },
        { id: 'rom1017', reference: 'Romans 10:17', color: '#BA1E36', verse: 'Faith comes by hearing and hearing by the Word of God' },
        { id: 'heb138', reference: 'Hebrews 13:8', color: '#3FA64A', verse: 'Jesus Christ is the same yesterday, today and forever' },
        { id: 'php413', reference: 'Philippians 4:13', color: '#3B68A9', verse: 'I can do all things through Christ who strengthens me' },
        { id: 'psa11824', reference: 'Psalm 118:24', color: '#D9B21C', verse: 'This is the day that the Lord has made; let us rejoice and be glad in it' },
        { id: 'jhn832', reference: 'John 8:32', color: '#BA1E36', verse: 'You shall know the truth and the truth shall set you free' },
        { id: 'psa10720', reference: 'Psalm 107:20', color: '#3FA64A', verse: 'He sent His Word and healed them; and delivered them from their destructions' },
      ],
    },
    {
      type: 'prose',
      heading: 'Problem',
      paragraphs: [
        'Faith content for children usually fails on one side or the other: either too solemn, so kids lose interest, or too casual, so parents stop trusting it. Bible Match needed to read as a real game, competitive and lively, while still carrying its subject with care.',
      ],
    },
    { type: 'pullQuote', text: 'The design had to carry the weight of the message without making the message feel heavy.' },
    {
      type: 'prose',
      heading: 'Approach',
      paragraphs: [
        'I started with the characters before the logo. If the characters were right, loveable and clearly different from each other, everything else would have something to hold on to. Six characters, each with its own personality and way of playing, drawing on contemporary illustration and African visual language.',
      ],
    },
    {
      type: 'prose',
      heading: 'Brand',
      paragraphs: [
        'A wordmark with rounded, friendly letterforms, playful enough for a six-year-old and still easy for a parent to pick off a shelf. Four primary colours across the set, with rules for how they combine, built to work in print and on screen.',
      ],
    },
    {
      type: 'gallery',
      full: true,
      layout: 'filmstrip',
      count: 4,
      frame: 'none',
      heading: 'The finished product',
      images: [
        { src: '/images/case-studies/bible-match/product-1.webp', width: 1400, height: 933 },
        { src: '/images/case-studies/bible-match/product-2.webp', width: 1400, height: 933 },
        { src: '/images/case-studies/bible-match/product-3.webp', width: 1000, height: 1000 },
        { src: '/images/case-studies/bible-match/product-4.webp', width: 1000, height: 1000 },
      ],
      caption: 'Card stacks on a table, cards in the air, and both packs.',
    },
    {
      type: 'statRow',
      stats: [
        { value: '500', label: 'units in the first run' },
        { value: 'Month 3', label: 'reprint needed' },
        { value: '20,000', label: 'units produced while I managed production' },
        { value: '100,000', label: 'lifetime production across both editions' },
      ],
    },
    {
      type: 'prose',
      heading: 'Outcome',
      paragraphs: [
        'The first run of 500 ran out fast enough to need a reprint by the third month. Around 20,000 units were produced while I managed production, and lifetime production with the overseas print supplier has reached about 100,000. The first deck did well enough to earn a second, so I designed Bible Match 2 on the back of it, and about 5,000 of those 20,000 units were the new edition. The characters have since been carried into digital use.',
      ],
    },
    {
      type: 'myRole',
      text: 'Brand designer and illustrator, solo creative lead: character design, brand identity, the illustration system and print production.',
      tools: 'Adobe Illustrator, Photoshop.',
    },
  ],
};

// ---------------------------------------------------------------------
// AlphaGaps
// ---------------------------------------------------------------------
const alphagaps: CaseStudy = {
  slug: 'alphagaps',
  title: 'AlphaGaps',
  accent: '#D7264A',
  blocks: [
    {
      type: 'opener',
      variant: 'imageLed',
      frame: 'browser',
      image: { src: '/images/case-studies/alphagaps/homepage-browser.webp', width: 902, height: 394 },
      title: 'A brand and website for a venture platform backing early-stage founders across Africa.',
      intro: 'AlphaGaps already had capital, mentorship and operational support to offer. None of it came through clearly on the site founders actually visited.',
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Brand and product designer' },
        { label: 'Sector', value: 'Venture capital' },
        { label: 'Live', value: 'alphagaps.com' },
      ],
    },
    {
      type: 'prose',
      heading: 'Problem',
      paragraphs: [
        'The product existed and worked. Its website listed what it offered (funding, network, support) without saying why any of it mattered or who it was for. Founders visiting did not feel seen, and investors visiting did not feel confident either.',
      ],
    },
    { type: 'pullQuote', text: 'Everything a founder needed was already on the site. It came in the wrong order.' },
    {
      type: 'prose',
      heading: 'Strategy',
      paragraphs: [
        'We began with positioning workshops run as business conversations. Who are we competing with? Where do we win? What do the founders we have backed say about us when we are not in the room? Those answers became the story, and the story became the brief for everything visual.',
      ],
    },
    {
      type: 'gallery',
      full: true,
      layout: 'fullBleed',
      count: 1,
      frame: 'none',
      images: [{ src: '/images/case-studies/alphagaps/strategy.webp', width: 1440, height: 514 }],
      caption: 'The three positioning principles the workshops produced.',
    },
    {
      type: 'prose',
      heading: 'Identity',
      paragraphs: [
        'It had to feel rigorous and current, and clearly African in origin. A display face with structural confidence, balanced by a plain, working body face. Colour built for contrast: a vivid violet and teal against near-black and off-white.',
      ],
    },
    {
      type: 'brandSpecimen',
      heading: 'The brand',
      intro: 'The palette and typefaces the identity actually specifies.',
      colorGroups: [
        {
          heading: 'Palette',
          swatches: [
            { name: 'Violet', hex: '#9747FF' },
            { name: 'Teal', hex: '#08FFDB' },
            { name: 'Off-white', hex: '#F7F7F7' },
            { name: 'Ink', hex: '#141414' },
          ],
        },
      ],
      typeSamples: [
        { label: 'Display', meta: 'Manrope, weight 800', usage: 'Hero and section headings', sample: 'Building for founders', role: 'display' },
        {
          label: 'Body',
          meta: 'Public Sans, regular 400',
          usage: 'General content text',
          sample: 'A venture platform backing early-stage founders across Africa, with capital, mentorship and operational support.',
          role: 'body',
        },
      ],
      fontNote: 'Both typefaces are the brand’s own, used as delivered and self-hosted in full: Manrope for display, Public Sans for body text.',
      displayFontKey: 'manrope',
      bodyFontKey: 'publicSans',
    },
    {
      type: 'signature',
      kind: 'threeAudience',
      heading: 'Three audiences, three doors',
      items: ['Founders discovering the platform', 'Founders already in the programme', 'Investors weighing the portfolio'],
      body: 'The homepage speaks to the founder first, then opens clear doors for the others.',
    },
    {
      type: 'gallery',
      layout: 'masonry',
      count: 4,
      frame: 'none',
      images: [
        { src: '/images/case-studies/alphagaps/homepage.webp', width: 595, height: 1400 },
        { src: '/images/case-studies/alphagaps/inner-page.webp', width: 1400, height: 1331 },
        { src: '/images/case-studies/alphagaps/identity.webp', width: 887, height: 1400 },
        { src: '/images/case-studies/alphagaps/mobile.webp', width: 640, height: 853 },
      ],
      caption: 'Homepage, inner pages and the identity applied to pitch decks and event material.',
    },
    {
      type: 'prose',
      heading: 'Outcome',
      paragraphs: [
        'The new site launched at alphagaps.com. In the months after, the enquiries that came in were better aimed: fewer mismatched applications, more founders and capital partners ready for a real conversation. The identity now runs across pitch decks, programme material and events.',
      ],
    },
    {
      type: 'myRole',
      text: 'Brand and product designer: positioning workshops, identity, information architecture and web design.',
      tools: 'Figma, Adobe Illustrator.',
    },
  ],
};

// ---------------------------------------------------------------------
// Agency rebrand
// ---------------------------------------------------------------------
const agencyRebrand: CaseStudy = {
  slug: 'agency-rebrand',
  title: 'Consultancy rebrand',
  accent: '#8C9EF5',
  blocks: [
    {
      type: 'opener',
      variant: 'statement',
      title: 'A full rebuild of Steer73’s identity, ahead of its move into AI-led work.',
      intro: 'Five pitches, four comments about the old logo before anyone saw the work. That was the brief for starting over.',
    },
    {
      type: 'metaRow',
      items: [
        { label: 'Role', value: 'Brand designer' },
        { label: 'Sector', value: 'Consultancy' },
        { label: 'Deliverables', value: 'Identity, type system, mockup system, guidelines' },
      ],
    },
    {
      type: 'prose',
      heading: 'Challenge',
      paragraphs: [
        'Steer73 had seven years of strong delivery behind it, and an identity that had not kept up: a generic wordmark, stock imagery and no system. As it moved into AI-led transformation, the brand was working against it in new business conversations.',
      ],
    },
    {
      type: 'prose',
      heading: 'Discovery',
      paragraphs: [
        'We checked the brand against five recent pitches. In four, the prospective client commented on it before Steer73 had presented any work, and not kindly. So the brief grew from a refresh into a rebuild, grounded in what Steer73 actually did and where it was going.',
      ],
    },
    { type: 'pullQuote', text: 'The brand had to hold up in the first five minutes of a pitch, before anyone saw the work.' },
    {
      type: 'prose',
      heading: 'Type',
      paragraphs: [
        'A geometric sans for display, with the structure to carry a forward-looking character, paired with a humanist face for long reading: proposals, reports and case studies.',
      ],
    },
    {
      type: 'prose',
      heading: 'Colour',
      paragraphs: ['Built for contrast. A near-black base, one high-chroma accent used sparingly, and a structured range of neutrals doing the supporting work.'],
    },
    {
      type: 'brandSpecimen',
      heading: 'The guidelines',
      intro: 'The palette and type scale the guidelines actually specify.',
      colorGroups: [
        {
          heading: 'Brand',
          swatches: [
            { name: 'Primary', token: '--color-brand-primary', hex: '#AABCFF' },
            { name: 'Secondary', token: '--color-brand-secondary', hex: '#8AAEE8' },
            { name: 'Light tint', token: '--color-brand-light', hex: '#D6E0FF' },
          ],
        },
        {
          heading: 'Neutrals',
          swatches: [
            { name: 'White', token: '--color-neutral-0', hex: '#FFFFFF' },
            { name: 'Surface', token: '--color-neutral-50', hex: '#F8F9FA' },
            { name: 'Border', token: '--color-neutral-200', hex: '#E2E4E9' },
            { name: 'Muted', token: '--color-neutral-400', hex: '#9CA3AF' },
            { name: 'Subtle', token: '--color-neutral-600', hex: '#4B5563' },
            { name: 'Ink', token: '--color-neutral-900', hex: '#111114' },
          ],
        },
      ],
      typeSamples: [
        { label: 'Hero', meta: '80px / -3% tracking / weight 900', usage: 'Main hero headline', sample: 'Transform', role: 'display' },
        {
          label: 'Display, brand',
          meta: '64px / -2% tracking / weight 900',
          usage: 'Section hero headings',
          sample: 'What’s new',
          role: 'display',
          color: '#8AAEE8',
        },
        { label: 'Display', meta: '64px / -2% tracking / weight 900', usage: 'Large section intros', sample: 'Why we’re different', role: 'display' },
        {
          label: 'Lead / intro',
          meta: '18px / regular 400',
          usage: 'Section intro paragraphs',
          sample: 'From apps to AI systems and data warehousing, we help organisations solve challenges with technology.',
          role: 'body',
        },
        {
          label: 'Body',
          meta: '16px / regular 400',
          usage: 'General content text',
          sample: 'We guarantee the success of any project done with us, at a far greater ROI than off-the-shelf solutions.',
          role: 'body',
        },
        {
          label: 'Small',
          meta: '14px / regular 400',
          usage: 'Secondary text, nav items',
          sample: 'Our proven delivery platform speeds up delivery, reduces costs and cuts risk.',
          role: 'body',
        },
        { label: 'Overline', meta: '11px / +10% tracking / bold, all caps', usage: 'Section labels', sample: '01 FOUNDATION', role: 'body' },
      ],
      fontNote:
        'Display text is set in Plus Jakarta Sans (bold and black weights), the closest licensed match to Steer73’s own geometric display face, which is not licensed for web use. Body text uses this site’s own Inter, matching the humanist body face the guidelines specify for proposals, reports and case studies.',
      displayFontKey: 'plusJakartaSans',
    },
    {
      type: 'signature',
      kind: 'mockupSystem',
      heading: 'The mockup system',
      body: 'A set of branded device frames and scenes in Figma (laptop, tablet, phone and multi-device), so the team could present client work without breaking NDAs and without needing a designer.',
      screens: [{ src: '/images/case-studies/agency-rebrand/service-document.webp', width: 1600, height: 963 }],
    },
    {
      type: 'gallery',
      layout: 'masonry',
      count: 5,
      frame: 'none',
      images: [
        { src: '/images/case-studies/agency-rebrand/service-document.webp', width: 1600, height: 963 },
        { src: '/images/case-studies/agency-rebrand/cover-dome.webp', width: 1600, height: 963 },
        { src: '/images/case-studies/agency-rebrand/four-ways.webp', width: 1600, height: 963 },
        { src: '/images/case-studies/agency-rebrand/mockups.webp', width: 1265, height: 782 },
        { src: '/images/case-studies/agency-rebrand/identity.webp', width: 1400, height: 236 },
      ],
      caption: 'The service document, cover treatment and service breakdown, the mockup system in use, and the identity across web, decks and social.',
    },
    {
      type: 'prose',
      heading: 'Outcome',
      paragraphs: ['Steer73 used the new brand in its next three pitches and won two. It now runs across the website, pitch decks and social, and the internal team maintains the guidelines themselves.'],
    },
    {
      type: 'reflection',
      text: 'The website structure was scoped too late. The identity was locked before the information architecture was thought through, so some hierarchy decisions on the site were made in reaction. Structure first, then identity applied to it, would have been the better order.',
    },
    {
      type: 'myRole',
      text: 'Brand designer: audit, identity, type and colour systems, the mockup system and brand guidelines.',
      tools: 'Figma, Adobe Illustrator.',
    },
  ],
};

export const caseStudies: CaseStudy[] = [
  nestwell,
  liveable,
  aiWorkbench,
  stradha,
  designSystem,
  raceDay,
  relocation,
  reportingSystem,
  bibleMatch,
  alphagaps,
  agencyRebrand,
];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((c) => c.slug === slug);
}

function wordsIn(text: string | undefined): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// Every prose-bearing field per block type — deliberately excludes
// non-prose fields (type/variant/kind/layout tags, screen image
// basenames, event times/years) so a cover's read time reflects what a
// visitor actually reads, not the block schema's own bookkeeping.
function blockWordCount(block: Block): number {
  switch (block.type) {
    case 'opener':
      return (
        wordsIn(block.eyebrow) +
        wordsIn(Array.isArray(block.bigFigure) ? block.bigFigure.join(' ') : block.bigFigure) +
        wordsIn(block.title) +
        wordsIn(block.intro) +
        (block.events ?? []).reduce((n, e) => n + wordsIn(e.label), 0) +
        (block.panels ?? []).reduce((n, p) => n + wordsIn(p.label), 0)
      );
    case 'metaRow':
      return block.items.reduce((n, i) => n + wordsIn(i.label) + wordsIn(i.value), 0);
    case 'prose':
      return wordsIn(block.heading) + block.paragraphs.reduce((n, p) => n + wordsIn(p), 0);
    case 'pullQuote':
      return wordsIn(block.text);
    case 'statRow':
      return block.stats.reduce((n, s) => n + wordsIn(s.value) + wordsIn(s.label), 0);
    case 'evolutionStrip':
      return wordsIn(block.heading) + block.steps.reduce((n, s) => n + wordsIn(s.heading) + wordsIn(s.body), 0);
    case 'timeline':
      return wordsIn(block.heading) + block.events.reduce((n, e) => n + wordsIn(e.label), 0);
    case 'stepper':
      return (
        wordsIn(block.heading) +
        wordsIn(block.caption) +
        block.steps.reduce((n, s) => n + wordsIn(s.heading) + wordsIn(s.body), 0)
      );
    case 'split':
      return (
        wordsIn(block.heading) +
        wordsIn(block.left.heading) +
        wordsIn(block.left.body) +
        wordsIn(block.right.heading) +
        wordsIn(block.right.body)
      );
    case 'threeColumn':
      return (
        wordsIn(block.heading) +
        block.columns.reduce((n, c) => n + wordsIn(c.heading) + c.items.reduce((m, it) => m + wordsIn(it), 0), 0)
      );
    case 'table':
      return (
        wordsIn(block.heading) +
        block.headers.reduce((n, h) => n + wordsIn(h), 0) +
        block.rows.reduce((n, row) => n + row.reduce((m, cell) => m + wordsIn(cell), 0), 0)
      );
    case 'cards':
      return wordsIn(block.heading) + block.items.reduce((n, it) => n + wordsIn(it.heading) + wordsIn(it.body), 0);
    case 'gallery':
      return wordsIn(block.heading) + wordsIn(block.caption);
    case 'beforeAfter':
      return wordsIn(block.caption);
    case 'tallScroll':
      return wordsIn(block.caption);
    case 'signature':
      return (
        wordsIn(block.heading) +
        wordsIn(block.body) +
        wordsIn(block.caption) +
        (block.items ?? []).reduce((n, it) => n + wordsIn(it), 0) +
        (block.steps ?? []).reduce((n, s) => n + wordsIn(s.heading) + wordsIn(s.body), 0)
      );
    case 'myRole':
      return wordsIn(block.text) + wordsIn(block.tools);
    case 'reflection':
      return wordsIn(block.text);
    default:
      return 0;
  }
}

const WORDS_PER_MINUTE = 200;

// Everything.tsx is a client component and calls this once per
// case-study tile on every render (mount, every filter click) — the grid
// is the one place this runs in the browser rather than at build time, so
// the word count (a reduce over every block's prose fields) is cached per
// slug rather than redone each time; a case's blocks never change at
// runtime, so the cached value can never go stale.
const readingMinutesCache = new Map<string, number | null>();

// Case studies grid tile label: minutes rounded up from the case's own
// block word count, or null for a slug with no page ("On request").
export function getReadingMinutes(slug: string): number | null {
  const cached = readingMinutesCache.get(slug);
  if (cached !== undefined) return cached;
  const study = getCaseStudy(slug);
  const result = study ? Math.max(1, Math.ceil(study.blocks.reduce((n, b) => n + blockWordCount(b), 0) / WORDS_PER_MINUTE)) : null;
  readingMinutesCache.set(slug, result);
  return result;
}

export const CASE_STUDY_SLUGS = caseStudies.map((c) => c.slug);

// A case page's own "Next case" block cycles through every slug with a
// real page, in the locked grid order (content/clayCovers.ts's
// GRID_ORDER), skipping business-verification and sirjhoe, which have no
// page.
export const PAGE_ORDER = GRID_ORDER.filter((slug) => CASE_STUDY_SLUGS.includes(slug));

export function nextCaseSlug(slug: string): string {
  const i = PAGE_ORDER.indexOf(slug);
  return PAGE_ORDER[(i + 1) % PAGE_ORDER.length];
}
