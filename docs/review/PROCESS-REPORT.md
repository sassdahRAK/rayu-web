# RayuCode Design Program — Process, Decisions and Documentation Guide

> **DRAFT for owner review.** Date: 2026-12-31. This report records what was done, what the owner confirmed, what remains draft, and how the documentation fits together. **No visual direction or detailed standard is approved.** This report approves no direction, rubric or token value; A, B and C remain Draft.
>
> **Authority:** [docs/README.md](../README.md) and the three recorded owner decisions. This report is a guide to that record, not a higher authority. Repo rules come from root [`AGENTS.md`](../../AGENTS.md).

## Executive summary

| Question | Answer as of 2026-12-31 |
| --- | --- |
| What was wrong? | The public site had measurable drift and inconsistency, and the owner judged the current visuals generic and AI-generated. |
| What was preserved? | Every feature, route, role and user journey. Visual composition is explicitly **not** preserved. |
| What did the owner confirm? | Spelling **RayuCode**; refined **Blue Aurora** (dark default, light supported, darker accessible blue for white-text primary buttons); current implementation as the functional reference, historical plans as reference only. |
| What exists now? | A reference audit, a behavioural contract, draft creative rules, an isolated A/B/C prototype gallery, an independent review of 9 concepts on 3 surfaces, and this guide. |
| Is a direction selected? | **No. No visual direction or detailed standard is approved.** Totals are /300 across three surfaces: A 227, B 240, C 233. Each concept must reach 85/100 under the Draft rubric; the highest single concept is 81/100. Gates 1–2 are UNKNOWN. |
| What is the next decision? | **D1 — the owner selects A, B or C, approves a hybrid, rejects all directions, or requests rework.** Until then nothing in the gallery may be copied into the site. |

---

## 1. Problem

RayuCode's public web presence serves marketing, documentation, authentication, account dashboard, staff admin and a Telegram miniapp. Before the design program, the site had grown unevenly:

- **Scale without a system.** The baseline at commit `3e20b55` contains **80 page templates** (31 public, 16 account, 32 admin, 1 miniapp; 11 dynamic routes), **51 CSS files** (28,953 lines) with 1,424 variable declarations across 483 names where 317 names repeat, 159 normalised spacing values and 40 breakpoints. The same UI was rebuilt many ways.
- **Inconsistency and accessibility debt.** The section contains 338 TS/TSX files (116,863 lines) and 1,073 native controls. Audits 06 and 07 recorded repeated contrast and undersize-control observations (counted as observations, not unique WCAG violations) and inconsistent hierarchy across surfaces.
- **Documentation debt.** Historical material recorded 265 Markdown files (106 relevant, 159 vendored tooling), 89 plan files including 86 page briefs and one legacy Word report; the repository has 11 tracked Markdown files across it. Old flows and layouts disagree with the running site; the **current implementation is the reference for functionality and journeys**, and historical plans are reference only.
- **Brand and naming drift.** Audit 08 records 71 instances of "Rayu Code" against 875 instances of "RayuCode" across source. Spelling was inconsistent in metadata and prose.
- **The owner's core design concern.** Current visuals feel generic and AI-generated. The owner asked for a process that could evaluate substantial visual improvement without breaking the product, rather than polishing the existing screens.
- **Status conflict to resolve up front.** Some historical plans describe a different route count and information architecture. The audit adopted the measured 80 templates and current filesystem as fact; earlier plans are treated as reference only.

The result of the audit is that **behaviour is a contract and visuals are a problem statement**, which shaped every later step.

---

## 2. Conflicts

Conflicts were resolved by the hierarchy in [docs/README.md](../README.md): owner decisions → product contract → draft creative rules → reference material, with behaviour beating visuals and specific newer statements beating general older ones. None was silently resolved where it could change an owner decision or remove a journey.

