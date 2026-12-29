---
# gstack: design-md-format=spec
name: Rayu Code
description: A calm, editor-like developer site in warm paper and graphite, with one purple accent that marks price, savings and the next action, and live product UI doing the selling.
colors:
  primary: "#895ef6"
  primary-hover: "#a582ff"
  primary-text: "#6339bb"
  on-primary: "#10091e"
  on-primary-button: "#ffffff"
  ink: "#26251e"
  body: "#5a5852"
  muted: "#6f6c62"
  faint: "#77736a"
  canvas: "#f7f7f4"
  canvas-soft: "#fafaf7"
  surface: "#ffffff"
  surface-strong: "#e6e5e0"
  hairline: "#e6e5e0"
  hairline-soft: "#efeee8"
  hairline-strong: "#cfcdc4"
  dark-primary: "#895ef6"
  dark-primary-hover: "#a582ff"
  dark-primary-text: "#bda2ff"
  dark-on-primary: "#10091e"
  dark-ink: "#eceae3"
  dark-body: "#b4b0a5"
  dark-muted: "#8f8b80"
  dark-canvas: "#11110e"
  dark-canvas-soft: "#161613"
  dark-surface: "#1b1b17"
  dark-surface-strong: "#2a2924"
  dark-hairline: "#2a2924"
  dark-hairline-strong: "#3a3832"
  step-thinking: "#f1d9cd"
  step-grepping: "#d6e9d7"
  step-reading: "#d6e2f2"
  step-editing: "#e4d9f0"
  step-done: "#ecd7b6"
  error: "#cf2d56"
typography:
  display:
    fontFamily: "Rayu Custom Color, Rayu Khmer"
    fontWeight: 400
    fontSize: clamp(38px, 4.6vw, 60px)
    lineHeight: 1.06
    letterSpacing: -0.032em
  section:
    fontFamily: "Rayu Custom Color, Rayu Khmer"
    fontWeight: 400
    fontSize: clamp(30px, 3.6vw, 44px)
    lineHeight: 1.12
    letterSpacing: -0.025em
  accent-word:
    fontFamily: Rayu Custom Color
    fontWeight: 400
  title:
    fontFamily: "Rayu Custom Color, Rayu Khmer"
    fontWeight: 600
    fontSize: 17px
    lineHeight: 1.35
  body:
    fontFamily: Kantumruy Pro
    fontWeight: 400
    fontSize: 16px
    lineHeight: 1.5
  lead:
    fontFamily: Kantumruy Pro
    fontWeight: 400
    fontSize: 17px
    lineHeight: 1.55
  label:
    fontFamily: JetBrains Mono
    fontWeight: 500
    fontSize: 12px
    letterSpacing: 0.06em
    textTransform: uppercase
  pill:
    fontFamily: Kantumruy Pro
    fontWeight: 600
    fontSize: 11px
    letterSpacing: 0.07em
    textTransform: uppercase
  mono:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontFeature: tnum
rounded:
  xs: 4px
  sm: 7px
  md: 10px
  lg: 12px
  xl: 16px
  2xl: 18px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 56px
  section: 140px
components:
  glass-nav:
    backgroundColor: "rgba(255,255,255,.55)"
    rounded: "{rounded.xl}"
    height: 56px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary-button}"
    rounded: "{rounded.md}"
    height: 40px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.md}"
    height: 44px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.md}"
  card:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.2xl}"
  step-pill:
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
  nav-link:
    textColor: "{colors.body}"
---

> Read first: [agent.md](../../agent.md) — mandatory brand rule for every page.

# Rayu Code

## Overview

**Creative North Star:** A product page that reads like the product: calm editor chrome, real sessions and real prices, with purple reserved for the moment money is saved.
**Product context:** Rayu Code is an AI coding agent for the terminal and VS Code, sold on a hosted credit balance (Free, Basic $3, Pro $10, Plus $20, Max $50) or used with your own keys. Visitors are developers deciding whether to trust a new name. The one thing they should remember: you can assign a model to each job, and the cheap ones are cheap.
**Mode per surface:** Home and pricing persuade. Dashboard and admin are operate surfaces (still on the old dark system, see Decisions). Docs and changelog are read surfaces.
**Reference sites:** Base system from awesome-design-md `cursor/DESIGN.md` (cursor.com). Component patterns from hoplite.sh: floating glass nav, app window bleeding off the edge, tilted task board, numbered steps joined by circuit lines, tab-driven demo stage, FAQ cards, orbiting closing line.
**Key characteristics:**
- Warm paper (light) or warm graphite (dark), never pure white or pure black.
- The hero is a working session that plays itself and ends with a cost receipt.
- Every model name, rate and plan price on the page comes from the live API, with documented defaults as a fallback.
- Green appears on the main action, the cheapest option, savings, and progress. Nowhere else.

## Colors

**Strategy:** Restrained. One accent plus warm neutrals.
**Light or dark:** Light is the server default. The page follows the visitor's OS setting on first visit and remembers the sun/moon toggle (`localStorage["rayu-theme"]`), applied before first paint by the inline script in `app/layout.tsx`.

The primary brand color is `#895ef6` in both themes. Solid purple buttons use white labels in both themes. Accent text uses a deeper purple on light surfaces and lavender on dark surfaces. The step pills (Thinking, Grepping, Reading, Editing, Done) use pastel fills in light and 15% tints with coloured text in dark. They appear only inside product UI, never as actions.

The purple accent complements the blue and violet fox logo.

