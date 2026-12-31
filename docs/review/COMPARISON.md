# RayuCode Direction Concepts — Comparison and Expert Review

**Status:** Final evaluation against the frozen UI snapshot (2026-12-31, 11:01 UTC), final captures (18:02–18:06 local) and the verified 32-row dashboard rerun plus independent exact-2× run (18:10 local). **Scope:** prototype — local gallery only (`http://127.0.0.1:3219/directions`, copy of `docs/design-system/preview/app/directions/`). **Date:** 2026-12-31. **Owner selection:** none; A, B and C remain Draft.
**Authority:** [docs/README.md](../README.md), [03-VISUAL-DIRECTION.md](../creative-direction/03-VISUAL-DIRECTION.md), [04-ANTI-AI-SLOP.md](../creative-direction/04-ANTI-AI-SLOP.md), [06-DESIGN-QUALITY-STANDARDS.md](../creative-direction/06-DESIGN-QUALITY-STANDARDS.md) (Draft rubric v2), [08-DESIGN-REVIEW-CHECKLIST.md](../creative-direction/08-DESIGN-REVIEW-CHECKLIST.md). This review approves nothing and certifies no WCAG conformance.

> **Draft, not an official standard.** The 85 target, category weights and gate verdicts are proposed review measurements awaiting owner ratification; only the WCAG thresholds quoted in the gates are requirements. Scope is **prototype**: criteria that exist only in the shipped product are recorded as **Not demonstrated in prototype — production requirement** and never count as a pass.

## Summary and recommendation (read first)

- **No direction is approved.** No case reaches 85, and every concept has at least two gates not PASS (Gate 1 journey parity and Gate 2 AA are UNKNOWN; 06 v2 blocks approval on any non-PASS gate).
- **Ranking (prototype):** **B — Product Editorial** leads on comprehension and craft (b-home 81, b-docs 81, b-dashboard 78); **C — RayuCode Native** is second with the strongest identity and originality (c-home 78, c-docs 79, c-dashboard 76); **A — Precision Minimal** is the most direct for CLI evaluation and daily operations but the most generic (a-home 75, a-docs 77, a-dashboard 75).
- **One-choice recommendation per surface (judgment, not authorization):** **Home → B — Product Editorial**; **Docs → A — Precision Minimal**; **Dashboard → A — Precision Minimal**. If the owner must choose one governing direction (03 §1), **B** has the highest cross-surface total (240 vs 233 C, 227 A) and the cleanest measured bill of health; **A** is the safest production route; **C** should be retained only with restraint on its glow/gradient.
- **What stands between the gallery and approval:** production journey parity (Gate 1), full AA evidence — an assistive-technology pass and broader contrast coverage for C (Gate 2) — plus human five-second and native Khmer language reviews. Measured reflow is clean: 144/144 rows show no document or specimen overflow at 100%, under the CSV enlargement stress, and in the independent exact-2× run.

## 1. Rubric and approval rule (06 v2)

| Category | Max | 60% floor |
| --- | ---: | ---: |
| Hierarchy / Typography / Layout / UX (each) | 15 | 9 |
| Identity / Originality / Accessibility (each) | 10 | 6 |
| Responsive / Interaction & motion (each) | 5 | 3 |

Total 100; pass requires **≥ 85**, every category at/above its floor, and **all five gates PASS**; UNKNOWN or FAIL blocks. Scores are reviewer judgement calibrated to 06 v2; measured facts from the evidence files are cited separately. Performance & finish is a 0-point qualitative check under v2: **CONCERN** for all three — runtime is clean (0 console/network errors), but draft hard-coded colours remain and C's glow filter is finish debt. No timing or speed claim is made.

## 2. Score matrix