| # | Conflict | Sources | Resolution | Status |
| --- | --- | --- | --- | --- |
| 1 | Historical route counts and flows (72/76/86) vs measured site (80) | `my-docx` plans, old `DESIGN.md`/`PRODUCT.md`, audit 05 | Current site at `3e20b55` is factual reference; historical plans are treated as reference only | Resolved as reference rule |
| 2 | "Rayu Code" (metadata/prose) vs "RayuCode" | audit 05/08 counts; old docs | Official spelling **RayuCode** | **Owner-confirmed** |
| 3 | Current UI as brand target vs substantial visual improvement | owner concern; visual-freedom wording in [docs/README.md](../README.md) | Owner concern: current visuals feel generic/AI-generated. Preserve product, flows and journeys; do not require future agents to reproduce current visuals | Preservation **owner-confirmed**; the broader visual-freedom policy is a **draft interpretation**, not one of the three explicit confirmations |
| 4 | Blue Aurora original `#006EFF` vs accessible blue | proposed palette vs contrast measurement | White on `#006EFF` is 4.4926:1 (just under 4.5); `#3B8BFF` is 3.32:1; proposed fill **`#005BD4`** gives 6.09:1 | Colour value **Draft**; direction refined Blue Aurora **owner-confirmed** |
| 5 | 44 px controls vs WCAG AA | project brief vs WCAG 2.2 SC 2.5.8 | 44 px is a project preference; the SC 2.5.8 minimum is **24×24 CSS px, with exceptions** | Rule recorded; 44 px remains Draft preference |
| 6 | Rubric v1 vs v2 weights | 06 revision history | v2 (15/15/15/15/10/10/10/5/5) supersedes v1 transparently | Draft, pending D2 |
| 7 | Prototype evidence vs production claims | gallery review vs live site | Review text marks production gaps as "Not demonstrated in prototype — production requirement" | Standing limitation |
| 8 | Visual freedom instruction vs draft wording | owner concern vs creative-direction docs | Recorded as a draft interpretation (future agents may substantially improve, must not treat current UI as target), distinct from the three explicit answers | Recorded interpretation, not a fourth answer |

---

## 3. Decisions

### 3.1 Owner-confirmed (bind future work)

| Decision | Content | Consequence |
| --- | --- | --- |
| Name | **RayuCode**, one word, that casing | Metadata, copy, docs and future components use it |
| Visual direction | **Refined Blue Aurora**: dark theme default, light theme supported; white-label primary buttons use a **darker accessible blue fill** with white labels | The palette family and theme model are fixed; exact tokens are not |
| Reference rule | **Current implementation** is the reference for intended functionality and journeys; **historical plans are reference only** | Behavioural requirements derive from the running site and `docs/product/*`, not old blueprints |

These three came from explicit choice questions. The visual-freedom statement (future agents are free to substantially improve AI-generated design and must not treat current visuals as the target) is recorded in [docs/README.md](../README.md) as a **draft interpretation**, kept distinct from the three answer decisions.

Established project rules, not new owner decisions: the brand typefaces are the existing registered faces — **Rayu Custom Color, Rayu Khmer, Kantumruy Pro** in `public/brand/brand.css`; Khmer is first-class; do not add fonts.

### 3.2 Draft or pending (nothing here is official)

| Item | State | Why it is not confirmed |
| --- | --- | --- |
| Exact colour values and contrast choices | Draft | `#005BD4` (6.09:1) is a proposed fill; all proposed values await D3 |
| Type scale, spacing, radius, component specs and button heights | Draft | Draft examples include a 36/44/48/56 height scale: public 44 px with 14 px label, account 44 px with 13.5 px label, and Blue Aurora 48 px; none is owner-approved |
| Three directions A Precision Minimal, B Product Editorial, C RayuCode Native, a hybrid, or rejecting all | Draft | Owner has not selected, combined or rejected any direction |
| Rubric v2 weights, 60% category floors, 85/100 target, five gates | Draft | Pending D2 ratification |
| Review recommendation (B for home, A for docs/dashboard; single-style B) | Judgment, not decision | Reviewer output only; the direction remains unselected |
| Visual-freedom policy wording | Recorded/draft interpretation | Follows the owner's concern but was not one of the three explicit answers |