All text pairs pass WCAG AA in both themes. `muted` is the lowest colour allowed for readable text; nothing smaller uses `muted-soft`.

## Typography

Every page follows the [mandatory brand rule in agent.md](../../agent.md#mandatory-brand-rule), with paths relative to the project root: logo `brand/Fox.svg`; Latin headings and titles `brand/RayuCustom-Color.ttf`; Khmer headings and titles `text/khmer/RayuKhmer-Regular.ttf`; Latin paragraph and body copy `brand/KantumruyPro-Latin.woff2`; Khmer paragraph and body copy `brand/KantumruyPro-Khmer.woff2`. Display, section and title roles set Rayu Custom Color for Latin with Rayu Khmer for Khmer; body and lead set Kantumruy Pro (Latin and Khmer cuts). JetBrains Mono is used for code, commands, credit numbers and small uppercase labels. Fonts load through `next/font` from those brand files.

The hero hook runs at up to 60px because it is a full sentence; section heads at up to 44px. No functional text is set below 11px.

## Layout

Content caps at 1200px with 32px gutters (20px on phones). Sections are 140px apart (100px on phones). The hero's app window starts mid-page and runs off the right edge on desktop; below 1100px it drops under the copy at full width. Steps alternate left and right of a centre spine on desktop and stack on a left spine below 900px. Pricing shows one column per active plan on desktop, three across below 1100px, two below 900px, one on phones.

## Elevation & Depth

Depth comes from hairlines and offset soft shadows, never a zero-offset glow. The glass nav is the only translucent layer (`backdrop-filter: blur(18px)`), with a solid fallback when blur is unsupported or the visitor asks for reduced transparency.

## Shapes

Buttons and inputs 10px, product windows 12px, cards and stages 16 to 18px, pills full round. Nested radius equals outer radius minus the gap.

## Components

- **Glass nav:** fox mark, wordmark and version tag on one centre line with links and buttons. Shows Dashboard instead of Sign in when signed in. Collapses to a menu button below 900px.
- **Live session:** scripted Orchestrator run. The most expensive catalog model plans, the cheapest does the edits, and the receipt compares the mix with running everything on the planner. The model chip opens a picker; choosing a model replays with new costs.
- **Price race:** three job sizes; bars show credits per model from the live rates; the cheapest bar is purple.
- **Roadmap:** three stops on one line: current version (CLI and VS Code), 3.0 in the browser, 4.0 on desktop.
- **Testimonials:** admin-published quotes between Roadmap and Pricing; one card per published row with an optional 1–5 star row, quote, name and role. Stars are ink, never purple; the whole section is hidden when nothing is published.
- **Pricing tiers:** one card per active plan from `/plans`; Pro is featured.
- **FAQ:** native `<details>` cards.

States: every interactive element has hover, `:focus-visible` (2px primary outline) and pressed states. Content is visible without JavaScript; scroll reveal is added only once the script runs.

## Do's and Don'ts

- Do read model names, rates and plan prices from the API; fall back to the defaults in `app/(main)/_home/data.ts` and say so on the page.
- Do keep purple for the main action, the cheapest option and savings.
- Do scope home styles under `.rh` (`app/(main)/_home/home.css`), because Next keeps stylesheets loaded across navigations.
- Don't invent testimonials, customer logos, benchmark numbers or uptime claims. Real testimonials published by an admin through the dashboard are allowed; never seed placeholder or example quotes.
- Don't name models as hosted that are not in the catalog; Claude, GPT and Gemini are bring-your-own-key providers.
- Don't add glows, gradient text or a second accent colour.

## Motion

- **Approach:** intentional.
- **Easing:** `cubic-bezier(.2,.7,.2,1)` for entrances and state changes.
- **Duration:** micro 150ms, short 200 to 250ms, reveal 700ms.
- **The authored moment:** the hero session typing, handing off to a cheaper model, and landing on the receipt.
- Everything stops under `prefers-reduced-motion`; the session jumps straight to its final state.

## Decisions Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-10-29 | Replaced the Voltagent-derived dark neon system (backup: `DESIGN.voltagent.bak.md`) | User asked for a Cursor-based system with hoplite components; started fresh via /design-consultation |
| 2026-10-29 | Green `#0f7b4f` replaces Cursor's orange | User asked for a little green; passes AA with white text where the orange did not |
| 2026-10-29 | Light and dark themes on the home page | User asked for a dark theme; light stays the default for first paint |
| 2026-10-29 | Hook: "Assign a model to each job your coding agent does." | Chosen by the user |
| 2026-10-29 | Roadmap: 3.0 browser, 4.0 desktop | Stated by the user |
| 2026-10-29 | Only the home page uses this system so far | Plans, docs, dashboard and admin still use the old dark styles in `app/globals.css` until they are rebuilt |
| 2026-10-31 | Admin-managed testimonials between Roadmap and Pricing; hidden when none are published | Real social proof without seeded fake quotes; the section only appears once an admin publishes rows |
| 2026-11-07 | About page hero diagram uses the step-pill hues (reading blue, editing violet, done amber) | User asked for a more colourful hero; the hues are the existing pill palette, scoped to the illustration only — green still marks every action |
| 2026-11-21 | `/admin/model-analytics` adopts scoped warm-graphite FinOps palette (`.ma-page`) + sentence-case tabular typography | Replaces neon `#00ff88` borders and ALL-CAPS monospace tables; moves Date/Scope filters into time-windowed tabs only |