| Concept | Hierarchy | Type | Layout | UX | Identity | Originality | A11y | Responsive | Motion | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| a-home | 12 | 13 | 12 | 11 | 6 | 6 | 8 | 4 | 3 | 75 |
| a-docs | 13 | 13 | 12 | 12 | 6 | 6 | 8 | 4 | 3 | 77 |
| a-dashboard | 12 | 13 | 12 | 11 | 6 | 6 | 8 | 4 | 3 | 75 |
| b-home | 13 | 13 | 13 | 11 | 8 | 8 | 8 | 4 | 3 | 81 |
| b-docs | 13 | 13 | 13 | 11 | 8 | 8 | 8 | 4 | 3 | 81 |
| b-dashboard | 12 | 13 | 12 | 11 | 8 | 7 | 8 | 4 | 3 | 78 |
| c-home | 12 | 13 | 11 | 11 | 9 | 8 | 7 | 4 | 3 | 78 |
| c-docs | 12 | 13 | 12 | 11 | 9 | 8 | 7 | 4 | 3 | 79 |
| c-dashboard | 12 | 12 | 12 | 11 | 8 | 7 | 7 | 4 | 3 | 76 |

**Math check (row sums):** a-home 12+13+12+11+6+6+8+4+3 = **75**; a-docs 13+13+12+12+6+6+8+4+3 = **77**; a-dashboard **75**; b-home 13+13+13+11+8+8+8+4+3 = **81**; b-docs **81**; b-dashboard 12+13+12+11+8+7+8+4+3 = **78**; c-home 12+13+11+11+9+8+7+4+3 = **78**; c-docs 12+13+12+11+9+8+7+4+3 = **79**; c-dashboard 12+12+12+11+8+7+7+4+3 = **76**. Every row is out of 100 and every category is above its 60% floor; **no total reaches 85**.

## 3. Evidence (final snapshot)

**Final screenshots (18 + 1):** all in [evidence/](evidence/), naming `<case>-<lang-theme-width>.png`.
- **a:** [a-home-en-dark-1280](evidence/a-home-en-dark-1280.png) · [a-home-km-light-390](evidence/a-home-km-light-390.png) · [a-docs-en-dark-1280](evidence/a-docs-en-dark-1280.png) · [a-docs-km-light-390](evidence/a-docs-km-light-390.png) · [a-dashboard-en-dark-1280](evidence/a-dashboard-en-dark-1280.png) · [a-dashboard-km-light-390](evidence/a-dashboard-km-light-390.png)
- **b:** [b-home-en-dark-1280](evidence/b-home-en-dark-1280.png) · [b-home-km-light-390](evidence/b-home-km-light-390.png) · [b-docs-en-dark-1280](evidence/b-docs-en-dark-1280.png) · [b-docs-km-light-390](evidence/b-docs-km-light-390.png) · [b-dashboard-en-dark-1280](evidence/b-dashboard-en-dark-1280.png) · [b-dashboard-km-light-390](evidence/b-dashboard-km-light-390.png)
- **c:** [c-home-en-dark-1280](evidence/c-home-en-dark-1280.png) · [c-home-km-light-390](evidence/c-home-km-light-390.png) · [c-docs-en-dark-1280](evidence/c-docs-en-dark-1280.png) · [c-docs-km-light-390](evidence/c-docs-km-light-390.png) · [c-dashboard-en-dark-1280](evidence/c-dashboard-en-dark-1280.png) · [c-dashboard-km-light-390](evidence/c-dashboard-km-light-390.png)
- **Supplementary Khmer verification:** [c-home-km-dark-1280](evidence/c-home-km-dark-1280.png) (added to confirm the Khmer hero fix at desktop width).

**Files:** [evidence/matrix.csv](evidence/matrix.csv) — 144 rows, 3 directions × 3 surfaces × 2 languages × 2 themes × 4 widths (320/390/768/1280), including font-enlargement stress columns (parent-first doubling, distinct from the independent exact-2× run), target sizes, heading outline, duplicate IDs, contrast pairs and console/network results. [evidence/INTERACTIONS.md](evidence/INTERACTIONS.md) records the workflow/interaction checks. [evidence/before/](evidence/before/) holds four pre-change snapshots (a-home 1280, b-docs 390, c-home 1280, c-dashboard 390). Preview source reviewed: `Concept.jsx`, `concept.css`, `page.jsx`, `gallery.css` (gallery chrome excluded from scoring).