**No visual direction or detailed standard is approved.** Portions of [06-DESIGN-QUALITY-STANDARDS.md](../creative-direction/06-DESIGN-QUALITY-STANDARDS.md), the proposed tokens in [PROPOSAL.md](../design-system/PROPOSAL.md), and every number in the preview are Draft or Reference. WCAG thresholds quoted in the gates remain requirements; product facts and the Khmer rule are not affected by this limitation.

---

## 4. Why this process, and how functional contracts were preserved

The program was ordered so that evidence precedes opinion and behaviour constrains visuals:

1. **Measure before proposing.** Eight audit reports inventoried pages, components, CSS, documents, inconsistencies and accessibility. Numbers above come from that baseline, not impressions.
2. **Write the behavioural contract separately from design.** [FUNCTIONAL-REQUIREMENTS.md](../product/FUNCTIONAL-REQUIREMENTS.md), [USER-JOURNEYS.md](../product/USER-JOURNEYS.md) and [PAGE-REQUIREMENTS.md](../product/PAGE-REQUIREMENTS.md) capture routes, roles, data, journeys and per-page obligations. They sit above creative-direction docs in the authority table, so **behaviour beats visuals**.
3. **Separate rules from options.** Creative-direction docs 01–02 define philosophy and personality; 03 offers three directions; 04 defines anti-AI-slop tests; 05 sets creative latitude; 06 defines quality gates and rubric; 07 lists references; 08 is the operational checklist.
4. **Prototype in isolation.** The preview gallery lives under `docs/design-system/preview/` and serves from a throwaway copy at `http://127.0.0.1:3219/directions`; it cannot alter `app/` or production. Each direction was built on three surfaces — home, docs, dashboard — producing 9 local concepts.
5. **Review independently, then improve, then rescore.** The review fixed labels, charts/data tables, keyboard and copy-failure recovery, Khmer wrapping and clipped ticks before final scores. Evidence and scores are recorded separately from recommendations.
6. **No production code.** Production code, dependencies, configuration, historical files and tracked Markdown were not modified. Git baseline is `3e20b55`; pre-existing dirty `next-env.d.ts` and `package-lock.json` were left untouched; all work is untracked under `docs/`.

**Preserving functional contracts.** The product docs state features that must survive any redesign: authentication, downloads, pricing/plans, models, docs search and copy-page, dashboard modules, roles and Khmer support. The review's Gate 1 (Journey preservation) is deliberately **UNKNOWN** at prototype scope because the gallery shows only evaluate → install docs → dashboard; this prevents a prototype from being mistaken for parity. Any direction may change composition, typography and expression, but not routes, roles, data, journeys or language support. Changes to the real site require separate owner approval (D4).

Why this process: it produces comparable evidence across equal surfaces, prevents "prettier" from overriding product truth, allows aggressive visual improvement without risking the product, and leaves an auditable trail of who confirmed what.

---

## 5. Visual evidence

All evidence is local Chrome prototype capture, 2026-12-31. Scores are reviewer judgment against Draft rubric v2; measurements are machine-recorded.

| Direction | Home | Docs | Dashboard | Total /300 | Result vs rule |
| --- | ---: | ---: | ---: | ---: | --- |
| A — Precision Minimal | 75 | 77 | 75 | 227 | All floors met; best concept 77/100 |
| B — Product Editorial | 81 | 81 | 78 | 240 | All floors met; best concept 81/100 |
| C — RayuCode Native | 78 | 79 | 76 | 233 | All floors met; best concept 79/100 |

