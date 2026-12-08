# Case study copy: Liveable, AI Workbench, Stradha, Design System

Exported 8 December 2026 from https://claude.ai/artifact/EXmF9yoQsNa6QVu4GUr63N (rev 12). Final copy for the block template. Each part is labelled with the block it goes into. Every number here was confirmed on 5 December.

## Liveable Lagos

Accent: a warm green taken from the listing pages. Tone: founder's voice, a little more personal than the client cases.

**Opener (motion explainer).** A short looping animation instead of a screenshot, because the problem is a chain, not a screen. One flat appears. An agent picks it up, passes it to another agent, who passes it to more. The same flat multiplies into several listings, and a fee tag drops onto each hand it passes through. Then the chain collapses into one line: the tenant moving out, straight to the tenant moving in. Beneath it:

> **Title:** Everyone in the chain charged a fee, except the person who knew the flat.
>
> **Intro:** Liveable was a rental platform I co-founded to take the agent chain out of renting in Lagos. The listings came from the people moving out.

**Meta row.** Role: Co-founder and design lead · Years: 2020 to 2021 · Sector: Real estate · Status: Beta, two Lagos neighbourhoods

**Prose: Context.** Most Lagos landlords do not list their own flats. Some live far from the property, some live in the building, but nearly all hand the listing to an agent. That agent shares it with another, who shares it with more. The same flat ends up listed by several agents at once, and nobody can tell where the chain starts.

**Prose: Problem.** A renter pays an agency fee just to be shown flats, often to more than one agent, and may still not find the right place. By the time a deal closes, agency, caution and other fees can reach thirty percent on top of the rent. The photos rarely help: dark, badly framed, and silent on what living there is actually like.

**Pull quote.** The person moving out knows the flat better than anyone in the chain.

**Prose: Reframe.** The outgoing tenant knows when the power drops, whether the water runs, and what the street is like at night. They often know the landlord too. They can give the most honest walkthrough anyone could. On Liveable they listed the flat themselves and earned a flat 10% agency fee, with the platform keeping a commission. One listing and one fee, from the person who had actually lived there.

**Prose: Strategy.** Listing had to be easy enough for someone in the middle of moving out. Guided steps took a tenant through the flat room by room, with photo guidance built in, so the pictures finally showed the place as it is.

**Screens.** Sign-up, home and the tenant and renter landing pages from Figma. The long landing pages scroll inside a phone frame at reading pace (tall scroll block).

**Stat row.**

| Number | Label |
| --- | --- |
| 300+ | people signed up |
| Under half | the time to list, compared with listing through agents (in testing) |
| 2 | Lagos neighbourhoods in the beta |
| Final stage | Y Combinator interview |

**Prose: Outcome.** Tenant-led listing became the model the whole platform was built on, and it took Liveable to the final interview stage at Y Combinator.

Liveable did not try to make agents better. It went straight to the one person in the chain with nothing to sell and the most to tell.

**My role.** Co-founder and design lead. I defined the product vision and UX strategy and designed the listing and renting experiences end to end.

Tools: Figma.

**Clip.** Liveable clip.

## AI Workbench

Accent: a calm violet from the product's own UI. Tone: precise, the most measured of the five.

**Opener (number).**

> **Big figure:** 3 to 4 days → under 8 hours
>
> **Title:** Who does what, and for how long, answered the same day.
>
> **Intro:** An internal scoping tool for a digital product agency. It turns everything a client has told us into a breakdown of the work and an estimate for each discipline, built on the agency's own numbers.

**Meta row.** Role: Product designer · Sector: AI tools, internal · Team: engineering lead and two senior consultants · Status: Agency standard process

**Prose: Context.** Every client conversation reaches the same question: how long will this take, and who do we need? Answering it meant someone going back through briefs, documents, meeting notes and call recordings, working out what was actually being asked for, breaking it into pieces of work, and estimating each piece for design, engineering and delivery. It took days, and two people rarely came out with the same number.

**Prose: Problem.** The slow part was not the judgement. It was gathering and restructuring material the agency already had, then repeating estimates it had made many times before on similar projects. The weightings existed in people's heads and old spreadsheets. Nothing brought them together at the moment a client was waiting for an answer.

**Pull quote.** An estimate is only as good as what it remembers. The workbench remembers every project we have scoped before.

**Signature: three-column model.** I mapped the scoping work across six recent projects and sorted every step into one of three columns.

