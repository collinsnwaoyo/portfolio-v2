# Case study copy: Nestwell, race day, relocation, reporting, Bible Match, AlphaGaps, agency rebrand

Exported 8 December 2026 from https://claude.ai/artifact/2kuJupr7kV6qSarppBG3jL (rev 81), with the brief's decisions applied: editor notes removed, Bible Match says "produced", never "sold". Each part is labelled with the block it goes into.

## Nestwell

Accent: Nestwell's own calm green on warm paper. Tone: the operator's voice, first person, practical.

**Opener (statement).**

> **Title:** There is no single rent day.
>
> **Intro:** Nestwell is the rent manager I designed for my own co-living business, then built and shipped myself, with Claude Code as my engineer.

**Meta row.** Role: Product designer and builder · Stack: Next.js, Supabase, Vercel · Engineer: Claude Code · Status: Live

**Prose: Context.** My business leases flats a year upfront, furnishes them and lets them room by room, with power, internet and cleaning covered. Four properties, eleven beds, and every tenant on their own due day, with their own reminders and their own story about what they have paid.

**Evolution strip (three panels).**

1. **The notebook.** A payment would land, the receipt arrived on WhatsApp, I checked it against my bank account and wrote it down. Then I worked out from the calendar when that tenant was next due, and had to remember to look.
2. **The tracker.** I built a tracker with Claude, first as an artifact, then running on my own machine. It showed who had paid and who was close to due. It was still a list I had to remember to open, and every reminder was a message I typed by hand.
3. **Nestwell.** The system notices the due date before I do and has the reminder ready.

**Prose: Problem.** The real cost was timing. I usually found out a payment was due the day before, or on the day. Most tenants were not avoiding payment; they had simply forgotten, and nobody reminded them early enough. By the time I chased, the follow-up was already late.

**Pull quote.** Most late payments are not refusals. They are reminders that arrived too late.

**Prose: The brief.** An operator needs one answer every morning: who owes what, and what do I do about it today. Rent is due on each tenant's move-in day, with a three-day grace period, a late fee after that, and reminders before, on and after the due date. The design question was not how to show more data. It was how to make the one thing that needs doing today impossible to miss.

**Decisions (four, each with a screen).**

**Statuses are computed, never stored.** Paid, due soon, overdue and on notice are worked out from payments and dates every time, so they cannot drift. Every change writes to an append-only log, so there is always an audit trail. (Screen: properties view)

**The reminder is written; I press send.** Reminders go out through WhatsApp click-to-chat links. The message is ready on the right day and I send it with one tap. The app only claims what it can know: ready, opened, sent. Never delivered or read. (Screen: tenant reminder, phone)

**People make the hard calls.** The app flags a tenant for notice but never issues it on its own. (Screen: tenant record)

**Rent priced like a business.** Rents come from a cost-plus model: the lease and agency fees, furnishing written off over three years, and the bills the business covers, priced for a 20% margin at 90% occupancy. (Screen: dashboard)

**Build log (terminal block).** I worked the way I would with an engineering team, with the AI in the engineer's seat: a spec first, a rules file the AI followed every session, a build log after every session, and every feature built, run, tested and committed before the next. My job was the decisions and the checking. Some of the most important fixes came from that checking: demo data that only told the right story on one date, tooltips clipped by their cards, colours that failed contrast. The interface went through five directions before settling on a calm, light system where colour only appears when it means something.

**Outcome: one tenant's month (timeline).** Reminder ready three days before the due date, sent with a tap. Opened. Paid before the due day. Status turns green without me touching it.

**Prose: Outcome.** Tenants started paying earlier. The ones who had simply forgotten now pay before the due date instead of after it, and I no longer find out on the day. The product runs on a real database at a public link, with demo data that resets nightly so anyone can click through. 79 automated tests cover the business rules, and every page scores 100 for accessibility.

The system did not make anyone more responsible. It made forgetting harder.

**What is next.** I still confirm each payment by hand against my bank statement. The next step is connecting payments directly, so a transfer confirms itself and the record updates without me.

**My role.** Owner, product designer and builder: product strategy, specification, data and business rules, interaction and visual design, QA and deployment. I run it every week.

Tools: Claude Code, Figma, Next.js, Supabase, Vercel.

**Clip.** Nestwell clip.

## Race day

Accent: palette swapped to coral #E8613C on deep turf; the client's colours and name never appear. Tone: energetic but restrained, like the product.

**Opener (triptych).** Before, During, After as three tall panels, each with one phone screen.

