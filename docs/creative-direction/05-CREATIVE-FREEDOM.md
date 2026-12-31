# 05 — Creative Freedom

Status: **Draft** (interprets the current owner instruction on visual freedom). Date: 2026-12-31. Authority: see [README](../README.md).

The current owner instruction confirms that future agents are **free to substantially improve** AI-generated design and MUST NOT treat the current visuals as the target. This document says where that freedom applies, what stays protected, and when approval is needed.

## Default permission (no extra approval)

Within an approved direction and existing product behaviour, agents MAY and SHOULD:

- Recompose pages: replace hero templates, flatten redundant sections, change section order where the story improves, choose asymmetry or editorial rhythm when content justifies it.
- Replace components and rewrite CSS: new navigation presentation, cards, tables, docs chrome, dashboard density, empty states, illustrations and iconography.
- Change layout mechanics: grid systems, container widths, spacing scales, breakpoints, density per surface.
- Improve hierarchy: type scale sizing, weight assignment, measure, responsive scaling — while keeping the confirmed brand faces and Khmer rules.
- Refine colour application within the refined Blue Aurora direction: surface steps, ink, borders and state tints, provided every pair is contrast-measured and exact values are approved before shipping.
- Redesign motion: transitions, focus feedback and navigation cues that respect `prefers-reduced-motion`.
- Rewrite English and Khmer UI copy for clarity and tone within [02-BRAND-PERSONALITY.md](02-BRAND-PERSONALITY.md).
- Delete redundant decoration, duplicate sections and low-value content blocks that serve no page requirement.
- Document why the improvement is materially better, referencing the rubric and checklist.

"Improve" means measurably clearer, more accessible, more distinctive or faster to use. Restyling without a reason is churn, not improvement.

## Protected (do not change without owner approval)

- **Brand name and casing**: RayuCode, one word.
- **Confirmed direction**: refined Blue Aurora, dark default, light supported, darker accessible blue for white-label primary actions.
- **Brand typefaces** (established project rule, not a new owner decision): existing English and Khmer brand faces as registered in `public/brand/brand.css`, self-hosted as currently configured; Khmer as a first-class script; do not add fonts.
- **Features and journeys**: everything in `docs/product/*` — routes, capabilities, roles, auth, billing, plans, dashboard, docs navigation, admin, miniapp. Redesigning presentation is allowed; removing or breaking behaviour is not.
- **Accessibility baseline**: WCAG 2.2 AA gates, keyboard access, contrast, reduced motion, zoom.
- **Historical records**: `docs/audits/*`, `docs/design-system/PROPOSAL.md`, root `DESIGN.md`, `PRODUCT.md` are not edited to match new work.
- **Repo rules**: root `AGENTS.md`, dependency and production-config constraints apply regardless of design ambition.

## Requires owner decision

Ask before:

1. Selecting or mixing one of the unselected direction concepts (A/B/C) as the shipped design.
2. Changing a Confirmed decision (palette direction, name, typefaces, theme model).
3. Adopting official token numbers, type scales or the rubric as a standard.
4. Removing a capability, route, language or journey, or changing pricing/plan presentation logic.
5. Adding fonts, icon libraries, third-party UI kits or dependencies.
6. Changing production configuration, deployment, or anything outside the agreed code scope.
7. Making a change that would lower contrast below AA or break the Khmer baseline.

## How to exercise the freedom well

- **Replace, don't veneer.** If a layout fails the swap test, redesign its composition; changing the accent hue is not a redesign.
- **Start from content.** Derive layout from the page's real questions, copy length and states — not from a grid template.
- **Keep the product visible.** Use real RayuCode surfaces and commands; let the product be the image.
- **Complete first drafts before looking.** When creating an original page concept, finish the draft from `docs/product/*` and documents 01–02 before viewing the current site, screenshots or preview; then compare.
- **Show your evidence.** Before/after screenshots at 320/390/768/1280 in dark and light, English and Khmer, plus the completed review checklist.
- **Prefer fewer, stronger moves.** One clear composition idea per page beats five competing effects.
- **Leave the suite smarter.** When a review reveals a new generic pattern or an untested state, add it to [04-ANTI-AI-SLOP.md](04-ANTI-AI-SLOP.md) or the checklist rather than fixing only one page.

## Guardrail

Creative freedom never authorises bypassing the quality gates in [06-DESIGN-QUALITY-STANDARDS.md](06-DESIGN-QUALITY-STANDARDS.md), weakening tests, hiding failures or editing historical documents. If a proposed improvement conflicts with a protected item, stop and ask the owner.
