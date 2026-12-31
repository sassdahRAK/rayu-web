# 08 — Design Review Checklist

Status: **Draft**. Date: 2026-12-31. Companion to [06-DESIGN-QUALITY-STANDARDS.md](06-DESIGN-QUALITY-STANDARDS.md) (rubric v2) and [04-ANTI-AI-SLOP.md](04-ANTI-AI-SLOP.md). Use for every design change before approval.

## How to use

Copy the checklist into the review or PR. Check each applicable box with evidence; leave `N/A` only with a reason. Gates in 06 override the score. Reviews cover **dark and light**, **English and Khmer**, at **320 / 390 / 768 / 1280 px** unless a scope note says otherwise.

## A. Authority and scope

- [ ] Change matches the agreed scope; no unrelated files, dependencies, production config or historical docs touched.
- [ ] Behaviour still satisfies `docs/product/*`; no journey, route, role or language removed.
- [ ] No unselected direction concept, draft token value or rubric number presented as official.
- [ ] Repo instructions in root `AGENTS.md` followed where applicable.
- [ ] For original concept work, the first draft was produced without viewing the current site, audit screenshots or preview; any later preview view was optional review only.
- [ ] Current visuals, screenshots and previews were used as reference only, not copied as a template.

## B. Content and UX

- [ ] Primary user question and next action are clear within five seconds.
- [ ] Page structure follows content order; no section survives only because a template had it.
- [ ] Copy follows RayuCode voice: one-word name, concrete verbs, no invented metrics or urgency.
- [ ] Primary/secondary actions are unambiguous; button labels name the action.
- [ ] Empty, loading, error, disabled and success states exist and read clearly.
- [ ] Errors say what happened, why and what to do next.
- [ ] Links, navigation and breadcrumbs resolve; current location is visible.

## C. Typography

- [ ] Display headings use the brand display face at valid weight; no faux bold or synthetic emphasis.
- [ ] Body/UI uses the body face; semantic scale is consistent across the changed pages.
- [ ] Measure is comfortable (≤ 72ch Latin, ~60ch Khmer); no widows or orphans that harm reading.
- [ ] Code, commands and tabular values use the mono style with tabular numerals.
- [ ] Khmer headings/body use taller leading, no uppercase, no letter-spacing, no clipped stacked glyphs, body ≥ 14px, ≥ 14px labels.
- [ ] Text zoom to 200% reflows without clipping or overlap.

## D. Layout and composition

- [ ] Composition is specific to this content and passes the swap test.
- [ ] Hierarchy, spacing rhythm and grouping survive the squint test and grayscale test.
- [ ] Alignment, containers and breakpoints are intentional at all four widths; no horizontal scroll.
- [ ] Pointer targets meet the WCAG 2.2 AA minimum of 24×24 CSS px (SC 2.5.8), or qualify for one of its exceptions (inline links in text, sufficient spacing, user-agent controls, essential); adjacent targets are not crowded.
- [ ] 44×44 px is a project preference for primary touch controls, not a WCAG AA requirement (it aligns with AAA SC 2.5.5 and common touch guidance). Any target below 44 px is recorded with a reason; it is not a gate failure by itself.
- [ ] Docs and dashboard density match working use; marketing pages breathe.
- [ ] Tables, code blocks and long content scroll or wrap intentionally.

## E. Colour, theme and identity

- [ ] Refined Blue Aurora applied with restraint; blue is action/link/focus, not wallpaper; status colours are semantic and paired with text/icon.
- [ ] Dark (default) and light themes both complete; dark is the default experience.
- [ ] White-label primary buttons use the darker accessible blue with white labels; contrast measured.
- [ ] Every changed foreground/background and UI boundary pair has a measured ratio meeting AA.
- [ ] Focus ring visible on both themes and never removed.
- [ ] Icons, imagery and screenshots are clear, current and truthful; no dead decorative assets.
- [ ] Khmer and Latin layouts share tokens without script-specific colour drift.

## F. Accessibility

- [ ] Full keyboard journey works; focus order follows reading order; no traps; skip link works.
- [ ] Landmarks, headings and lists are semantic; one `h1` per page; labels connected to inputs.
- [ ] Alt text is meaningful for informative images; decorative images are hidden from AT.
- [ ] State is never conveyed by colour alone; form errors are programmatically associated and announced.
- [ ] `prefers-reduced-motion` respected; no autoplay media or forced motion.
- [ ] Contrast, focus and semantics spot-checked with a browser audit tool or assistive tech; results recorded.

## G. Motion, performance and finish

- [ ] Each transition has a job (feedback, orientation, continuity); durations are short and interruptible.
- [ ] No content motion on load without purpose; no looping animation.
- [ ] No console errors, failed network requests or layout shift from late-loading content.
- [ ] Fonts load via existing self-hosted setup without visible flash damage.
- [ ] Performance & finish recorded as the qualitative check in 06 (PASS / CONCERN / FAIL; no points; FAIL is a blocking issue).

## H. Anti-generic tests (from 04)

- [ ] Swap test
- [ ] Five-second test
- [ ] Squint test
- [ ] Grayscale test
- [ ] Removal test
- [ ] Content-first test
- [ ] State test
- [ ] Khmer test
- [ ] Keyboard test
- [ ] Evidence test
- [ ] Any retained flagged pattern has a one-sentence justification recorded.
- [ ] No gradient text, default AI glow, fake metrics, fake terminal or emoji-as-icon remaining without justification.

## I. Evidence package

- [ ] Screenshots attached: homepage, docs, dashboard (as applicable) × dark/light × 320/390/768/1280; Khmer same set.
- [ ] Contrast measurements and audit-rule results attached or linked.
- [ ] Before/after comparison included for improvements to existing screens.
- [ ] Rubric evaluation completed in [06-DESIGN-QUALITY-STANDARDS.md](06-DESIGN-QUALITY-STANDARDS.md).

## Verdict (blank)

```
Page / flow: ____________________________________   Date: __________
Reviewer: __________________   Owner approval (if required): __________
Direction: Draft / Selected — __________________

Gates 1–5: ALL PASS / FAIL or UNKNOWN (list): _____________________
Anti-slop tests: PASS / exceptions justified below
Rubric total (v2): ____ / 100 — target ≥ 85; every category ≥ 60% of weight
Pass conditions: ALL MET / NOT MET (any gate, category or result that is UNKNOWN or FAIL blocks approval)
Performance & finish qualitative (0 points): PASS / CONCERN / FAIL

Blocking issues:
1.
2.

Follow-ups (owner, due date):
1.

Decision: APPROVE / APPROVE WITH FIXES / REWORK
```