**Measured facts (matrix.csv):**
- All 144 rows HTTP 200; **0 console errors, 0 network errors, 0 cancelled requests**; `h1_count = 1` everywhere, **0 duplicate IDs**.
- **Horizontal overflow at 100%: 0 rows at any width** for any concept (320/390/768/1280). **Font-enlargement checks:** the CSV's `200` columns are an enlargement stress that doubles font sizes parent-first, so inherited text can exceed 2×; after the 32-row dashboard rerun the corrected total is **144/144 rows with 0 overflow, 0 zoom-clipped or out-of-bounds text flags**. A separate **independent exact-2× run** (font sizes snapshotted, then doubled on `.rds-root` and descendants in Chrome with reduced motion, both themes/scripts at 320/390/768/1280) confirmed **144/144 cases with no document or specimen horizontal overflow (1 px tolerance) and no browser errors**. The 32/32 post-fix A/C dashboard cases reran with 0 overflow and 0 network errors; the two earlier +8 px cases and six tick observations are resolved.
- **Contrast:** A 1912 measured pairs (min 5.57), B 1976 (min 5.04), C 64 (min 6.09); **0 below AA / 0 below 3:1**. C's pair coverage is much thinner than A/B and needs extension before production.
- **Targets:** 0 below 24×24 anywhere. Below 44×44: A 48 (1 per load), B 48 (1 per load), C 120 (2.5 per load; 96 of them buttons — the 40 px range tabs and pills).
- **Khmer text:** 8 rows per concept flag a single 13 px docs step-meta span (`ជំហាន 1 នៃ 3 : ដំឡើង`) which the capture owner identifies as screen-reader-only `.rds-sr` text, not visible; visible Khmer labels are raised to 14 px with 1.45 heading / 1.7–1.75 body leading (`concept.css:545–570`). No human Khmer language review has been done.
- **Interaction verification (manual run in the gallery shell):** the shell's “Skip to preview” link works; keyboard operation and the Copy failure-recovery path (error feedback + live region) were verified; `prefers-reduced-motion` disables animation/transition; [evidence/INTERACTIONS.md](evidence/INTERACTIONS.md) records the interaction checks.

**Fixes verified between `evidence/before/` and the final screenshots:**
- **B dashboard:** the oversized decorative pull-quote is gone; **Recent sessions** (three rows with counts) now occupies that block (`b-dashboard-en-dark-1280.png`). The removal test now passes.
- **C dashboard:** the chart is smaller (420×122 viewBox) with an x-axis, a readout (“Requests per period: high 37 low 9 latest 37”, bucket note), a “View chart data” disclosure backed by a real table, and “By model” bars; gradients remain (`c-dashboard-en-dark-1280.png`, `c-dashboard-km-light-390.png`).
- **C home Khmer:** the 1280 px dark hero now renders title and lead cleanly separated (`c-home-km-dark-1280.png`); the 360 px light capture also holds (`c-home-km-light-390.png`). The pre-change collision is fixed.
- **Common:** the install command now wraps (`white-space: pre-wrap; overflow-wrap: anywhere`, `concept.css:161`) instead of clipping at 360 px; charts across A, B and C provide a “View chart data” disclosure (`ChartTable`, `Concept.jsx:261–284`) with caption, scoped headers and a focusable scroll region; nav, side buttons, TOC, step buttons and data summaries are 44 px (range tabs and C pills remain 40 px); Khmer rules set 14 px labels and taller leading.

## 4. Concept findings

