# Product

<!-- impeccable:product-schema 1 -->

> Read first: [agent.md](../../agent.md) — mandatory brand rule for every page.

## Platform

web

## Users
Three audiences, all in scope for the rebrand (confirmed by the user: "on all"):
- Individual developers who install and use the Rayu CLI or the VS Code extension and sign in to the site to manage their account.
- Teams and buyers who compare plans and use shared team credit pools.
- Rayu staff who run the admin console (providers, models, plans, promo codes, payments).

## Product Purpose
rayu-web is Rayu Code's public website, account dashboard and internal admin console. It carries marketing, sign-in and sign-up, device-code login for the CLI and VS Code extension, plans, credits and billing, API key management, usage charts, docs and a changelog. The AI coding agent itself lives in separate products (rayu-cli, the VS Code extension, rayu-studio).

## Positioning
Rayu Code is an AI coding agent sold with a hosted plan, so the site must make a first-time developer trust a new name enough to install a terminal tool and pay for credits.

## Operating Context
Dashboard and admin screens are Operate surfaces, used repeatedly. Marketing, plans and download pages are Persuade surfaces. Docs and changelog are Read surfaces. Payment entry points include Stripe card checkout and Bakong KHQR for Cambodia.

## Capabilities and Constraints
- Stack: Next.js (App Router) with Tailwind 3 and next-auth; tokens live in `app/globals.css` as CSS variables.
- Current theme is dark only, neon green `#00d992` on `#101010`, recorded in DESIGN.md as a Voltagent-derived system.
- Whether the site ships a light mode is undecided; the user wants dark and light themes both shown for comparison.

## Brand Commitments
- The user has decided to rebrand the color and design around a premium green. This replaces the current neon green.
- Name stays Rayu / Rayu Code. The logo may be redrawn.

## Evidence on Hand
- Existing logo files and site assets live in `public/`.
- Real plans, models and prices come from rayu-backend at runtime. No testimonials, customer logos or benchmarks exist in this repo; do not fabricate them.

## Product Principles
- Premium reads as restraint and legibility, not glow. Green earns its place with contrast, not saturation alone.
- One brand across marketing, dashboard and admin, with density adjusted per surface.
- Every theme candidate must pass WCAG AA for body text and for text on the accent.
- Prototype several directions side by side before committing; the choice belongs to the user.

## Accessibility & Inclusion
WCAG AA contrast minimum on all themes (measured for the five candidates before building).