Pass rule (proposed): **each concept** must score ≥ **85/100** **and** every category ≥ 60% of its own weight **and** all five gates PASS; UNKNOWN or FAIL blocks approval. Totals above sum the three surfaces (/300) for comparison only; no concept reaches 85/100. Gates at prototype scope: **1 Journey preservation — UNKNOWN**; **2 Accessibility AA — UNKNOWN**; **3 Khmer readiness — PASS**; **4 Theme integrity — PASS**; **5 Functional truth — PASS**. Proof scope does not include WCAG certification, assistive-technology testing, human Khmer language review or production parity.

![Comparison scores](evidence/process/scorecard.png)

*Figure 1 — Scores for nine concepts against the proposed 85/100 threshold. Highest single concept is 81/100; gates 1–2 remain UNKNOWN.*

| Evidence item | Measured result | Limit |
| --- | --- | --- |
| 144-case matrix (3 directions × 3 surfaces × 2 languages × 2 themes × 4 widths; 50 columns) | 144/144 HTTP 200; 0 console, network or cancelled-request errors; one H1; 0 duplicate IDs | Local gallery; not production routes |
| Reflow, normal + enlargement stress | 0 horizontal overflow at any width; 0 clipped at stress | Stress doubles sizes parent-first; see independent test |
| Independent exact 2× font-size test | 144/144 cases with zero document/specimen overflow (1 px tolerance) | Chrome with reduced motion |
| Solid-background text contrast pairs | 3,952 pairs, minimum 5.04:1, none below 4.5:1 (A 1,912 / B 1,976 / C 64) | C's coverage is thin and must be extended |
| Target sizes | 0 below 24×24 anywhere; **216 below-44 px observations** (A 48, B 48, C 120) | 44 px is project preference, not universal AA |
| Small type | 10.5 px kickers remain in B; 24 flags are sr-only 13 px Khmer status text, not visible | To resolve before production |
| Interactions | Keyboard order, focus, skip link, copy failure recovery with live region, reduced motion and chart-data tables verified | Manual verification; no screen-reader run |

![Review evidence](evidence/process/evidence-summary.png)

*Figure 2 — Summary of the 144-case matrix totals and remaining gaps.*

The 44 px figure is a project preference, not a WCAG AA requirement: SC 2.5.8 sets a 24×24 CSS px minimum with exceptions. Button-size examples under discussion are Draft only — a draft 36/44/48/56 height scale including public 44 px with 14 px label, account 44 px with 13.5 px label, and Blue Aurora 48 px. The review changed the specimens before final scoring: B's oversized decorative quote was replaced by labelled recent-session rows; C's chart gained an x-axis, readout, bucket note and a real data-table disclosure; C's Khmer hero collision was fixed; install commands wrap; visible Khmer labels are 14 px with taller leading; nav and key controls reach 44 px except 40 px range/pill controls. A further **c-home-km-dark-1280** capture confirmed the desktop Khmer fix.

![Review evidence — before and after Khmer hero](evidence/process/before-after-khmer.png)

*Figure 3 — Before/after Khmer hero evidence for C at 1280 dark (pre-change capture versus final).*

Specimen captures exist for every concept at 1280 en dark and 390 km light, plus the extra C desktop Khmer capture: for example [A home en dark](evidence/a-home-en-dark-1280.png), [A docs km light](evidence/a-docs-km-light-390.png), [B home en dark](evidence/b-home-en-dark-1280.png), [B dashboard km light](evidence/b-dashboard-km-light-390.png), [C home en dark](evidence/c-home-en-dark-1280.png), [C home km dark 1280](evidence/c-home-km-dark-1280.png), [C dashboard km light](evidence/c-dashboard-km-light-390.png). Five pre-change captures are in [evidence/before/](evidence/before/) (a-home 1280, c-home 1280 en dark, c-home 1280 km dark, b-docs 390 km light, c-dashboard 390 km light) and 19 final specimens sit in [evidence/](../review/evidence/).

![Program phases](evidence/process/program-map.png)