### A — Precision Minimal (75 / 77 / 75)
**Strengths.** Headline “A coding agent that shows its work.” delivers the shortest honest path to install: copyable command, workbench with numbered Plan/Apply/Verify tabs, one blue primary action, and a compact manual-style docs page (Guide steps + On this page TOC) with the most direct lookup of the three. The dashboard is a tight ledger: big 148, day-labelled bars with every value, recent sessions, share-by-model percentages and a data-table disclosure.
**Deductions.** **Identity 6, Originality 6:** terminal chrome and near-black workbench carry the job, but nothing RayuCode-specific survives a logo swap; the preview source still assigns mono to A's wordmark/nav (`concept.css:198–199`), against the A brief's "mono never substitutes for brand faces" and should be removed. **UX 11 on home:** models/subagents/MCP/credits and the download/plans/account entries required by brief A1 are absent; the prototype stops at docs and dashboard. **A11y 8:** measured contrast, targets ≥ 24, sr data tables, focus ring and reduced motion are in place; the shell has the skip link (concepts need their own in production), the 40 px range control misses the 44 px preference, and keyboard/copy-error paths were manually verified. **Responsive 4:** 0 overflow at every width, CSV stress and exact-2× clean.
**Anti-slop:** swap **FAIL**; squint, grayscale, removal, content-first, evidence PASS; five-second clarity judged adequate in review (human test not run); state PARTIAL (copy/step/range only; no empty/loading/error); Khmer PASS at 390/1280 with sr-only 13 px exception; keyboard verified manually; tracked uppercase eyebrow is the one flagged pattern to justify or remove.

### B — Product Editorial (81 / 81 / 78)
**Strengths.** Strongest surface system: 94 px brand-display opening, standfirst, install command and numbered contents side by side; night-edition dark and day-edition light are distinct rather than inverted; docs read as an edited manual; the dashboard now pairs “Usage” + 148 + value-labelled bars with recent-session rows and the chart-data disclosure. Measured bill of health is the cleanest: 1976 contrast pairs with 0 below AA (min 5.04), zero overflow at every width at 100% and under every enlargement check, 0 targets below 24 (one 40 px range control below 44).
**Deductions.** **Hierarchy 13 / UX 11:** the headline “Watch it plan. Approve each edit. Read the diff.” is memorable but names the product only in the standfirst — a slower first read — and the home still lacks plans/models/account/download entries from B1. **Typography 13:** 10.5 px tracked uppercase kickers (`concept.css:295`) sit below 12 px and use the eyebrow pattern; muted chapter numerals need a contrast check (measured pairs are clear overall). **Originality 8:** editorship is distinctive on type and pacing, but the plan→apply→verify story is interchangeable (swap borderline). **A11y 8 / Responsive 4:** strong measured evidence; shell skip link, manual keyboard and Copy failure recovery verified, 40 px range control remains below the 44 px preference.
**Anti-slop:** swap **PARTIAL**; squint, grayscale, removal (after the dashboard change), content-first, evidence PASS; five-second clarity relies on standfirst + command in review (human test not run); state PARTIAL; Khmer PASS with sr-only 13 px exception; keyboard verified manually.

### C — RayuCode Native (78 / 79 / 76)
**Strengths.** Headline “Every task leaves a trail you can read.” anchors the only genuinely ownable world: fox-inspired junction path with focusable flow nodes (real buttons, Enter/Space, `aria-pressed`; compact art labelled), pill-switched step card, docs stop rail, and a dashboard trail that now exposes x-axis labels, high/low/latest readout, bucket note and a full “View chart data” table. Khmer leading is fixed and verified at both 390 and 1280; identity 9, originality 8 — swap test passes.
**Deductions.** **Layout 11 / Hierarchy 12:** at 1280 the diagram still takes nearly half the page while the real steps sit in a small card below, and the dashboard chart remains oversized relative to the three numbers it carries (the share-by-model bars are stronger). **Originality/Identity drift:** the radial blue-purple glow, cyan→purple trail, blue→purple model bars and orb echo the flagged "blue-purple radial glow" and "purple/cyan neon" patterns; the geometry earns its place, so either justify the glow as a focal marker for the active node or reduce it to one Blue Aurora accent. **A11y 7:** contrast pairs are only 64 (all pass, min 6.09) versus ~1900 for A/B — expanded coverage needed; 2.5 controls below 44 px per load; the active-node 2.4 s `rds-pulse` still loops (off under reduced motion); charts have a disclosure table, but C's visible per-day values remain limited to the readout. **Responsive 4:** 0 overflow at every width; the Sunday tick `អាទិត្យ` clip seen before the final rerun is resolved (0 clipped flags, 32/32 dashboard rerun clean).
**Anti-slop:** swap **PASS**; squint/grayscale **PARTIAL** (glow carries structural focus); removal PARTIAL (keep only branches tied to real state); five-second clarity judged adequate in review but the art adds a beat (human test not run); content-first, evidence PASS; state PARTIAL; Khmer PASS; keyboard verified manually; glow/gradient/looping pulse unjustified.

