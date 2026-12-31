# RayuCode Design Documentation

Primary index and design handoff for **rayu-web** (public marketing, documentation, auth, account dashboard, staff admin, Telegram miniapp). Date: 2026-12-31. **Design authority only**: this suite defines design intent and never grants permission to modify code, dependencies, configuration, historical files or production, or to ship anything.

## Copy/paste assignment for an independent agent

```
Build one original page for RayuCode from docs/product/PAGE-REQUIREMENTS.md, USER-JOURNEYS.md and the brand rules in docs/creative-direction/01 and 02 only.
Do NOT open the current site, docs/audits screenshots, docs/design-system/preview or the directions preview before your first draft is complete.
Treat the existing layout as something to avoid, not a template to follow. Keep the confirmed brand identity while designing the composition yourself.
Verify at 320, 390, 768 and 1280 px, dark and light, English and Khmer, with screenshots and contrast/keyboard evidence.
Do not edit production code, dependencies or configuration unless explicitly requested.
```

## Start here (fresh agent)

1. Read this file in full. It defines authority, reading order and what you may change.
2. Read the product documents in `docs/product/` before touching behaviour: [FUNCTIONAL-REQUIREMENTS.md](product/FUNCTIONAL-REQUIREMENTS.md), [USER-JOURNEYS.md](product/USER-JOURNEYS.md), [PAGE-REQUIREMENTS.md](product/PAGE-REQUIREMENTS.md).
3. Read [01-DESIGN-PHILOSOPHY.md](creative-direction/01-DESIGN-PHILOSOPHY.md) and [02-BRAND-PERSONALITY.md](creative-direction/02-BRAND-PERSONALITY.md).
4. Read [03-VISUAL-DIRECTION.md](creative-direction/03-VISUAL-DIRECTION.md). The concepts are Draft and **no direction has been chosen yet**: do not ship a direction, token set or layout derived from one concept until the owner selects it. If creating a blind first draft, do **not** view the preview yet; see below.
5. Read [04-ANTI-AI-SLOP.md](creative-direction/04-ANTI-AI-SLOP.md), then [05-CREATIVE-FREEDOM.md](creative-direction/05-CREATIVE-FREEDOM.md).
6. Before building or reviewing, read [06-DESIGN-QUALITY-STANDARDS.md](creative-direction/06-DESIGN-QUALITY-STANDARDS.md) and [08-DESIGN-REVIEW-CHECKLIST.md](creative-direction/08-DESIGN-REVIEW-CHECKLIST.md).
7. Treat [07-DESIGN-REFERENCES.md](creative-direction/07-DESIGN-REFERENCES.md), `docs/audits/`, `docs/design-system/PROPOSAL.md` and the preview as **reference**, not instructions.
8. For an external or portable handoff, share [RayuCode-Design-Brief.docx](RayuCode-Design-Brief.docx) — Draft, not official until visual selection.
9. Track current progress, pending decisions and rollout checks in [PROJECT-CHECKLIST.md](PROJECT-CHECKLIST.md). The direction evaluation is an independent scoring exercise, not a selection: [review/COMPARISON.md](review/COMPARISON.md) (Word copy [review/COMPARISON.docx](review/COMPARISON.docx)) with the 144-case [review/evidence/matrix.csv](review/evidence/matrix.csv), interaction notes [review/evidence/INTERACTIONS.md](review/evidence/INTERACTIONS.md), and 19 specimen screenshots plus 5 before captures under `docs/review/evidence/`. It approves nothing and signs off no accessibility claim.

## Status vocabulary

| Label | Meaning | How to treat it |
| --- | --- | --- |
| **Confirmed** | Stated or approved by the owner. | Binding. Do not override without a new owner decision. |
| **Draft** | Proposal awaiting owner selection or approval. | Improve it, test it, but do not present it as official or hard-code it. |
| **Reference** | Historical evidence, audit, proposal, screenshot, preview, legacy root doc. | Use for facts and measured findings only. Never an authority for design intent. |

Owner-confirmed decisions (2026-12-31) — three choices:

