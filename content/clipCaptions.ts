export interface ClipCaption {
  /** Start time, seconds. */
  a: number;
  /** End time, seconds. */
  b: number;
  text: string;
}

export interface ClipData {
  slug: string;
  /** Paths under /public. */
  mp4: string;
  webm: string;
  poster: string;
  /** Matches the encoded clip's own duration, seconds. */
  duration: number;
  captions: ClipCaption[];
}

/**
 * Nestwell's cues come straight from assets-source/clips/nestwell/captions.json
 * (word-level timings measured from the actual voice recording) collapsed to
 * phrase level, the same grain as the other four clips below.
 *
 * The other four have no word-level measurement — only each clip-kit's
 * voiceover/script-as-recorded.txt, which gives a stated total duration and
 * a stated "speech starts at" offset, not per-sentence timing. Their cue
 * boundaries are the one approximation in this build: the stated speech
 * window is rescaled to the clip's actual rendered duration, then split
 * sentence by sentence in proportion to each sentence's character count.
 * Good enough for captions that track the voice within a second or so, but
 * not studio-measured the way Nestwell's are.
 */
export const clips: Record<string, ClipData> = {
  nestwell: {
    slug: 'nestwell',
    mp4: '/clips/nestwell/clip.mp4',
    webm: '/clips/nestwell/clip.webm',
    poster: '/clips/nestwell/poster.jpg',
    duration: 28.416,
    captions: [
      { a: 0, b: 0.8, text: 'Nestwell.' },
      { a: 0.8, b: 5.85, text: 'A co-living business in Lagos: four properties, eleven beds, every tenant on a different due day.' },
      { a: 5.85, b: 10.4, text: 'It all ran on spreadsheets, WhatsApp and bank transfer screenshots that had to be tracked by hand.' },
      { a: 10.4, b: 11.45, text: 'That is where money leaked.' },
      { a: 11.45, b: 15.1, text: 'So I designed the system first, with a home screen that answers a single question every morning:' },
      { a: 15.1, b: 17.2, text: 'who owes what, and what do I need to do today?' },
      { a: 17.2, b: 18.4, text: 'One tap sends a reminder.' },
      { a: 18.4, b: 23.5, text: 'Statuses update themselves, late fees apply on schedule, and notices get flagged, never sent without me.' },
      { a: 23.5, b: 27.4, text: 'I designed it, then built and shipped it myself, with AI as my engineer.' },
    ],
  },
  liveable: {
    slug: 'liveable',
    mp4: '/clips/liveable/clip.mp4',
    webm: '/clips/liveable/clip.webm',
    poster: '/clips/liveable/poster.jpg',
    duration: 34.411,
    captions: [
      { a: 0.66, b: 5.79, text: 'Finding a flat in Lagos means going through agents, each one passing the listing to the next.' },
      { a: 5.79, b: 8.87, text: 'By the time you pay, everyone in that chain wants a fee.' },
      { a: 8.87, b: 13.01, text: 'Agency, caution and more, sometimes over thirty percent on top of the rent.' },
      { a: 13.01, b: 15.38, text: 'Liveable starts with the tenant moving out.' },
      { a: 15.38, b: 21.67, text: 'They know the flat better than anyone, when the power drops and how to reach the landlords or caretakers directly.' },
      { a: 21.67, b: 28.34, text: 'So they list it and they earn the agency fee, and renters get to skip that chain, the extra cost and the wasted viewings.' },
      { a: 28.34, b: 33.41, text: 'Over three hundred people signed up, and it took us to the final interviews at Y Combinator.' },
    ],
  },
  'ai-scoping-workbench': {
    slug: 'ai-scoping-workbench',
    mp4: '/clips/ai-scoping-workbench/clip.mp4',
    webm: '/clips/ai-scoping-workbench/clip.webm',
    poster: '/clips/ai-scoping-workbench/poster.jpg',
    duration: 31.467,
    captions: [
      { a: 1.44, b: 4.01, text: 'Every client call ends on the same question.' },
      { a: 4.01, b: 6.57, text: 'How long will this take, and who do we need?' },
      { a: 6.57, b: 8.67, text: 'Answering this usually took us days.' },
      { a: 8.67, b: 15.43, text: 'So I designed a workbench that reads everything the client gave us: briefs, documents, transcripts, call recordings.' },
      { a: 15.43, b: 23.18, text: 'It breaks this down, then estimates the design, engineering and delivery times, using weightings from projects we had already scoped.' },
      { a: 23.18, b: 25.05, text: 'A consultant reviews every step.' },
      { a: 25.05, b: 30.47, text: 'Brief to draft scope went from days to under eight hours, and the people still made the call.' },
    ],
  },
  stradha: {
    slug: 'stradha',
    mp4: '/clips/stradha/clip.mp4',
    webm: '/clips/stradha/clip.webm',
    poster: '/clips/stradha/poster.jpg',
    duration: 26.901,
    captions: [
      { a: 0.09, b: 3.67, text: 'You book for seven thirty, and you walk in at seven forty-eight.' },
      { a: 3.67, b: 7.37, text: 'The kitchen guessed when to start your food, and it guessed wrong.' },
      { a: 7.37, b: 8.43, text: 'Stradha flips this.' },
      { a: 8.43, b: 14.52, text: "You tell the app what you're craving, by voice, chat or tap, and it only shows you what you can actually eat." },
      { a: 14.52, b: 16.26, text: "You tell it when you'll arrive." },
      { a: 16.26, b: 20.17, text: 'Ten minutes before you get there, the kitchen gets the nudge to start.' },
      { a: 20.17, b: 23.3, text: 'Stradha is still in development, and the goal is simple.' },
      { a: 23.3, b: 26.1, text: 'You sit down, and your food is already on its way.' },
    ],
  },
  'design-system': {
    slug: 'design-system',
    mp4: '/clips/design-system/clip.mp4',
    webm: '/clips/design-system/clip.webm',
    poster: '/clips/design-system/poster.jpg',
    duration: 31.509,
    captions: [
      { a: 0.47, b: 5.31, text: 'We kept building products that looked different, but they were made of the same parts.' },
      { a: 5.31, b: 7.78, text: 'Reporting tables, admin screens, dashboards.' },
      { a: 7.78, b: 10.15, text: 'Starting from scratch every time was slow.' },
      { a: 10.15, b: 13.97, text: "Borrowing someone else's design system and recolouring it was worse." },
      { a: 13.97, b: 20.27, text: 'So the system lives in the tokens: primitives at the bottom, a brand layer on top, and a layer for screen sizes.' },
      { a: 20.27, b: 22.58, text: 'Switch the brand, and everything follows.' },
      { a: 22.58, b: 24.15, text: 'One structure, many clients.' },
      { a: 24.15, b: 30.51, text: 'Every new project started from the parts we had already solved, and the design hours on each one came right down.' },
    ],
  },
};

export function getClip(slug: string): ClipData | undefined {
  return clips[slug];
}