*Figure 4 — Program phases and current gate: Phase 2.8 owner decision pending.*

---

## 6. Conclusion

The program has replaced subjective dissatisfaction with a bounded, auditable comparison. It established measured facts about the current site, codified the behaviour that must be preserved, produced three genuinely different visual directions on identical surfaces, and reviewed them against a transparent Draft rubric with explicit evidence and limitations.

**No visual direction or detailed standard is approved.** The review recommends B for home and A for docs/dashboard if per-surface choices are allowed, or B as a single governing direction (highest /300 total with strong measured evidence), while noting C has the strongest identity and A the most direct operational clarity. These are reviewer judgments, not the owner's decision.

**Pending owner decisions.** **D1:** select A, B or C, approve a hybrid, reject all directions, or request rework. **D2:** ratify or amend rubric v2 (weights, floors, 85/100 target, gates). **D5:** decide the accessibility remediation scope for the current site. Until D1–D2 are decided, no direction, token, type scale or layout from the gallery may be treated as official or copied into `app/`. Accessibility remains partial: no WCAG certification is claimed.

---

## 7. Next steps, future impact and documentation map

### 7.1 Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Current-site audit (8 reports + evidence) | **Done** — reference baseline |
| 2 | Design-system proposal (`PROPOSAL.md`) | **Draft** |
| 2.5 | Isolated preview gallery | **Done** — experimental, not production |
| 2.6 | Design guidance (creative-direction 01–08) | **Draft** |
| 2.7 | Concepts A/B/C on 3 surfaces | **Done** — 9 local concepts, unselected |
| Review | 144-case matrix, interactions, comparison, 19+5 captures | **Done** — Draft review |
| **2.8** | **Owner decision: select a direction, approve a hybrid, reject all, or request rework; ratify rubric** | **Pending (D1, D2)** |
| 3 | Revise official root Markdown docs for the selected direction | Pending |
| 4 | Final DOCX design specification | Pending |
| 4.5 | Blind fresh-agent implementation test using approved docs only | Pending |
| 5 | Actual site changes under separate owner approval | Pending |
| 6 | Consistency verification on the live product | Pending |

Future impact: if the owner selects, combines or rejects directions, docs 03, 06 and the checklist must record the dated decision in [docs/README.md](../README.md); only then may a token/component spec be written (D3), followed by implementation approval (D4). D5 covers accessibility remediation scope for the current site. The blind test at Phase 4.5 is the check that the approved documentation alone can guide an agent without seeing current visuals.

### 7.2 Documentation map

Statuses: **Confirmed** (owner, binding), **Behavioural contract**, **Draft** (awaiting owner), **Reference** (facts only), **Experimental** (prototype).

