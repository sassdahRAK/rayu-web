# 06 — Design Quality Standards

Status: **Draft** (proposed contract and rubric; not an official standard until the owner ratifies it). Date: 2026-12-31. Rubric revision: **v2** — see [Rubric revision history](#rubric-revision-history). Authority: see [README](../README.md).

## Contract language

| Term | Meaning |
| --- | --- |
| **MUST / MUST NOT** | Mandatory. A failure blocks approval; exceptions require owner approval recorded in the review. |
| **SHOULD / SHOULD NOT** | Expected default. Deviation is allowed only with a written reason in the review. |
| **MAY** | Genuinely optional; decide from content and evidence. |

## Gates (override any score)

A design MUST pass every gate before its score matters. A gate failure means **not shippable**, regardless of rubric total. A gate recorded as **UNKNOWN** (not verified or not evidenced) is treated the same as FAIL: it blocks approval.

1. **Journey preservation.** Every flow in `docs/product/USER-JOURNEYS.md` works end to end; no capability, route, role or language is removed. Primary tasks complete on mobile and desktop without new blockers.
2. **Accessibility (WCAG 2.2 AA baseline).** Keyboard reachable and operable; visible focus; skip link; semantic headings and landmarks; labels and error identification for every field; text and UI contrast measured (4.5:1 body text, 3:1 large text and UI boundaries); no colour-only state; `prefers-reduced-motion` honoured; 200% text zoom without loss. Criterion references are in [07-DESIGN-REFERENCES.md](07-DESIGN-REFERENCES.md).
3. **Khmer readiness.** Khmer renders in the brand face with taller leading, no clipped stacked glyphs, no uppercase or letter-spacing, body ≥ 14px, labels ≥ 14px, correct `lang` attributes, and no Latin-only overflow at 320px.
4. **Theme integrity.** Dark (default) and light themes both work; white-label primary actions use the darker accessible blue with white text passing AA; no hard-coded colours bypassing the token system once a direction is approved.
5. **Functional truth.** No broken links, no console errors or failed requests in reviewed pages, forms include empty/loading/error/disabled states, and all claims/screenshots are real.

## Review scope: prototype vs production

The rubric and gates apply at two scopes. A review MUST state its scope; a prototype pass is never a production approval.

| Scope | What is reviewed | How to record what cannot be seen |
| --- | --- | --- |
| **Prototype** | An isolated local mock-up or direction gallery (for example the A/B/C directions preview) built from mock data. Reviews design quality for comparison or selection only. | Criteria that only exist in the real product (live auth, billing, API responses, real content) are recorded as **Not demonstrated in prototype — production requirement**. They never count as a pass. |
| **Production** | Shipped rayu-web pages and flows with real behaviour, data, accounts and content. All gates apply in full. | A criterion that was not verified is **UNKNOWN**, which blocks approval. |

A prototype review can recommend a direction or request rework. It does **not** certify WCAG conformance, approve token values, or waive any gate for the production implementation; those remain production requirements to verify after the owner selects a direction.

## Measured evidence vs reviewer judgment

| Kind | Examples | How to record |
| --- | --- | --- |
| **Measured** | Contrast ratios, target sizes, horizontal overflow, computed font size/leading, heading and landmark counts, console errors and failed requests, presence of states. | Quote the value and how it was obtained (tool, script, file). Counts come only from collected rows. |
| **Judgment** | Hierarchy, typography craft, composition, UX quality, identity, originality. | Give a short note and point to the screenshot or file that supports it. |

Scores MUST cite evidence (screenshots, measurements, file references). Unsupported scores are not counted. Do not invent percentages, timings or scores, and do not describe an automated or visual review as WCAG certification.

## Proposed scoring rubric (Draft, v2)

Total 100 points. **Pass conditions:** an overall total of **85 or more**, **and** every category at or above **60% of its weight** (floor column), **and** all five gates passing independently. Any gate or category recorded as FAIL or UNKNOWN blocks approval regardless of total. Weights, thresholds and targets are proposed design-review measurements for owner ratification; no rubric number is official before direction selection and ratification. Accessibility ratios quoted in the gates are WCAG requirements, not proposals.

| Category | Weight | Pass floor (60%) | What earns high marks |
| --- | ---: | ---: | --- |
| **Hierarchy** | 15 | 9 | Entry point, primary action and scan order obvious within five seconds; scale, weight, space and contrast separate title, support and action; hierarchy survives the grayscale test, 320 px and Khmer. |
| **Typography** | 15 | 9 | Consistent semantic scale; comfortable measure (≤ 72ch Latin, ~60ch Khmer); Latin display faces not faux-bolded; Khmer leading and size floors respected; code/numeric styles clean. |
| **Layout** | 15 | 9 | Composition derived from content, not a template; deliberate alignment, rhythm and whitespace; scannable groups; docs and dashboard density suited to task; no clipping or awkward orphans at any width. |
| **UX** | 15 | 9 | Users reach their goal in few steps; navigation and current location obvious; clear states and feedback; error recovery; pricing and auth unambiguous; docs search/reading smooth. |
| **Identity** | 10 | 6 | Unmistakably RayuCode: refined Blue Aurora applied with restraint, brand faces doing real work, RayuCode voice, real product imagery, Khmer designed in. |
| **Originality** | 10 | 6 | Passes the swap test; at least one distinct composition idea per key page; avoids flagged slop patterns or justifies any deliberate use. |
| **Accessibility** | 10 | 6 | Beyond the gate: thoughtful focus order, redundant cues, accessible docs tables/code blocks, deliberate reduced-motion experience, tested with assistive tech or equivalent audits. |
| **Responsive** | 5 | 3 | Verified at 320, 390, 768 and 1280 px: no horizontal scroll, readable line lengths, navigation usable at every size, both scripts; target sizes meet WCAG 2.5.8 minimum, 44 px preference where 08 asks. |
| **Interaction & motion** | 5 | 3 | Feedback and states (hover, active, focus, disabled, loading) are clear and consistent; motion has a job, short, interruptible, reduced-motion safe; nothing loops or plays on load without a job. |
| **TOTAL** | **100** | **60** | Target ≥ 85 overall, every category ≥ its floor, all five gates PASS. |

## Qualitative check outside the score: Performance & finish

Performance & finish was worth 5 points in v1. In v2 it awards **no points**: it is recorded as a qualitative check so that a fast, polished build cannot offset a hierarchy, accessibility or UX failure. A severe performance or finish defect that breaks a reviewed page is still caught by Gate 5 or the relevant category.

| Check | What good looks like |
| --- | --- |
| Render stability | No visible layout shift from late-loading content; self-hosted brand fonts load cleanly without flash damage. |
| Clean runtime | No console errors, failed requests or dead styles/assets in the reviewed scope. |
| State finish | Hover, active, focus and disabled states are consistently finished across components. |
| Honest numbers | Any load or transfer figure quoted comes from measured evidence, never estimated. |

Record the result as **PASS / CONCERN / FAIL** with evidence. PASS adds nothing to the score; CONCERN is a recorded follow-up; FAIL is listed as a blocking issue without changing the numeric total.

## Scoring guide (per category)

| Level | Guide |
| --- | --- |
| Full | Exemplary; evidence shows it works in every reviewed state and script. |
| Strong (~80%) | Clear craft with minor gaps that do not block use. |
| Adequate (~60%) | Works, but generic, inconsistent or missing states. |
| Weak (~40%) | Noticeable failures users would hit. |
| Failing (0–20%) | Absent or actively harmful. |

Scores MUST cite evidence. Unsupported scores are not counted.

## Blank evaluation

Copy into the review record or PR.

```
Design evaluation — <page / flow> — <date>
Reviewer:            Direction (Draft/selected):     Theme: dark / light
Scope: prototype / production
Viewports reviewed:  320 / 390 / 768 / 1280    Language: en / km

Gate 1 Journey preservation: PASS / FAIL / UNKNOWN — evidence:
Gate 2 Accessibility AA:     PASS / FAIL / UNKNOWN — evidence:
Gate 3 Khmer readiness:      PASS / FAIL / UNKNOWN — evidence:
Gate 4 Theme integrity:      PASS / FAIL / UNKNOWN — evidence:
Gate 5 Functional truth:     PASS / FAIL / UNKNOWN — evidence:
(Any gate that is not PASS — including UNKNOWN — blocks approval.)

Category               Weight  60% floor  Score   Evidence / notes
Hierarchy                15        9      ___    ______________________
Typography               15        9      ___    ______________________
Layout                   15        9      ___    ______________________
UX                       15        9      ___    ______________________
Identity                 10        6      ___    ______________________
Originality              10        6      ___    ______________________
Accessibility            10        6      ___    ______________________
Responsive                5        3      ___    ______________________
Interaction & motion      5        3      ___    ______________________
TOTAL                   100       60      ___    Target ≥ 85; every category at/above its floor

Qualitative check (0 points) Performance & finish: PASS / CONCERN / FAIL — evidence:

Decision: APPROVE / APPROVE WITH FIXES / REWORK
Blocking issues (gates, categories or qualitative FAIL):
Required follow-ups (owner, date):
```

## Blank page-level scorecard

```
Page: ______________  Route: ______________  Theme(s): ______________
Scope: prototype / production   Rubric (v2) total: ___/100   Gates: all PASS? Y / N
Every category ≥ 60% floor? Y / N   Anti-slop tests: pass / exceptions listed
Performance & finish (no points): PASS / CONCERN / FAIL
Top strength:
Top weakness:
Change requested next:
```

## Rubric revision history

Both versions are Drafts of this suite. Neither is official or owner-approved; owner ratification of weights, thresholds and the 85 target is pending.

| Version | Date | Changes | Status |
| --- | --- | --- | --- |
| v1 | 2026-12-31 | First draft. Scored categories: Typography 15, Layout 15, UX 15, Identity 15, Originality 10, Accessibility 10, Responsive 10, Motion 5, Performance & finish 5 (total 100). Stated the 85 target and 60% floor, but had no separate Hierarchy category and no explicit rule for UNKNOWN results. | Superseded draft, never owner-approved |
| v2 (current) | 2026-12-31 | Split **Hierarchy** (15) out of Typography (Typography stays 15); Identity 15 → 10; Responsive 10 → 5; Motion 5 renamed **Interaction & motion**, still 5; Performance & finish 5 → **qualitative check outside the score**; pass conditions written explicitly (≥ 85 total, every category ≥ 60% of weight, five independent gates; UNKNOWN or FAIL blocks approval); prototype vs production scope and measured vs judgment added. Total remains 100. | Current Draft — awaiting owner ratification |

Scores recorded against v1 weights are not comparable with v2 totals and must be re-scored. Arithmetic check: v2 weights 15+15+15+15+10+10+10+5+5 = 100; v2 floors 9+9+9+9+6+6+6+3+3 = 60 (= 60% of 100); v1 weights 15+15+15+15+10+10+10+5+5 = 100.
