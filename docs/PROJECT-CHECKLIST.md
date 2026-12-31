# RayuCode Design Program — Project Checklist

> Draft working roadmap · Date: 2026-12-31 · Design authority: [README.md](README.md).
> This file records progress and evidence only. It grants no permission to change code, dependencies, configuration, historical files or production, and no row implies owner approval.
> Authority labels (Confirmed / Draft / Reference) follow [README.md](README.md); the delivery statuses below track progress, not authority.

## How to read the statuses

| Status | Meaning |
| --- | --- |
| **Done (draft)** | Artifact exists with evidence; the artifact itself is still a Draft until the owner ratifies it. |
| **Reference baseline** | Completed baseline measurement or history. Facts only; never a design target. |
| **Partial** | Coverage exists with stated gaps; do not treat as complete. |
| **Experimental** | Example or prototype; no approval, not production. |
| **Pending decision** | Waiting on the owner. |
| **Not started** | Planned after the owner decisions are made. |

## 1. Completed baseline and drafts

| Area | Authority | Owner | Status | Evidence | Notes |
| --- | --- | --- | --- | --- | --- |
| Owner decisions: name RayuCode; refined Blue Aurora; dark default, light supported; white-label primary blue; journeys preserved, composition not preserved | Confirmed | Owner | Done | [README.md](README.md) § Owner-confirmed decisions | Binding. No token value is approved by these decisions. |
| Product behaviour contract | Behavioural contract | Design suite | Done (source-derived) | [FUNCTIONAL-REQUIREMENTS.md](product/FUNCTIONAL-REQUIREMENTS.md), [USER-JOURNEYS.md](product/USER-JOURNEYS.md), [PAGE-REQUIREMENTS.md](product/PAGE-REQUIREMENTS.md) | Partial local mock evidence, not full product certification. Behaviour beats visuals. |
| Current-site audit, 8 reports + evidence | Reference | Audit pass | Reference baseline | [01-CURRENT-WEBSITE-AUDIT.md](audits/01-CURRENT-WEBSITE-AUDIT.md) … [08-RECOMMENDATIONS.md](audits/08-RECOMMENDATIONS.md), `audits/evidence/` | Snapshot at commit `3e20b55`. Not a design target. |
| Accessibility baseline audit | Reference, partial | Audit pass | Partial (see §2) | [07-ACCESSIBILITY-AUDIT.md](audits/07-ACCESSIBILITY-AUDIT.md) | Automated/heuristic only; no conformance claim. |
| Design token proposal | Reference draft | Design system | Reference baseline | [PROPOSAL.md](design-system/PROPOSAL.md) | Candidate values only; none approved. |
| Directions preview gallery A/B/C (local, isolated copy) | Experimental | Design system | Experimental | `docs/design-system/preview/` · <http://127.0.0.1:3219/directions> | Never a template; no direction chosen. |
| Direction concepts and creative rules (01–03, 05, 07) | Draft / Reference | Design suite | Done (draft) | [01-DESIGN-PHILOSOPHY.md](creative-direction/01-DESIGN-PHILOSOPHY.md), [02-BRAND-PERSONALITY.md](creative-direction/02-BRAND-PERSONALITY.md), [03-VISUAL-DIRECTION.md](creative-direction/03-VISUAL-DIRECTION.md), [05-CREATIVE-FREEDOM.md](creative-direction/05-CREATIVE-FREEDOM.md), [07-DESIGN-REFERENCES.md](creative-direction/07-DESIGN-REFERENCES.md) | A Precision Minimal, B Product Editorial, C RayuCode Native — none selected. |
| Anti-AI-slop catalogue | Draft | Design suite | Done (draft) | [04-ANTI-AI-SLOP.md](creative-direction/04-ANTI-AI-SLOP.md) | Flags, not blanket bans; 10 review tests. |
| Quality standards and rubric | Draft (v2) | Design suite | Done (draft, awaiting ratification) | [06-DESIGN-QUALITY-STANDARDS.md](creative-direction/06-DESIGN-QUALITY-STANDARDS.md) | Profile v2; supersedes v1 in the same file's revision history. Decision D2. |
| Review checklist | Draft | Design suite | Done (draft) | [08-DESIGN-REVIEW-CHECKLIST.md](creative-direction/08-DESIGN-REVIEW-CHECKLIST.md) | Aligned to 06 v2; separates 24 px WCAG AA minimum from the 44 px project preference. |

## 2. Accessibility: partial coverage in the baseline