## 5. Gates 1–5 (prototype scope; any non-PASS blocks approval)

| Gate | A — Precision Minimal | B — Product Editorial | C — RayuCode Native |
| --- | --- | --- | --- |
| **1 Journey preservation** | **UNKNOWN — not demonstrated in prototype, production requirement.** Gallery shows evaluate→install docs→dashboard only; auth, downloads, plans/models, search, copy-page, API keys and other dashboard modules absent. | **UNKNOWN** — same common scope; B1 home links (plans/models/account/download) missing. | **UNKNOWN** — same common scope; docs rail shows a branch choice but no persistent search/copy-page/real prev-next. |
| **2 Accessibility AA** | **UNKNOWN (full AA pending).** Contrast 1912 pairs 0 below AA (min 5.57); targets 0 below 24, 1 below 44 per load; h1=1; focus ring, live region, reduced motion, chart data tables; manual keyboard, shell skip link and Copy failure recovery verified; 144/144 reflow clean at 100%, CSV stress and exact 2×. Gaps: no assistive-technology run; production pages need their own skip link. | **UNKNOWN (full AA pending).** Contrast 1976 pairs, min 5.04, 0 below AA; targets 0 below 24, 1 below 44; h1=1; focus ring, live region, reduced motion, chart disclosure; manual keyboard, shell skip link and Copy failure recovery verified; 144/144 reflow clean. Gap: no assistive-technology run; production skip link. | **UNKNOWN (full AA pending).** Contrast only 64 pairs (min 6.09, 0 below AA); targets 0 below 24, 2.5 below 44 per load; h1=1; focus ring, live region, reduced motion, chart disclosure; manual keyboard, shell skip link and Copy failure recovery verified; 144/144 reflow clean. Gaps: assistive-technology run; thin contrast coverage; looping pulse. |
| **3 Khmer readiness** | **PASS (prototype).** Final 390 km light clean; Khmer labels raised to 14 px (only a docs sr-only 13 px span flagged); zero tracking/uppercase; taller leading; `lang` verified. Human Khmer review outstanding. | **PASS (prototype).** Same measured basis; drop cap cancelled for Khmer; 390 km light and 1280 km clean; taller leading; `lang` verified. Human Khmer review outstanding. | **PASS (prototype).** Hero collision fixed and verified at 1280 km dark and 390 km light; Khmer 14 px labels and 1.45 heading leading; `lang` verified; Sunday tick fixed in the verified rerun. Human Khmer review outstanding. |
| **4 Theme integrity** | **PASS (prototype).** Dark default + light complete; both themes render for all 48 rows; 0 contrast pairs below AA (min 5.57); white-label CTA uses `#005bd4` with white label. Tokenising draft hard-coded colours is a production requirement. | **PASS (prototype).** Both themes complete; 0 below AA (min 5.04); same CTA colour. Tokenisation is a production requirement. | **PASS (prototype).** Both themes complete; 0 below AA in the 64 pairs measured (min 6.09). Theme-specific gradient/glow values must be tokenised; extend contrast coverage in production. |
| **5 Functional truth** | **PASS (prototype).** 144/144 HTTP 200, 0 console errors, 0 failed/cancelled requests; synthetic dashboard data labelled; chart values match the hidden/visible tables; no invented claims. Empty/loading/error states remain production requirements. | **PASS (prototype).** Same clean runtime; quote removed in favour of labelled recent-session data; no invented claims. States remain production requirements. | **PASS (prototype).** Same clean runtime; diagram is illustrative and synthetic data labelled; chart readout matches the data table. States remain production requirements. |