| Document / artifact group | What it is and its structure | Key decision / why it exists | Authority | Future impact / dependency |
| --- | --- | --- | --- | --- |
| [docs/README.md](../README.md) | Index, status vocabulary, authority table, contradiction policy, blind-draft rule, document map | Declares hierarchy and that design authority grants no code changes | Governing index | Every agent starts here; updated when D1/D2 are decided |
| [PROJECT-CHECKLIST.md](../PROJECT-CHECKLIST.md) | Working roadmap: baseline, partial accessibility, review outputs, D1–D5, blind test, heritage, rollout | Tracks progress and pending decisions without conferring approval | Draft | Live status source; Phase 2.8 onward are gated here |
| [audits/01](../audits/01-CURRENT-WEBSITE-AUDIT.md)–[08](../audits/08-RECOMMENDATIONS.md) | Eight reference reports: website audit, design tokens, components, pages, document gap, inconsistencies, accessibility, recommendations | Snapshot at `3e20b55`; 80 templates, CSS/variable counts, name audit 71 vs 875, contrast/undersize observations | Reference, never edited | Source of baseline facts; must not be rewritten to fit new decisions |
| [design-system/PROPOSAL.md](../design-system/PROPOSAL.md) | Earlier token proposal | Candidate values only; precedes the direction selection | Reference draft | Input to Phase 3 spec, not an approved palette |
| `docs/design-system/preview/` | Isolated local gallery source (`app/directions/Concept.jsx`, `concept.css`, `gallery.css`, `page.jsx`; `start.mjs`, `next.config.mjs`) | Proves concepts can be compared without touching `app/`; served at port 3219 | Experimental | Never a template; source of reviewed prototypes; retired or distilled after selection |
| [product/FUNCTIONAL-REQUIREMENTS.md](../product/FUNCTIONAL-REQUIREMENTS.md), [USER-JOURNEYS.md](../product/USER-JOURNEYS.md), [PAGE-REQUIREMENTS.md](../product/PAGE-REQUIREMENTS.md) | Behavioural contract: capabilities, end-to-end journeys with success conditions, per-page obligations | Encodes "preserve product/flows"; behaviour beats visuals | Behavioural contract (source-derived, partial mock evidence) | Highest technical constraint on any design; used unchanged through Phases 3–6 and blind test |
| [creative-direction/01-DESIGN-PHILOSOPHY.md](../creative-direction/01-DESIGN-PHILOSOPHY.md) … [08-DESIGN-REVIEW-CHECKLIST.md](../creative-direction/08-DESIGN-REVIEW-CHECKLIST.md) | Eight guide documents: philosophy, personality, three visual direction briefs, anti-AI-slop catalogue and 10 tests, creative freedom/approval boundaries, quality standards and rubric v2, references, operational review checklist | Translate the owner concern into reviewable criteria; 03 holds A/B/C; 06 holds weights/gates/85/100 target and v1 history | Draft (07 Reference) | 01–02 and product docs feed blind drafts; 06/08 govern Phase 4.5 and Phase 6 reviews; rubric ratifies at D2 |
| [RayuCode-Design-Brief.docx](../RayuCode-Design-Brief.docx) | 17-page portable brief (Draft) | External handoff before selection | Draft | Must be regenerated after D1/D2; not official yet |
| [review/COMPARISON.md](COMPARISON.md) + [COMPARISON.docx](COMPARISON.docx) | 15-page independent review: rubric, score matrix, evidence, concept findings, gates, per-surface recommendations, A–I checklist coverage, limitations, evidence index | Comparative judgment with honest UNKNOWN gates; recommends per surface without selecting | Draft review | Blocks nothing by itself; informs D1; Word copy is portable, Markdown controls |
| [review/evidence/INTERACTIONS.md](evidence/INTERACTIONS.md) | Manual interaction observations: keyboard, focus, skip link, copy failure, theme/language, step/range, reduced motion | Records behaviour not visible in screenshots | Evidence | Cited by review; production verification still required |
| [review/evidence/matrix.csv](evidence/matrix.csv) | 144 rows × 50 columns (directions, surfaces, widths, languages, themes, overflow, targets, contrast, console/network) | Raw measured basis for scores and gates | Evidence | Auditable source; referenced by Gate 2/4 and future comparisons |
| [review/evidence/](../review/evidence/) PNGs: 19 final + 5 in [before/](evidence/before/) | A/B/C specimens at 1280 en dark and 390 km light (+ C home 1280 km dark) and pre-change captures | Visual proof of final states and verified fixes | Evidence | Referenced in review; not templates; retained for audit trail |
| `review/evidence/process/` (Figures 1–4: `scorecard.png`, `program-map.png`, `evidence-summary.png`, `before-after-khmer.png`) | Process visuals generated from verified data | Make this report scannable in print | Supporting figures | Referenced by this report; no additional authority |
| `review/PROCESS-REPORT.md` (this file) with `.docx` / `.pdf` copies | Canonical owner-facing process report: problem, conflicts, decisions, rationale, evidence, conclusion, roadmap, document map, Word guide | Single narrative for owner review; keeps confirmed vs draft explicit | Draft guide | Source for portable Word/PDF copies; update after D1/D2 rather than rewriting history |
| Tracked repository Markdown (11 files across the repo): [`AGENTS.md`](../../AGENTS.md), [`DESIGN.md`](../../DESIGN.md), [`PRODUCT.md`](../../PRODUCT.md), [`README.md`](../../README.md), [`SECURITY-AUDIT-REPORT.md`](../../SECURITY-AUDIT-REPORT.md), plus `.github`, `.rayu` and `.agents` tooling docs | Existing repo docs; `DESIGN.md`/`PRODUCT.md` are pre-suite snapshots | `AGENTS.md` remains binding for repo/tooling rules; legacy design/product snapshots are Reference and superseded by this suite where they conflict | Mixed (AGENTS.md binding; legacy Reference) | Not edited by the design program; official root revision is Phase 3 after selection |
| Historical corpus `../documents-template/my-docx/` (outside repo): 265 Markdown (106 relevant, 159 tooling), 89 plan files incl. 86 page briefs, legacy `RayuCode Rebranding Report.docx` | Prior planning workspace and one Word report | Facts and brand history only; flows/layout superseded by current site | Reference only; unchanged | Never edited; consulted through audit 05; must not be used as functional authority |