1. Product name is **RayuCode** (one word, this casing).
2. Visual direction is a **refined Blue Aurora**: dark theme default, light theme supported, and white-label primary actions use a **darker accessible blue** with white labels.
3. **Current features and user journeys are preserved**; current visual composition is **not** preserved.

Current owner instruction for visual freedom (2026-12-31): future agents are **free to substantially improve** AI-generated design and MUST NOT treat the current UI or its visuals as the target.

Established project rule, not a new owner decision: the brand typefaces are the existing English display/body faces and Khmer brand faces already registered in `public/brand/brand.css`; Khmer is first-class. Reuse them; do not add fonts.

Draft (not confirmed): every proposed colour value, type size, spacing value, radius, rubric weight, 60% category floor and the 85-point target (rubric v2, [06](creative-direction/06-DESIGN-QUALITY-STANDARDS.md)), the three direction concepts A/B/C, and all proposals in `docs/design-system/PROPOSAL.md`. **No proposed number is official before owner selection.** This limitation applies only to proposed design measurements — not to WCAG thresholds, pricing, product facts or the Khmer rule.

## Authority table

Design authority only. What work may happen, and repo/tooling rules, come from the owner and root `AGENTS.md`; this suite adds no lockfile, commit or dependency rules. Highest listed level wins.

| Level | Source | Status | Governs |
| --- | --- | --- | --- |
| 1 | Owner decisions recorded in this suite | Confirmed | Brand name, palette direction, theme model, preserved journeys, visual freedom. |
| 2 | `docs/product/*` | Behavioural contract — source-derived with partial local mock evidence, not full product certification | Features, routes, roles, data, user journeys, page obligations. |
| 3 | `docs/creative-direction/*` | Draft | Philosophy, direction options, anti-slop tests, creative latitude, quality rubric, review process. |
| 4 | `docs/audits/*`, `docs/design-system/PROPOSAL.md`, `docs/design-system/preview/`, `docs/audits/evidence/*`, root `DESIGN.md` and `PRODUCT.md`, current UI | Reference only | Historical state and measured evidence. |

## Contradiction policy

1. Stop and locate both statements in this hierarchy rather than picking the one you read last.
2. A higher level wins. In particular, **behaviour beats visuals**: when a visual draft conflicts with a documented journey or page requirement, the journey wins.
3. Within the same level, the more recent dated owner decision wins over an older one; a specific rule wins over a general one; a Confirmed statement beats a Draft.
4. If a conflict would change a Confirmed decision, remove a journey, or choose between unreleased directions, **stop and ask the owner**. Do not resolve it silently.
5. Record the resolution where the work will be read (implementation notes or PR description). Never edit `docs/audits/*`, `docs/design-system/PROPOSAL.md`, root `DESIGN.md` or `PRODUCT.md` to make history agree with a new decision; write a dated superseding note in the relevant current doc instead.

**Legacy root documents.** `DESIGN.md` and `PRODUCT.md` are historical snapshots of the site before this suite. They are Reference only and are superseded where they conflict with this suite. Root `AGENTS.md` is **not** legacy: it remains binding for repo rules.

## Screenshots, previews and blind drafts

`docs/audits/evidence/*` (screenshots, CSVs), `docs/design-system/preview/` and the concepts at <http://127.0.0.1:3219/directions> illustrate, measure and compare. They are **NOT templates**: do not copy their composition, component styling or token values into `app/` until the owner selects a direction and approves the resulting specification. Screenshots of the current site are evidence of a problem, not a definition of the product.