| Automated | AI-assisted, a person reviews | Human only |
| --- | --- | --- |
| Pulling together briefs, documents, transcripts and recordings | Synthesis of what the client is asking for | Scope decisions and trade-offs |
| Structuring the material into one format | Epics, features and stories, each with a certainty level | Priorities and phasing |
| Matching against similar past projects | Hours per discipline, using the agency's own weightings | The final estimate the client sees |

**Stepper with sticky screen.** Six stages. The framed browser screen on the right swaps as each stage scrolls past.

1. **Intake.** Client materials go in: briefs, documents, meeting transcripts and recordings. (Screen: project overview)
2. **Synthesis.** The AI reads all of it and drafts what the client actually needs, with a certainty level on each point. (Screen: analysis panel)
3. **Review.** A consultant challenges the draft and corrects it. Nothing moves on without this step. (Screen: business challenges with the AI panel)
4. **Breakdown.** The work is split into epics, features and stories. (Screen: product requirements)
5. **Estimate.** Each piece is estimated by discipline, design, engineering and delivery, using weightings drawn from past projects, so the total shows who is needed and for how long. (Screen: estimation and budgeting)
6. **Publish.** The scope and estimate go out for engineering planning, scheduling and the client proposal. (Screen: publish and export)

Caption under stage 5: The weightings are the agency's own. The AI applies them; it does not invent them.

**Prose: Interface principle.** Every stage has a clear way in, one obvious action and a visible result. People joined a project at different points, so anyone opening it had to see at a glance where the scope stood and what came next.

**Prose: Outcome.** In the first month, the time from client brief to a draft scope fell from three or four days to under eight hours. Estimates became consistent from one consultant to the next, and the agency made the workbench its standard process for every new client engagement.

The workbench never sets the price. It does the remembering and the arithmetic, so the people in the room can spend their time on the decisions only they can make.

**My role.** Product designer across the workbench: workflow design, UX strategy, interaction design and prototyping. I worked with the agency's engineering lead and two senior consultants.

Tools: Figma, FigJam.

**Clip.** AI Workbench clip.

## Stradha

Accent: the deep green from the app. Tone: the most narrative of the five, told as one evening.

**Opener (timeline).** A clock runs across the top of the page.

> **7:30** Table booked. **7:48** Guest walks in. **7:49** The kitchen starts guessing.
>
> **Title:** Dinner should start before you arrive.
>
> **Intro:** Stradha is a two-sided dining app: an AI that takes your order before you leave, and a restaurant view that knows when you are coming.

**Meta row.** Role: Lead product designer · Team: a product manager and a junior designer · Sector: Food tech, AI · Surfaces: guest app and restaurant admin · Status: In development

**Prose: Problem.** Booking a table is easy. Everything between the booking and the first plate is where the evening goes wrong. The guest arrives late, the kitchen guessed when to start, and the food either waits under a heat lamp or gets rushed in the last two minutes. The guest waits, the kitchen scrambles, and the restaurant loses table time it never gets back.

**Prose: Discovery.** Before designing anything, I wrote interview guides for the founder to run with restaurant owners and managers. The sessions were informal: structured enough to show patterns, loose enough to follow a good tangent. I used GPT to cluster the transcripts and pull out repeated friction. Two weeks of manual synthesis took three days.

**Findings (four short cards, one line each).**

| Finding | What it meant |
| --- | --- |
| Kitchens start from zero | No signal lets a kitchen begin before the guest sits down |
| No-shows create dead time | Staff hold a table and food for a call that often never comes |
| Allergies arrive at the table | The kitchen adapts on the fly, and the risk is constant |
| Guests do too much | Browse, flag, choose, wait: every step adds friction |

**Pull quote.** The design problem was not how to build a better ordering app. It was how to make ordering feel like it had already been handled.

**Signature: one order, by voice.** A horizontal run of phone screens from the voice flow, captioned like a script:

1. "I am craving coffee." The AI asks about dietary needs before showing anything.
2. A nut allergy is noted. Options nearby, already filtered, arrive as cards.
3. A pastry is suggested to go with it. The order and total are confirmed on screen.
4. The guest says when they will arrive. "We will notify the restaurant 10 minutes before you arrive, so your food is freshly prepared."

Caption: Voice is the main path. Every answer also appears on screen, so the guest can check what the AI heard.

**Prose: Three ways to order.** Voice works in the car. Tapping works somewhere quiet. Chat works in a meeting. All three lead to the same confirmed order, and the guest can switch between them at any step. Early versions treated voice as a layer on top of a tap-based flow, which created two paths that split and rejoined in ways that confused people in testing. Rebuilding around voice as the main path, with chat and tap as fallbacks at every step, removed the confusion.