### 7.3 Environment and boundaries

Work occurred only under untracked `docs/`. No production code was modified; dependencies, configuration, historical files and tracked Markdown were untouched; pre-existing modifications to `next-env.d.ts` and `package-lock.json` were preserved. No commits were made. No external requests were required. The evaluated local gallery remains at `http://127.0.0.1:3219/directions` and was not restarted or stopped.

**Owner review requested:** confirm or amend D1 (selection, hybrid or rejection), D2 (rubric v2) and D5 (accessibility remediation scope), and note whether the Draft recommendations and the recorded visual-freedom wording match intent. No other section of this report requests approval.

---

## 8. How to use each Word document

| Document | Structure | Audience | Why it exists | Future impact |
| --- | --- | --- | --- | --- |
| [RayuCode Design Brief](../RayuCode-Design-Brief.docx) — 17 pages | §§1–3 mandate, status and creative freedom; §§4–5 audiences, journeys and page briefs; §§6–7 languages and Blue Aurora; §§8–10 gates, rubric and direction options; §§11–12 AI instructions and open decisions | External designers, partner teams and implementing agents needing one portable package | Condenses the programme into a Draft brief without exposing the full audit | Reference for Phase 3 specification; not an official standard until D1/D2 are decided. A blind agent at Phase 4.5 may read it only after the owner-approved sections are marked approved |
| [COMPARISON.docx](COMPARISON.docx) — 15 pages | Findings and gate table for A/B/C, score matrix, evidence summary and 18 specimen screenshots | Owner, reviewers and decision-makers comparing the three directions | Independent evidence record supporting D1 without recommending a selection as final | Informs D1; remains a Draft review. Unresolved gates block approval regardless of score; no WCAG certification |
| PROCESS-REPORT `.docx` / `.pdf` copies of this file | Decision record and documentation map: problem, conflicts, confirmed vs draft decisions, process rationale, evidence, conclusion, roadmap and Word guide | Owner, new agents and stakeholders needing the programme narrative | Canonical process record and guide to every artifact group | Single source copied to Word/PDF; update with dated notes after D1/D2/D5 rather than rewriting history |

**Blind test exclusions.** Before a first draft, the Phase 4.5 fresh agent is given only the approved product contract and creative-direction 01–02 (the README copy/paste assignment). It must not open the current site, `docs/audits` screenshots, the isolated preview gallery or `docs/review/COMPARISON.md` / evidence before that draft is saved, so the current visuals and the reviewed concepts cannot anchor its composition. Optional comparison happens only afterwards and is recorded; any leak is disclosed.