> **Title:** The racing already worked. The app had to fit around it.
>
> **Intro:** A race day companion for a major UK horse racing organisation, designed for the moments when attention is free and nowhere else.

**Meta row.** Role: Product designer · Sector: Sport and live events · Team: development team of three

**Prose: Context.** The organisation runs race meetings across several courses. The events were well attended and the operation was strong. The digital side was scattered: tickets on one platform, results on another, updates on social media, nothing joined up.

**Prose: Problem.** The first instinct was an app that "enhanced" race day. Early research pushed back. Race day is loud, live and physical, and it already works. The moments where digital could help (planning before, the gaps between races, the evening after) were underserved, while the moments that needed nothing were being over-designed.

**Pull quote.** Design for the moments when attention is free, and leave the racing alone.

**Prose: Strategy.** I mapped the whole day into three phases. Before: tickets, the schedule, parking and getting there. During: results and standings between races. After: full results, highlights and the next meeting. A screen only earned its place where attention was naturally available.

**Signature: the five-second glance.** One live screen, large, with the rule written beside it: during racing, people are watching the horses, not their phones. Updates were timed to natural pauses, between races or after a finish, and every screen at those moments had to be read in under five seconds with no sustained attention.

**Screens.** Home, locations, the live results view and the forum, in phone frames. Each phase had its own visual treatment, so people knew instantly which mode they were in.

**Prose: Outcome.** The product launched as a light web app with no install, in three modes (before, live, after), and became the organisation's main channel for race day communication.

The insight held through every release: digital works best when it fits around what is already happening, not when it competes with it.

**What I would do differently.** The before phase was under-invested. Parking and finding your way around a course are anxious moments for first-time racegoers, and we treated them as logistics rather than experience. A more considered welcome for first-timers would have added real value.

**My role.** Product designer: UX strategy, journey mapping, interaction design and prototyping, working with a development team of three.

Tools: Figma.

## Employee relocation

Accent: palette swapped to a soft violet; fictional names in every table. Tone: calm and organised, like the coordinator view it describes.

**Opener (before).** The disconnected picture: calls, emails, spreadsheets and outside tools with nothing linking them.

> **Title:** Relocation is a journey. The tools treated it as a pile of tasks.
>
> **Intro:** One platform with two faces: a guided journey for the employee who is moving, and a single view of every case for the team moving them.

**Meta row.** Role: Product designer · Sector: Enterprise, HR and mobility · Surfaces: employee app and operations platform

**Prose: Context.** A relocation company moved employees between cities and countries for enterprise clients: housing, travel, legal documents, school search, settling in, and support afterwards. All of it ran on spreadsheets, email threads and phone calls.

**Prose: Problem.** The information existed and the tasks were defined. Nothing connected them. The employee could not see where they were in the process or what came next. The operations team had no single view of every active move, or of which ones needed attention. The gaps were being filled by people chasing updates when they should have been making judgements.

**Pull quote.** The work was already defined. What was missing was a visible line from one step to the next.

**Split: two surfaces, one case.** The employee's phone on one side, the coordinator's dashboard on the other, showing the same move at the same moment.

**Stepper.** Five phases, each with a clear start and finish so the employee always knew what was done and what was next.

1. **Before the move.** Documents and eligibility.
2. **Travel.** Flights and accommodation confirmed.
3. **Arrival.** Orientation and local setup.
4. **Settling in.** School, banking and registration.
5. **Ongoing support.** Open-ended help whenever it is needed.

**Prose: Core features.** One itinerary pulled every confirmed commitment into a single timeline, with no duplicate entry for the team. Housing offered a vetted shortlist the employee could mark up, with the team seeing their preferences as they made them. Messaging moved the employee and their coordinator out of email and into one thread that travelled with the case. The operations platform tracked every case, sent reminders for actions due, and flagged the cases that needed a person.

**Before and after.** The old assignment screen next to the redesigned one (both from the original files). Caption: The same cases. One screen you had to search, one that tells you where to look.

**Prose: Outcome.** The operations team finally had one place to see every move without asking for it, and employees could see their own journey from the first document to the last appointment.

Good software for a complicated process does not hide the complexity. It shows the next step, every time.

**My role.** Product designer across both surfaces: journey design, information architecture, interaction design and prototyping.

Tools: Figma.

## Reporting system (power systems)

Accent: the product's own dark UI, palette swapped; the client's logo and customer names replaced (Northgate Power). Tone: thoughtful, a story about listening before designing.

**Opener (statement).**

> **Title:** Six people, one question, six different answers.
>
> **Intro:** The brief was a new reporting interface. The real problem was that nobody agreed what the reports were for.