Accessibility is **partial** in this program. The baseline audit measured automated and heuristic checks; it did not use a screen reader and does not certify WCAG conformance.

| Check | What was recorded | Status |
| --- | --- | --- |
| English browser matrix | 10 routes × 7 widths (320–1920) × 2 themes = 140 loads, all HTTP 200. Evidence: `audits/evidence/browser-matrix.csv` (140 rows). | Measured baseline |
| Khmer chrome matrix | 4 routes × 2 widths (390, 1280) × 2 themes = 16 loads. Evidence: `audits/evidence/browser-matrix-km.csv` (16 rows). | Measured baseline |
| Spot checks | 30 rows: keyboard walk (first 14 Tab stops, 5 routes, 1280 dark), reduced motion (6 routes, 390), skip-link/target activation (10 routes), 200% text-size heuristic (5 routes), mobile drawer (`/`, 390), contrast pairs (7 route/theme snapshots), docs skip-link focus. Evidence: `audits/evidence/browser-spotchecks.csv` (30 rows). | Measured baseline |
| Manual accessibility: screen reader, full keyboard journeys, zoom/reflow on every route, full Khmer route set | Not covered. Headless Chromium only; Khmer matrix is chrome on 4 routes. | Partial — production requirement, outside the gallery review |

## 3. Direction evaluation — independent scoring (not selection)

The evaluation is an **independent scoring exercise** of A, B and C on the local gallery. It is not a direction selection, not an approval, and not an accessibility sign-off. Reviewer scores and gate results are Draft judgment against rubric v2; no direction is chosen and no case is shippable.

| Artifact | Path | Content | Status (2026-12-31) |
| --- | --- | --- | --- |
| Evaluation report (Markdown) | [review/COMPARISON.md](review/COMPARISON.md) | A/B/C comparison, score matrix, measured vs judgment evidence, prototype scope | Delivered draft |
| Evaluation report (Word) | [review/COMPARISON.docx](review/COMPARISON.docx) | Portable copy of the comparison | Delivered draft |
| Evidence matrix | [review/evidence/matrix.csv](review/evidence/matrix.csv) | **144 measured cases** (3 directions × 3 surfaces × 4 widths × 2 languages × 2 themes), lowercase case ids (`a-home`, `b-docs`, `c-dashboard`, …) | Delivered |
| Screenshots — specimens | `review/evidence/{a,b,c}-{home,docs,dashboard}-{en-dark-1280,km-light-390}.png` | **19 full specimen captures** (A 6, B 6, C 7, including C home Khmer at 1280 dark) | Delivered |
| Screenshots — before | [review/evidence/before/](review/evidence/before/) | **5 before-change captures** (`a-home`, `c-home` at 1280 en dark; `b-docs`, `c-dashboard` at 390 km light; `c-home` at 1280 km dark) | Delivered |
| Interaction evidence | [review/evidence/INTERACTIONS.md](review/evidence/INTERACTIONS.md) | Keyboard, focus, copy/live region, theme/language, step/range and reduced-motion observations | Delivered |

**Profile used for the evaluation (Draft v2):** Hierarchy 15, Typography 15, Layout 15, UX 15, Identity 10, Originality 10, Accessibility 10, Responsive 5, Interaction & motion 5 = 100; Performance & finish is a qualitative check outside points. Target 85/100 **and** each category ≥ 60% of its weight **and** all five gates independently pass; UNKNOWN or FAIL blocks approval. The comparison reports scores; regardless of the total, unresolved gates block approval. The profile is a Draft, not an official standard, and no WCAG certification is implied.

## 4. Pending decisions

| ID | Decision | Owner | Blocks | Status |
| --- | --- | --- | --- | --- |
| D1 | Select direction **A Precision Minimal**, **B Product Editorial** or **C RayuCode Native** (or request rework) | Owner | Token approval, production implementation | Awaiting owner — no selection |
| D2 | Ratify rubric v2: weights, 60% floors, 85 target, five gates, Performance & finish as unscored qualitative check | Owner | Official review scoring | Awaiting owner — Draft |
| D3 | Approve tokens, type scale, spacing and component spec for the selected direction | Owner | Any design change to `app/` | Awaiting owner |
| D4 | Approve production implementation and rollout scope for rayu-web | Owner | Production changes | Awaiting owner |
| D5 | Decide accessibility remediation scope for the current site (baseline gaps in §2) | Owner | Production accessibility work | Awaiting owner |

## 5. Agent blind test