**Common scope:** 4 widths × 2 languages × 2 themes are measured, but only 1280 en dark and 390 km light are captured as screenshots (plus one 1280 km dark extra); Gate 1 stays UNKNOWN for production, Gate 2 stays UNKNOWN pending an assistive-technology pass and full-AA confirmation (including C's contrast coverage). All dashboard retests are complete and clean. **No concept passes all five gates; no direction is approved.**

## 6. Per-surface recommendations (retain / change)

| Surface | One-choice judgment | Retain | Change next |
| --- | --- | --- | --- |
| **Home** | **B — Product Editorial** | B's display-face opening, standfirst + install side by side, contents list, chapter pacing, verified Khmer leading. | B: add a plain what/who/where line beside the headline for the five-second test, add plans/download/account entries, raise the 10.5 px kicker size, remove the eyebrow repetition. A: brand-face wordmark/nav cleanup and the missing A1 facts/links; push workbench past the generic hero. C: justify or tone down the hero glow/gradient, map every node to real state, replace the looping pulse with a one-shot. |
| **Docs** | **A — Precision Minimal** | A's step rail + article + On-this-page TOC, numbered steps and copyable wrapped command — the most direct lookup with the fewest diversions. | All: add search, copy-page, previous/next before production parity. A: 44 px range/next targets where needed, brand-face cleanup. B: keep chapter numerals and measure; check muted numeral/kicker contrast. C: keep the stop rail honest and secondary to the numbered steps; expose any diagram as text. |
| **Dashboard** | **A — Precision Minimal** | A's compact ledger: big request total, day-labelled bar values, sessions, share-by-model, data disclosure — the clearest read for daily operations. | All: loading/empty/error states, defined range/bucket semantics, expanded contrast coverage. A: replace the 40 px range toggle, add one explicit next action. B: keep editorial title + factual session rows; trim large-number dominance. C: reduce chart-to-information ratio, remove or justify the glow/gradient, raise pill/range targets. |

**Cross-cutting before any direction is approved:** production journey/state coverage (Gate 1); assistive-technology/full-AA confirmation; extend C's contrast pair coverage from 64 to the A/B level; tokenise draft colours after selection; a human five-second test and a native Khmer review; keep 44 px controls consistent (C pills/range, A/B range 40 px).

## 7. Checklist A–I coverage

Statuses: **PASS** (prototype evidence sufficient) · **PARTIAL** (gaps listed) · **FAIL** (observed) · **UNKNOWN** (not evidenced; blocks approval) · **N/A** (reason).

| Section / item | A | B | C | Evidence or N/A reason |
| --- | --- | --- | --- | --- |
| A Scope, no unrelated changes; AGENTS.md followed | PASS | PASS | PASS | Review read-only under `docs/review/`. |
| A No draft direction/token/rubric called official; owner not selected | PASS | PASS | PASS | Status and §1. |
| A Product behaviour / no journey removed | UNKNOWN | UNKNOWN | UNKNOWN | Prototype only — production requirement. |
| A Blind first-draft rule | N/A | N/A | N/A | Existing gallery reviewed; not original concept work. |
| B Five-second clarity | UNKNOWN | UNKNOWN | UNKNOWN | No human five-second test; reviewer judgement only (A/C read clear; B relies on standfirst + command). |
| B Content order; structure survives without template | PASS | PASS | PARTIAL | C diagram competes with steps at 1280. |
| B RayuCode voice; no invented metrics/urgency | PASS | PASS | PASS | Synthetic data labelled. |
| B Actions unambiguous; empty/loading/error/disabled/success states | PARTIAL | PARTIAL | PARTIAL | Copy, step, range states only; remaining states production requirement. |
| B Errors explain what/why/next | PASS | PASS | PASS | Copy failure path shows recovery feedback + live region (manually verified); form errors are production requirements. |
| B Links/nav/location resolve | PASS | PASS | PASS | `aria-current` and working surface switching; 0 failed requests. |
| C Display face valid weight, no faux bold | PASS | PASS | PASS | `font-weight:400; font-synthesis-weight:none`; B drop cap off for Khmer. |
| C Body/UI face, semantic scale, mono/tabular values | PASS | PASS | PASS | Shared tokens; B kicker 10.5 px noted. |
| C Measure ≤ 72ch Latin / ~60ch Khmer | PASS | PASS | PASS | CSS `ch` limits; verified at 390 captures. |
| C Khmer leading/size/no uppercase/tracking | PASS | PASS | PASS | Final captures clean; 14 px Khmer rules; one docs sr-only 13 px span excluded. |
| C Font-enlargement stress + exact 2× | PASS | PASS | PASS | 144/144 rows: 0 overflow, 0 clipped flags after the 32-row rerun; independent exact-2× run 144/144 no document/specimen overflow (1 px tolerance), no browser errors. |
| D Composition specific (swap test) | FAIL | PARTIAL | PASS | §4. |
| D Squint + grayscale hierarchy | PASS | PASS | PARTIAL | C glow does structural work. |
| D Breakpoints/alignment, no h-scroll | PASS | PASS | PASS | 0 horizontal overflow at 320/390/768/1280 for all 144 rows. |
| D Targets ≥ 44 px where required | PARTIAL | PARTIAL | PARTIAL | 0 below 24 anywhere; below 44: 48 / 48 / 120 occurrences (range 40 px; C pills 40 px). |
| D Docs/dashboard density; code/tables wrap or scroll | PASS | PASS | PARTIAL | Commands wrap; C chart large for three values. |
| E Blue as action/link/focus only; status semantic | PASS | PASS | PARTIAL | C gradient/glow decorates. |
| E Dark default + light complete | PASS | PASS | PASS | 144 rows both themes; screenshots dark + km light. |
| E Accessible white-label blue/white CTA; AA pairs | PASS | PASS | PARTIAL | A/B ~1900 pairs clean (min 5.57/5.04); C only 64 pairs clean (min 6.09) — extend. |
| E Focus ring visible, never removed | PASS | PASS | PASS | Shared `:focus-visible`; not screenshot-verified in every state. |
| E Imagery truthful; Khmer/Latin share tokens | PASS | PASS | PASS | No stock imagery; labelled synthetic/illustrative. |
| F Keyboard journey, skip link, landmarks, one H1 | PARTIAL | PARTIAL | PARTIAL | h1=1, landmarks/ARIA present; shell “Skip to preview” link works; manual keyboard path verified; AT run and concept-level production skip link pending. |
| F Alt text; icon roles; chart tables; not colour-only | PASS | PASS | PASS | SVG roles/labels; `aria-hidden` icons; “View chart data” tables; text states. |
| F Reduced motion honoured; no autoplay/loop | PASS | PASS | PARTIAL | Global override; C loops active-node pulse when motion allowed. |
| F Contrast/focus/semantics audited | PARTIAL | PARTIAL | PARTIAL | Matrix contrast 0 below AA; no screen-reader run; C 64 pairs only. |
| G Transitions short with a job | PASS | PASS | PASS | 0.15–0.3 s feedback; `rds-rise` on content change. |
| G Nothing loops/plays on load without a job | PASS | PASS | FAIL | C active-node infinite 2.4 s pulse. |
| G No console errors/failed requests; fonts clean | PASS | PASS | PASS | 0 console, 0 network, 0 cancelled requests; self-hosted fonts only. |
| G No layout shift measurement | UNKNOWN | UNKNOWN | UNKNOWN | Not measured. |
| H Swap test | FAIL | PARTIAL | PASS | §4. |
| H Five-second test (human) | UNKNOWN | UNKNOWN | UNKNOWN | Not run; reviewer judgement only. |
| H Squint, grayscale, removal, content-first | PASS | PASS | PARTIAL | B quote removal verified; C art tied to real state only. |
| H State test | PARTIAL | PARTIAL | PARTIAL | Happy state + range/step only. |
| H Khmer test | PASS | PASS | PASS | Final 390 light + 1280 dark (C) clean; matrix 0 overflow; human Khmer review outstanding. |
| H Keyboard test | PARTIAL | PARTIAL | PARTIAL | Manual keyboard path and shell skip link verified; assistive-technology transcript not run. |
| H Evidence test; flagged patterns justified or removed | PASS / PARTIAL | PASS / PARTIAL | PASS / FAIL | No invented metrics; A eyebrow + mono rule, B 10.5 px kicker, C glow/gradient/pulse. |
| I Screenshots 320/390/768/1280 × themes × scripts | PARTIAL | PARTIAL | PARTIAL | 18 required PNGs (1228×… and 360×…) + c-home-km-dark-1280; 320/768 image sets not captured. |
| I Contrast/audit results; before/after; rubric record | PASS | PASS | PARTIAL | `matrix.csv` 144 rows; `evidence/before/` four snapshots; C contrast coverage thin. |

## 8. Honest pending gates and limitations

1. **No human five-second test** for any concept; stated clarity assessments are reviewer judgment only, and no speed claims are made.
2. **No production parity** — the gallery is a three-surface prototype; Gate 1 stays UNKNOWN until real routes, auth, payments, downloads, docs search/copy-page and dashboard modules run end to end.
3. **No full AA** — no assistive-technology run, C's contrast coverage is 64 pairs versus ~1900 for A/B, no layout-shift measurement, and production pages need their own skip links. No WCAG certification is implied.
4. **Enlargement measurement nuance** — the CSV's `200` columns enlarge fonts parent-first and are treated as a stress test, not uniform 200% zoom; the independent exact-2× run (font sizes snapshotted, doubled on `.rds-root` and descendants) is the stronger result and is clean in 144/144 cases.
5. **No native Khmer language review** — Khmer typography/layout are verified visually and by measurement; linguistic quality is unreviewed.
6. **No owner selection** — no direction, token, rubric number or concept becomes official here.

### Verified post-retest addendum

- **32/32 dashboard retests** (A/C post-fix cases) show 0 document or specimen overflow, 0 zoom-clipped or out-of-bounds text flags, and 0 network errors; the two earlier +8 px cases and the six Sunday-tick observations are resolved.
- **Independent exact-2× run:** 144/144 no document or specimen horizontal overflow (1 px tolerance), no browser errors — all widths, languages and themes, reduced motion, Chrome.
- **Score effect applied:** C Responsive 3 → 4 on all three surfaces (c-home 78, c-docs 79, c-dashboard 76). No other score or gate changed; Gate 2 remains UNKNOWN because full AA (assistive technology, broader C contrast coverage) is still unproven.

## 9. Evidence index

Score matrix: §2 (hand-verified, raw integer scores, no weights row). Measurements: [evidence/matrix.csv](evidence/matrix.csv) (144 rows). Interactions: [evidence/INTERACTIONS.md](evidence/INTERACTIONS.md). Screenshots: 18 required PNGs linked in §3, supplementary [c-home-km-dark-1280](evidence/c-home-km-dark-1280.png), pre-change [evidence/before/](evidence/before/). Source: [docs/design-system/preview/app/directions/](../design-system/preview/app/directions/). Project checklist: [docs/PROJECT-CHECKLIST.md](../PROJECT-CHECKLIST.md). Portable report: [COMPARISON.docx](COMPARISON.docx) (rendered from this Markdown; Markdown controls).