**Meta row.** Role: Product designer · Sector: Power systems · Team: cross-functional team of eight

**Prose: Context.** The company had built up its reporting over years. Finance, data and product teams all used the same system and asked different questions of it. Reports were being produced. Nobody agreed on what they meant.

**Prose: Problem.** I was brought in to redesign the interface. It took about a week of conversations to see that the interface was not the problem. Finance wanted variance against budget. Data wanted pipeline accuracy. Product wanted engagement signals. All valid, and all incompatible as things stood. This was an alignment problem, and a new interface alone would not solve it.

**Pull quote.** The problem was not the system. It was the lack of a shared definition of success.

**Signature: the question.** "What does a good week look like?" set large, with six different answers appearing one by one, as six people in the same company gave them.

**Prose: Discovery.** Structured interviews across all three teams were revealing less for what people said they needed than for what they could not agree on when asked the same question. Mapping those answers against the data already in the system showed significant overlap. Nothing was missing. Nobody had agreed what to show first, or why.

**Prose: System mapping.** A service map of the whole reporting landscape (where data came from, where it was interpreted, where decisions were made) showed the same numbers being read four different ways before they reached anyone who could act on them.

**Decision framework (table).** Before designing any screen, I designed a decision model. For each report: who needs it, what decision it enables, and the minimum data it needs. If a metric did not lead to a decision, it was not in the interface.

| Report | Who needs it | Decision it enables | Minimum data |
| --- | --- | --- | --- |
| Budget variance | Finance | Whether the business is on plan, and where to reforecast | Actuals against budget by period, with the projection |
| Pipeline health | Data | Whether the numbers can be trusted, and which source to fix first | Pipeline accuracy and anomalies by source |
| Activation and retention | Product | Which features and journeys to invest in next | Activation and retention signals by user group |

**Before and after.** The spreadsheets the teams used before, then the new reports screen, on a slider.

**Prose: Solution.** Three views built on the same data, each scoped to a team: finance on variance and projection, data on pipeline health and anomalies, product on activation and retention. A glossary sat inside the interface, defining every term at the point of use, so the definition always travelled with the number.

**Prose: Outcome.** Reporting tools are often treated as infrastructure: necessary and unloved. This one got used. The moment that confirmed it was not a usage figure. It was hearing teams quote the framework itself in meetings to settle what a metric meant.

The interface mattered less than the agreement it was built on.

**My role.** Product designer: research, UX strategy, interaction design and prototyping, in a cross-functional team of eight.

Tools: Figma, FigJam.

## Bible Match

Accent: the bright primaries of the character set on warm off-white. Tone: playful, the only illustration piece. No publisher is named anywhere on the page.

**Opener (image-led).** The full character line-up, edge to edge.

> **Title:** Fun enough for kids. Careful enough for parents.
>
> **Intro:** Bible Match is a faith-based card game for children aged 6 to 12. I created its characters, brand and everything that went to print.

**Meta row.** Role: Brand designer and illustrator, solo · Sector: Children's education · Format: card game, activity book and packaging

**Prose: Context.** The game mechanic was already designed. Everything visual had to be built from nothing: the characters, the identity, and the print-ready files for a full launch.

**Prose: Problem.** Faith content for children tends to fail in one of two ways. Too solemn, and children lose interest. Too casual, and parents stop trusting it. Bible Match had to feel like a real game, competitive and lively, while carrying its subject with care.

**Pull quote.** The design had to carry the weight of the message without making the message feel heavy.

**Prose: Approach.** I started with the characters, not the logo. If the characters were right, loveable and clearly different from each other, everything else would have something to hold on to. Six characters, each with its own personality and way of playing, drawing on contemporary illustration and African visual language.

**Gallery: from sketch to set.** Each character went through three rounds: rough sketches for proportion and personality, refined line work to test it at small sizes, and final colour so the set held together while each character stayed recognisable. The line-up was tested with children in a play session before sign-off.

**Prose: Brand.** A wordmark with rounded, friendly letterforms, playful without being babyish. Four primary colours across the set, with rules for how they combine, built to work in print and on screen.

**Signature: print at three scales.** The same card shown at the three proof sizes we printed before locking the specification. Question, answer, difficulty and character all had to read in real play: small hands, quick turns, poor light.

**Gallery: the finished product.** Card stacks on a table, cards in the air, and both packs.

**Stat row.**

| Number | Label |
| --- | --- |
| 500 | units in the first run |
| Month 3 | reprint needed |
| 20,000 | units produced while I managed production |
| 100,000 | lifetime production with the overseas print supplier |

