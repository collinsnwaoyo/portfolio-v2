# Design System case study: final copy

Written 9 December 2026 from Collins's own account. This replaces the design-system copy in content/caseStudies.ts block for block. Keep the opener title as it is. No other facts may be added.

## Opener intro
Three client products, one structure underneath. Each product switches on its own brand and inherits the tables, forms and charts already built below it.

## Meta row
Role: Design lead on the system
Products: 3 client products
Sector: SaaS, financial reporting and admin tools
Built in: Figma variables, Tokens Studio and CSS custom properties

## Context
(keep the current Context paragraph)

## Problem
(keep the current Problem paragraph)

## Pull quote
(keep: The system lives in the tokens. The components are only the part you can see.)

## Structure diagram
Heading: The structure: four layers
Body: Click a layer to see what it controls.

Primitives: Every colour, type size, spacing step and radius, named for what it is (blue-500). Every colour was checked for contrast here, before any brand could use it.

Brand: This layer holds every brand at once. Each brand is a variant that maps the same token names onto its own primitives, so a component asking for the primary action colour gets the right one for whichever brand is switched on.

Responsive: Spacing and type that adjust for desktop, tablet and mobile, and for compact or comfortable density, without touching the component.

Component: Tokens scoped to one component, like the primary button's background. They point up the chain to the brand layer, so the button never needs to know which brand it is in.

## New prose block, after the diagram
Heading: From Figma to code
I built the tokens as Figma variables and modes, then imported them into Tokens Studio, which turned them into structured JSON. From there they were pushed to the engineering team's repository, where the engineer I worked with picked them up and turned them into code. My side ended at that push, and I never saw how the build looked on his end. What we did check together was the result: a Figma variable and its CSS variable had to produce the same thing on screen.

## New prose block
Heading: Contrast came first
Before a colour went into the primitives, we ran it through a contrast sheet and a checking plugin. Only colours that passed were tokenised, so by the time a brand picked its colours, the accessible combinations were already settled. Adding a new brand meant running its palette through the same check first.

## Specimen
Heading: Try it
Body: A small dashboard built from the same four layers. Switch the brand, light or dark mode, density and screen size. Click any element to see the chain of tokens behind it.
Caption: none (delete the current caption).

## Outcome
The system was built to carry three client products, and two were running on it when I left, each with its own brand variant on the same structure. New client projects stopped starting from zero, and the effort went into what made each product different. One of the engineers said switching a brand had turned into a configuration job.

## Reflection
Documentation came last. We built the system, then wrote it up at the end, so the documents recorded what each layer was and left out why we built it that way. I am writing this case study from memory, which says it all. Next time the reasons get written down while the decisions are being made.

## My role
I led the system: the token architecture across all four layers, the brand variants, the contrast checks and the component library in Figma. I worked with engineering to carry it into code through Tokens Studio.
Tools: Figma (variables and modes), Tokens Studio, a contrast checking plugin, CSS custom properties.