Requirement: [README.md](README.md) § Screenshots, previews and blind drafts and [08-DESIGN-REVIEW-CHECKLIST.md](creative-direction/08-DESIGN-REVIEW-CHECKLIST.md) § A. Status: **not yet recorded** — no blind-test artifact exists in `docs/` at this date.

- [ ] Brief gives the agent only `docs/product/*` and creative-direction 01–02 (the copy/paste assignment in README).
- [ ] Agent does not open the current site, `docs/audits` screenshots, `docs/design-system/preview` or the directions preview before the first draft is complete.
- [ ] First draft saved and dated before any preview view.
- [ ] Optional preview comparison only after that point; what was viewed and when is recorded.
- [ ] Result recorded honestly, including any leak; a failure is fixed before review approval.

## 6. Official source documentation

| Source | Role | Link |
| --- | --- | --- |
| W3C WCAG 2.2 Recommendation (12 December 2024) | Normative accessibility requirements | <https://www.w3.org/TR/WCAG22/> |
| Understanding SC 2.5.8 Target Size (Minimum) | 24×24 CSS px minimum, Level AA, with exceptions | <https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html> |
| Understanding SC 2.5.5 Target Size (Enhanced) | 44×44 CSS px, Level AAA — context for the 44 px project preference | <https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html> |
| How to Meet WCAG 2.2 (Quick Reference) | Filterable criteria and techniques | <https://www.w3.org/WAI/WCAG22/quickref/> |
| [07-DESIGN-REFERENCES.md](creative-direction/07-DESIGN-REFERENCES.md) | Verified source list and boundaries | Repo |
| [docs/product/](product/FUNCTIONAL-REQUIREMENTS.md) | Behavioural contract and journeys | Repo |
| Root [`AGENTS.md`](../AGENTS.md) | Repo rules; Next.js guide in `node_modules/next/dist/docs/` is required reading before app code changes | Repo |

## 7. Historical preservation

| Item | Treatment | Current state |
| --- | --- | --- |
| `docs/audits/*` and evidence CSVs | Reference; never edited to match new decisions | Unchanged by the docs work |
| [design-system/PROPOSAL.md](design-system/PROPOSAL.md) | Reference draft | Unchanged |
| Root `DESIGN.md`, `PRODUCT.md` | Legacy snapshots, superseded, Reference only | Preserved, not edited |
| Rubric v1 weights | Superseded transparently, never owner-approved | Recorded in § Rubric revision history of [06](creative-direction/06-DESIGN-QUALITY-STANDARDS.md) |
| Working tree | Pre-existing dirty `next-env.d.ts`, `package-lock.json`; `docs/` is untracked new work | Verified with `git status` on 2026-12-31; not modified or reverted |
| Code, dependencies, config, production | Out of scope for the design suite | No changes made; no commits |

## 8. Rollout checks (after D1–D4) — not started

- [ ] D1 direction selection and D2 rubric ratification recorded with date and owner in [README.md](README.md) and [06](creative-direction/06-DESIGN-QUALITY-STANDARDS.md).
- [ ] Token and component spec written only for the selected direction; unselected A/B/C stay Experimental/Reference.
- [ ] Prototype-scope review opened with scope stated; criteria that exist only in production recorded as "Not demonstrated in prototype — production requirement" ([06](creative-direction/06-DESIGN-QUALITY-STANDARDS.md) § Review scope).
- [ ] Production implementation limited to the approved spec; no route, role or language removed against [USER-JOURNEYS.md](product/USER-JOURNEYS.md).
- [ ] Production-scope review on the real site: five gates PASS independently, rubric v2 total ≥ 85 with every category ≥ its 60% floor, no UNKNOWN, qualitative Performance & finish recorded.
- [ ] Manual accessibility verification (screen reader, full keyboard journeys, 200% zoom/reflow on all reviewed routes, full Khmer route matrix) before any AA claim; automated results are not certification.
- [ ] Owner sign-off and rollout plan; the design suite itself never authorizes production changes.

## 9. Checklist verification (2026-12-31)

- Relative links above resolve to existing files, including the evaluation report, Word copy, evidence matrix and interaction evidence in §3.
- Arithmetic: rubric v2 weights sum 15+15+15+15+10+10+10+5+5 = 100 and floors sum 60; baseline loads 140 + 16 = 156; spot-check rows 30; review matrix 144 cases (144 data rows + 1 header in `matrix.csv`); delivered PNGs 19 specimens + 5 before = 24.
- Checks run with no external requests; the local preview server was not restarted or stopped; no app code was touched.