**Prose: Dietary needs as infrastructure.** Allergies and preferences live in the guest's profile and load into the AI the moment the app opens. They are not a filter you remember to apply. Every suggestion is already safe, so the guest never sees something they cannot eat.

**Split: guest and restaurant.** Guest app on the left, restaurant admin on the right, the same order on both.

**Prose: The restaurant side.** The kitchen does not track anyone. It works from the arrival time the guest gives. Orders arrive grouped by pickup, delivery and dine-in, staff are reminded when it is time to start preparing a scheduled order, and the team is alerted when a guest arrives to collect. Owners also get their own assistant: they can ask Stradha AI about their customer segments, cancellations or preparation times in plain language.

**Gallery (full bleed, zoomable).** The wireframe flow, from first launch to order tracking. Caption: The whole journey mapped before any visual design.

**Prose: Where it stands.** Stradha is still in development, so there are no launch numbers to report. The goal it is being built and tested against is simple to state: a guest sits down and the food is already on its way.

The idea that held through every version is the one from the first interviews. Restaurants did not need a smarter booking system. They needed to know what the guest wanted, and when they would walk in.

**My role.** Lead product designer, working with the founder and a product manager, and leading a junior designer. I shaped what the product does as much as how it looks: I wrote the research guides, synthesised the findings, set the design direction, and owned the guest app (voice, chat and tap ordering for delivery, pickup and dine-in) and the restaurant admin end to end, reviewing and directing the junior designer's work along the way.

Tools: Figma, ChatGPT.

**Clip.** Stradha clip.

## Design System

Accent: neutral greys, so the brand switch is the only colour that moves. Tone: structural and calm. The page explains the architecture rather than listing components.

**Opener (image-led).** The same reporting table shown in three client brands side by side, palette swapped and logos replaced. Build it in code from the Specimen component, not from images. Beneath it:

> **Title:** Every client looked different. The building blocks were the same.
>
> **Intro:** A token-based design system for an agency building product after product from the same parts. New client work starts from tested building blocks and takes on the client's brand by switching a layer, not by rebuilding.

**Meta row.** Role: Design lead on the system · In use: 2 client products · Sector: SaaS, financial reporting and admin tools · Built in: Figma variables and CSS custom properties

**Prose: Context.** The agency kept building products that looked nothing alike and were made of the same things: financial reporting tables, rows and columns, admin screens, and configuration for different user roles. Each new project either started from scratch, or imported an existing design system and spent its early weeks bending colours and components to the client's brand guidelines.

**Prose: Problem.** Neither route kept what we had already learned. Starting over threw away patterns that had been tested on real products. Retheming someone else's system meant working around decisions that were never made for our kind of work. We needed one structure that could carry many brands without being rebuilt for each.

**Pull quote.** The system lives in the tokens. The components are only the part you can see.

**Signature: the structure, as an interactive diagram.** Three layers stacked top to bottom. Clicking a layer highlights what it controls in a live component beside it.

1. **Primitives.** The raw material: colour scales, type, spacing and sizing. Named for what they are (blue-500), never for what they do.
2. **Brand.** Where a client's identity lives, and where nearly everything changes. Each client has its own version of this layer, and flipping from one to another restyles every component at once.
3. **Responsive.** How the same component sizes itself for desktop, tablet and mobile, without touching the component itself.

Components only ever read from these layers. A table built once works in every brand, at every size.

**Live specimen.** One real component built in code, a reporting table row, with two switches: brand and screen size. The visitor flips them and watches the same structure take on a new identity. Caption: One component, many clients. Nothing about its structure changes.

**Gallery.** Left out for now (the old images show real client brands). Do not build this block until Collins supplies palette-swapped images.

**Prose: Outcome.** By the time I left, the system was running two client products, each with its own brand layer on the same structure. New client projects stopped starting from zero. The work went into what made each product different, because the parts every product shared were already solved.

**What I would do differently.** Documentation came last. We built the system, then wrote it up at the end, so the documents recorded what the system was and not why each layer existed. I wish I had written the reasons down while we were making the decisions.

**My role.** I led the system: the token architecture, the brand and responsive layers, and the component library in Figma. I worked with engineering to carry it into code, so a change to a Figma variable and its matching CSS variable produced the same result.

Tools: Figma (variables and modes).

**Clip.** Design System clip.