**Prose: Outcome.** The first run of 500 ran out fast enough to need a reprint by the third month. Around 20,000 units were produced while I managed production, and lifetime production with the overseas print supplier has reached about 100,000. The characters have since been carried into digital use.

The characters did the work. Get them right, and every card, box and page has something to stand on.

**My role.** Brand designer and illustrator, solo creative lead: character design, brand identity, the illustration system and print production.

Tools: Adobe Illustrator, Photoshop.

## Venture identity (AlphaGaps)

Accent: the earth tones of the identity itself. Tone: strategic; this is a positioning story before it is a visual one. Named, since the work is live at alphagaps.com.

**Opener (image-led).** The new homepage in a browser frame, with the identity's type and palette laid out beside it.

> **Title:** The platform had a strong story. It had never been designed as one.
>
> **Intro:** A brand and website for AlphaGaps, a venture platform backing early-stage founders across Africa with capital, mentorship and operational support.

**Meta row.** Role: Brand and product designer · Sector: Venture capital · Live: alphagaps.com

**Prose: Problem.** The product existed and worked. Its website listed what it offered (funding, network, support) without saying why any of it mattered or who it was for. Founders visiting did not feel seen. Investors visiting did not feel confident.

**Pull quote.** The problem was not information. It was narrative.

**Prose: Strategy.** We began with positioning workshops that were business conversations, not brand exercises. Who are we competing with? Where do we win? What do the founders we have backed say about us when we are not in the room? Those answers became the story, and the story became the brief for everything visual.

**Prose: Identity.** It had to feel rigorous without being cold, African in origin without being decorative, contemporary without chasing trends. A display face with structural confidence, balanced by a plain, working body face. Colours drawn from materials and earth: grounded rather than aspirational.

**Diagram: three audiences, three doors.** Founders discovering the platform, founders already in the programme, and investors weighing the portfolio. The homepage speaks to the founder first, then opens clear doors for the others.

**Gallery.** Homepage, inner pages and the identity applied to pitch decks and event material.

**Prose: Outcome.** The new site launched at alphagaps.com. In the months after, the enquiries that came in were better aimed: fewer mismatched applications, more founders and capital partners ready for a real conversation. The identity now runs across pitch decks, programme material and events.

When a company already knows who it is for, the design job is to say it first and say it plainly.

**My role.** Brand and product designer: positioning workshops, identity, information architecture and web design.

Tools: Figma, Adobe Illustrator.

## Agency rebrand

Title on the site and in the grid: "A digital transformation consultancy". Accent: near-black with the identity's single lavender accent. Tone: confident and spare, matching the brand. The agency is not named in the copy; existing images that show its mark can stay.

**Opener (statement).**

> **Title:** In four of five pitches, the client mentioned the brand before seeing the work.
>
> **Intro:** A complete rebuild of a digital transformation consultancy's identity, for its move into AI-led work.

**Meta row.** Role: Brand designer · Sector: Consultancy · Deliverables: identity, type system, mockup system, guidelines

**Prose: Challenge.** The consultancy had seven years of strong delivery behind it, and an identity that had not kept up: a generic wordmark, stock imagery and no system. As it moved into AI-led transformation, the brand was working against it in new business conversations.

**Prose: Discovery.** We checked the brand against five recent pitches. In four, the prospective client commented on it before the agency had presented any work, and not kindly. The brief stopped being a refresh. It became a rebuild, grounded in what the agency actually did and where it was going.

**Pull quote.** Agencies that try to own too many colours end up owning none of them.

**Prose: Type.** A geometric sans for display, with the structure to carry a forward-looking character, paired with a humanist face for long reading: proposals, reports and case studies.

**Prose: Colour.** Built on contrast, not harmony. A near-black base, one high-chroma accent used sparingly, and a structured range of neutrals doing the supporting work.

**Signature: the mockup system.** A set of branded device frames and scenes in Figma (laptop, tablet, phone and multi-device), so the team could present client work without breaking NDAs and without needing a designer.

**Gallery.** Type specimen, palette, the mockup system in use, and the identity across web, decks and social.

**Prose: Outcome.** The agency used the new brand in its next three pitches and won two. It now runs across the website, pitch decks and social, and the internal team maintains the guidelines themselves.

**What I would do differently.** The website structure was scoped too late. The identity was locked before the information architecture was thought through, so some hierarchy decisions on the site were made in reaction. Structure first, then identity applied to it, would have been the better order.

**My role.** Brand designer: audit, identity, type and colour systems, the mockup system and brand guidelines.

Tools: Figma, Adobe Illustrator.

## Business verification

Grid tile only. No page and no figures.
