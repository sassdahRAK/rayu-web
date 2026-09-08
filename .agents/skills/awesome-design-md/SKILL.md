---
name: awesome-design-md
description: >-
  Catalog, inspection, and installation toolkit for 70+ curated brand DESIGN.md specifications
  from VoltAgent/awesome-design-md (including Stripe, Vercel, Linear, Apple, Notion, Supabase,
  Tailwind, Raycast, Airbnb, Spotify, Slack, and more). Use this skill whenever the user wants to
  adopt a brand design system, generate UI matching specific aesthetic guidelines and design tokens,
  inspect available design systems, or validate and export DESIGN.md files.
---

# Awesome DESIGN.md Skill

This skill provides direct access to [VoltAgent/awesome-design-md](https://github.com/voltagent/awesome-design-md), a curated collection of reverse-engineered brand design specifications following the **`DESIGN.md`** standard introduced by Google Stitch.

A `DESIGN.md` is a plain-text markdown contract defining colors, typography, spacing, component behaviors, elevation, and rules so AI coding agents generate visually consistent, high-fidelity UI instead of generic "AI slop".

| Specification | Target Reader | Role |
| :--- | :--- | :--- |
| `AGENTS.md` | Coding agents | How to build and structure code |
| `DESIGN.md` | Design & coding agents | How UI should look, feel, and behave |

---

## 1. Quick Start: The Helper Script

The skill includes a dedicated helper script [scripts/design-md.sh](./scripts/design-md.sh) (and [scripts/design-md.py](./scripts/design-md.py)) to search, inspect, download, and validate design systems.

### A. List Brands
List all 74 curated brand design systems, or filter by industry category:
```bash
# List all brands
./.agents/skills/awesome-design-md/scripts/design-md.sh list

# List brands in a specific category (e.g. ai, fintech, dev, productivity)
./.agents/skills/awesome-design-md/scripts/design-md.sh list -c fintech
./.agents/skills/awesome-design-md/scripts/design-md.sh list -c "Developer Tools"
```

### B. Search Brands
Find brands matching a specific keyword or aesthetic:
```bash
./.agents/skills/awesome-design-md/scripts/design-md.sh search linear
./.agents/skills/awesome-design-md/scripts/design-md.sh search dark
./.agents/skills/awesome-design-md/scripts/design-md.sh search stripe
```

### C. Inspect / Preview a Design System
Inspect metadata, description, and preview raw color tokens without downloading:
```bash
./.agents/skills/awesome-design-md/scripts/design-md.sh info vercel -p
./.agents/skills/awesome-design-md/scripts/design-md.sh info stripe -p
```

### D. Fetch & Install into Project Root
Download the complete `DESIGN.md` file directly into your workspace:
```bash
# Installs to ./DESIGN.md in the project root
./.agents/skills/awesome-design-md/scripts/design-md.sh fetch stripe

# Or specify a custom destination
./.agents/skills/awesome-design-md/scripts/design-md.sh fetch linear.app -o ./DESIGN.md
```

### E. Validate / Lint
Validate your `DESIGN.md` structure and tokens:
```bash
./.agents/skills/awesome-design-md/scripts/design-md.sh validate ./DESIGN.md
# Or directly with official linter:
npx --yes @google/design.md lint DESIGN.md
```

---

## 2. Curated Brand Catalog

For the complete catalog of all 74 brands with category breakdowns, descriptions, and direct links, see:
👉 **[references/brands.md](./references/brands.md)**

### Popular Selections by Vibe:

- **Ultra-Clean Minimalist / Dark Dev**:
  - `linear.app` - Ultra-minimal, precise, purple accent, keyboard-first feel.
  - `vercel` - Black and white precision, Geist font, subtle mesh gradients.
  - `warp` - Modern dark terminal, block-based UI, IDE chrome.
  - `raycast` - Sleek dark chrome, vibrant gradient accents.

- **Developer Platforms & Databases**:
  - `supabase` - Dark emerald theme, code-first developer aesthetic.
  - `posthog` - Playful hedgehog branding, developer-friendly dark UI.
  - `sentry` - Data-dense dashboard, pink-purple error accents.
  - `resend` - Minimal dark theme, clean monospace accents.

- **Elegance & Fintech**:
  - `stripe` - Signature blur gradients, weight-300 elegance, enterprise trust.
  - `revolut` - Sleek dark interface, gradient cards, fintech precision.
  - `wise` - Vibrant neon green, high readability, friendly clarity.

- **Productivity & Editorial**:
  - `notion` - Warm minimalism, serif headings, soft surfaces.
  - `slack` - Deep aubergine, pastel mesh mockups, humanist typography.
  - `claude` - Warm terracotta accent, clean editorial layout, serif display.

- **Creative & Design**:
  - `figma` - Multi-color vibrant, playful yet utilitarian.
  - `framer` - Bold black and electric blue, motion-first.

---

## 3. How to Use DESIGN.md When Building UI

Once a `DESIGN.md` file is in your project root (`./DESIGN.md`), follow this procedure whenever building or updating UI:

### Step 1: Read the Active `DESIGN.md`
Before writing or modifying UI components, inspect the root `DESIGN.md`:
- Check the **color palette & semantic roles** (e.g. `canvas`, `ink`, `mute`, `hairline`, `primary`).
- Check **typography rules** (font families, sizes, font weights, line heights, letter spacing).
- Check **component styling** (border radius, padding, elevation, hover/active states).
- Note the **Do's and Don'ts** guardrails.

### Step 2: Prompting Coding Agents
When asking the agent to generate UI, reference `DESIGN.md` explicitly:
> *"Build a dashboard landing page that matches the design language defined in `./DESIGN.md`. Ensure all color tokens, typography scales, card borders, and button hover states adhere strictly to the specification."*

### Step 3: Exporting Tokens to Frameworks
To convert `DESIGN.md` tokens into Tailwind CSS, UnoCSS, or DTCG JSON:

```bash
# Export to Tailwind config
npx --yes @google/design.md export --format tailwind DESIGN.md

# Export to W3C Design Tokens Community Group (DTCG) JSON
npx --yes @google/design.md export --format dtcg DESIGN.md
```

Or map the tokens directly into CSS variables in your global stylesheet (`globals.css`):
```css
:root {
  --canvas: #ffffff;
  --ink: #171717;
  --mute: #888888;
  --hairline: #ebebeb;
  --primary: #0070f3;
}
```

---

## 4. Anatomy of a DESIGN.md File

A standard `DESIGN.md` consists of 9 core sections:

1. **Frontmatter (`version`, `name`, `description`)**: Defines metadata and design personality summary.
2. **Colors (`colors`)**: Semantic color roles (primary, on-primary, ink, body, mute, hairline, canvas, accents).
3. **Typography (`typography`)**: Specific rules for `display-xl`, `heading-lg`, `body`, `code` (fontFamily, fontSize, fontWeight, lineHeight, letterSpacing).
4. **Component Stylings**: Concrete guidelines for Buttons, Form Inputs, Cards, Badges, Tabs, and Navigation.
5. **Layout Principles**: Spacing scale (multiples of 4px/8px), content max-width (e.g., 1200px), grid gutters.
6. **Depth & Elevation**: Border contrasts, shadow depths, overlay backdrops, and blur effects.
7. **Do's and Don'ts**: Explicit anti-slop rules (e.g. "Do use 1px hairline borders; Don't use heavy drop shadows").
8. **Responsive Behavior**: Breakpoints (`sm`, `md`, `lg`, `xl`) and adaptive layouts.
9. **Agent Prompt Guide**: Pre-composed system guidance for LLMs.

---

## 5. Maintenance & Updates

- **Upstream Repository**: [https://github.com/voltagent/awesome-design-md](https://github.com/voltagent/awesome-design-md)
- **Official Specification**: [Google Stitch DESIGN.md Overview](https://stitch.withgoogle.com/docs/design-md/overview/)
- **Catalog Web**: [https://getdesign.md/](https://getdesign.md/)
- **Official CLI Tools**: `@google/design.md` on npm