- **Blind first draft (required for original concept work).** Before producing a new page concept, an agent MUST NOT view the current site, audit screenshots or the directions preview. Draft only from `docs/product/*` and documents 01–02, then optionally compare.
- **Optional preview review.** Reviewers MAY look at the preview as one input, but viewing is optional and is never a prerequisite for a draft.
- **Preview not running?** Restart it with `node docs/design-system/preview/start.mjs` (serves <http://127.0.0.1:3219>). It serves a throwaway copy and leaves the repo untouched.

## Document map

| Path | Status | Purpose |
| --- | --- | --- |
| [creative-direction/01-DESIGN-PHILOSOPHY.md](creative-direction/01-DESIGN-PHILOSOPHY.md) | Draft | Non-negotiable design principles. |
| [creative-direction/02-BRAND-PERSONALITY.md](creative-direction/02-BRAND-PERSONALITY.md) | Draft | Personality, voice and tonal boundaries. |
| [creative-direction/03-VISUAL-DIRECTION.md](creative-direction/03-VISUAL-DIRECTION.md) | Draft | Concepts A Precision Minimal, B Product Editorial, C RayuCode Native; homepage, docs, dashboard. No selection yet. |
| [creative-direction/04-ANTI-AI-SLOP.md](creative-direction/04-ANTI-AI-SLOP.md) | Draft | Generic-pattern catalogue and review tests. |
| [creative-direction/05-CREATIVE-FREEDOM.md](creative-direction/05-CREATIVE-FREEDOM.md) | Draft | What may change, what is protected, approval boundaries. |
| [creative-direction/06-DESIGN-QUALITY-STANDARDS.md](creative-direction/06-DESIGN-QUALITY-STANDARDS.md) | Draft | MUST/SHOULD/MAY contract, gates and proposed 100-point rubric (v2; v1 superseded in its revision history). |
| [creative-direction/07-DESIGN-REFERENCES.md](creative-direction/07-DESIGN-REFERENCES.md) | Reference | Sources and inspiration boundaries; nothing here is copied. |
| [creative-direction/08-DESIGN-REVIEW-CHECKLIST.md](creative-direction/08-DESIGN-REVIEW-CHECKLIST.md) | Draft | Operational review checklist and blank verdict. |
| [product/FUNCTIONAL-REQUIREMENTS.md](product/FUNCTIONAL-REQUIREMENTS.md) | Behavioural contract | Capabilities that must survive redesign. |
| [product/USER-JOURNEYS.md](product/USER-JOURNEYS.md) | Behavioural contract | End-to-end journeys and success conditions. |
| [product/PAGE-REQUIREMENTS.md](product/PAGE-REQUIREMENTS.md) | Behavioural contract | Per-page purpose and required content. |
| [RayuCode-Design-Brief.docx](RayuCode-Design-Brief.docx) | Draft | Portable handoff brief for external readers; not official until visual selection. |
| [audits/01-CURRENT-WEBSITE-AUDIT.md](audits/01-CURRENT-WEBSITE-AUDIT.md) … [audits/08-RECOMMENDATIONS.md](audits/08-RECOMMENDATIONS.md) | Reference | Current-state audit and evidence. |
| [design-system/PROPOSAL.md](design-system/PROPOSAL.md) | Reference | Earlier token proposal; candidate values only. |
| [PROJECT-CHECKLIST.md](PROJECT-CHECKLIST.md) | Draft | Progress roadmap: completed baseline, partial accessibility, review outputs, owner decisions, blind test, official sources, preservation and rollout checks. |
| [review/COMPARISON.md](review/COMPARISON.md) | Draft review | Independent scoring of A/B/C on the local gallery, not selection or approval. Evidence: [matrix.csv](review/evidence/matrix.csv) (144 measured cases), [INTERACTIONS.md](review/evidence/INTERACTIONS.md), 19 specimen + 5 before screenshots in `review/evidence/`. Word copy: [COMPARISON.docx](review/COMPARISON.docx). |

## Working rules for agents

- Design authority only: follow the owner's approved scope and root `AGENTS.md` for any repo or tooling rules; this suite adds none.
- SHOULD propose substantial improvements with evidence (screenshots at 320/390/768/1280 px, dark and light, English and Khmer) instead of polishing a weak layout.
- MUST NOT copy screenshots, previews, concept assets or current UI as a visual template.
- MUST produce blind first drafts before viewing the preview/current visuals when the task is an original page concept.
- MAY challenge Draft material with reasoned alternatives in new review notes.
