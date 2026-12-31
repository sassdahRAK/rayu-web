# 08 — Recommendations and Decision Entrypoint


> **Reference only — DRAFT, NOT APPROVED (2026-12-31).** Point-in-time work at baseline `3e20b55`; nothing here is approved guidance, a design target, or a guarantee of current runtime behavior. Functional preservation requirements are in [docs/product/](../product/FUNCTIONAL-REQUIREMENTS.md); document index: [docs/README.md](../README.md). Future design may diverge freely while preserving those requirements.

**Baseline:** `3e20b55` (`main`) · **Date:** 2026-12-31 · **Scope:** Phase 2 only — recommendations and the design-system proposal. No code, active documentation, historical file or website change is part of this phase.
**This file is the start-here page.** It links every audit, states what is already decided versus only proposed, and orders the work into **Now / Next / Later** with acceptance criteria.

## Executive summary

- **Three directions are confirmed (2026-12-31):** official spelling **RayuCode**; keep **Blue Aurora** with **dark default + light theme** and **darker accessible blues behind white button labels**; **current site first**, historical plans reference only. Every specific hex, size and token is proposed, not approved.
- **The site at `3e20b55` runs five token worlds** (`globals.css` warm-paper purple, `blue-aurora.css`, `.rc`, `.admin-root`, miniapp `--mp-*`). Only `/`, `/download`, `/product/*`, `/models/*`, `/plans` and the dashboard chrome currently opt into Blue Aurora (the `SiteChrome` route test matches these paths and their subpaths).
- **The sharpest accessibility gap is the white-label primary button:** white on `#3B8BFF` is 3.32:1 and on `#006EFF` is 4.49:1 — both below 4.5:1. The proposed `#005BD4` measures 6.09:1 with white and 3.22:1 against the dark page.
- **`docs/design-system/PROPOSAL.md` is the draft standard:** one Blue Aurora token set, a semantic rem type scale with Khmer leading rules (docs title 32→40, dashboard 28→32, admin 24→28), 36/44/48/56px min-height buttons on the retained 10px radius (13/14/16/17px labels at weight 500), defined variants and states, focus/form/motion/icon rules, measured contrast tables, governance and an AI-reuse contract.
- **Path:** approve the proposal's decisions first → migrate surfaces one at a time with no redesign → verify and retire legacy scopes. This audit set is documentation only; no code, tokens, routes or historical files changed.

### Browser findings to address first

Source: [07-ACCESSIBILITY-AUDIT.md](./07-ACCESSIBILITY-AUDIT.md) — local read-only Chromium audit of the mock/demo site at `3e20b55`: **140 English loads** (10 routes × 7 widths 320–1920 × dark/light) + **16 Khmer-chrome loads** = **156 loads**, all HTTP 200, **0 px horizontal overflow at normal widths**. These are representative observations, not a WCAG certification.

| # | Finding (07 ref) | Fix direction | Acceptance check |
|---|---|---|---|
| B1 | **Contrast:** white on `#3B8BFF` = 3.32:1 (buttons/links across home, dashboard, docs, sign-in, FAQ); `#3B8BFF` text on light surfaces 2.95–3.12:1; `#006EFF` text on light surfaces 3.79–4.22:1 (A11Y-01) | Adopt the darker accessible action blue from N2 for white-label fills and use it for blue-on-light text; no white text on `#3B8BFF`/`#006EFF` | Every filled button label ≥ 4.5:1 and every blue text link ≥ 4.5:1 at computed size; recheck both themes |
| B2 | **Landmark / skip:** homepage has no `<main>` (only `div#main`, A11Y-02); docs skip link is 11th in tab order and sign-in has none (A11Y-03) | Render a real `<main id="main">` on the public branch; move docs skip link before the header; add one on auth | Skip link is the first Tab stop on every route and moves focus to a `main` element; each page exposes exactly one main landmark |
| B3 | **Heading jump:** `h1 → h3` on `/plans` and `/dashboard/api-keys` (A11Y-05) | Insert the missing `h2` (or demote plan-name `h3`s) so levels step sequentially | Heading outline has no skipped level on either route |
| B4 | **Text-resize heuristic (1280×900, light):** no overflow at normal widths, but doubling text clips home `.cardCaption` (line-clamp) with hero `.builds` extending to 1616 px, and `/dashboard` gains **92 px horizontal overflow** (A11Y-06) | Remove fixed line-clamp/nowrap on resizable text; let dashboard rows wrap | At 200% text-size heuristic (and equivalent browser text zoom) no text is clipped and document overflow = 0 px on `/` and `/dashboard` |
| B5 | **Target size:** undersized non-inline targets (e.g. footer `CLI` 22.8×48, FAQ/docs links ~19–21 px high, sign-in legal links) — counts are per page load across repeated loads, not distinct violations, and the 24 px spacing exception was not evaluated (A11Y-04) | Give compact links ≥ 24 px min-height/min-width (or verified spacing); footer links get a min-width | Every non-inline target either measures ≥ 24×24 px or its 24 px spacing exception is documented as met |

Residual motion transitions under `prefers-reduced-motion` (A11Y-07) are low priority; no new tests were run for this summary.

## 1. Read the evidence

| Document | What it answers | State |
|---|---|---|
| [01-CURRENT-WEBSITE-AUDIT.md](./01-CURRENT-WEBSITE-AUDIT.md) | Overall website audit at `3e20b55` | Audit — see file |
| [02-DESIGN-INVENTORY.md](./02-DESIGN-INVENTORY.md) | Existing colours, type, spacing and tokens per surface | Audit — see file |
| [03-COMPONENT-INVENTORY.md](./03-COMPONENT-INVENTORY.md) | Components, variants and state coverage in the codebase | Audit — see file |
| [04-PAGE-INVENTORY.md](./04-PAGE-INVENTORY.md) | Every route, its purpose, access and current status | Audit — see file |
| [05-DOCUMENT-GAP-ANALYSIS.md](./05-DOCUMENT-GAP-ANALYSIS.md) | Where documentation disagrees with the shipped site | Audit — see file |
| [06-UI-INCONSISTENCIES.md](./06-UI-INCONSISTENCIES.md) | Cross-surface inconsistencies (tokens, sizes, states) | Audit — see file |
| [07-ACCESSIBILITY-AUDIT.md](./07-ACCESSIBILITY-AUDIT.md) | Accessibility findings and WCAG 2.2 AA gaps | Audit — see file |
| [../design-system/PROPOSAL.md](../design-system/PROPOSAL.md) | RayuCode Design System v1.0 draft: the proposed standard (tokens, type, buttons, forms, motion, governance, measured contrast) | **Draft — proposed, NOT approved** |

Reading order for a new contributor: this file → [PROPOSAL § Confirmed decisions](../design-system/PROPOSAL.md#confirmed-decisions-2026-12-31) → the audit(s) for the surface you are changing → the matching phase table below.

## 2. Confirmed decisions (user, 2026-12-31)

These three directions are **settled** and are not reopened by this document:

1. **Official spelling is `RayuCode`** (one word). Current source still carries `Rayu Code` (71 literal occurrences across `app/`, `components/`, `lib/` at baseline via `git grep -o`, including `app/layout.tsx` metadata) — corrected as files are touched, not mass-renamed.
2. **Retain Blue Aurora**, with **dark as the default theme** and a **light theme**; **white-label action buttons must use a darker, accessible blue** (`#005BD4` is the proposed candidate, not yet approved).
3. **Current site first** — evolve what ships at `3e20b55`; **historical plans are reference only** (`DESIGN.md`, `DESIGN.voltagent.bak.md`, older `PRODUCT.md` notes) and are not edited here.

Everything numeric or structural in the proposal — hex values, sizes, radii, breakpoints, durations — is **proposed** and needs approval.

## 3. Decision status legend

| Status | Meaning |
|---|---|
| **Confirmed** | Decided by the user (2026-12-31). Not up for redesign. |
| **Proposed** | Written in this audit set / PROPOSAL; needs approval before code changes. |
| **Pending** | Needs an owner decision or missing evidence. |
| **Deferred** | Explicitly later; no action now. |

## 4. NOW — decisions and low-risk fixes to settle first

| # | Area | Current at `3e20b55` | Recommended | Decision |
|---|---|---|---|---|
| N1 | Design-system approval | No single standard; five token worlds coexist — `globals.css` warm-paper "Relay" purple, `blue-aurora.css`, `console.css` (`.rc`), `admin.css` (`.admin-root` warm paper/violet), `miniapp.module.css` (`--mp-*`). | Approve [PROPOSAL.md](../design-system/PROPOSAL.md) v1.0 (or amend it) as the standard; Blue Aurora semantic tokens are the end state for all surfaces. | **Proposed** |
| N2 | White-label action contrast | White on `#3B8BFF` = **3.32:1** (blue CTAs, `.rc --primary`); white on `#006EFF` = **4.49:1** — both fail 4.5:1 for 14–16px labels. | `--action: #005BD4` (6.09:1 with white; 3.22:1 vs dark page, 3.07 surface, 2.97 raised); hover `#0A66E3`/`#004FB8`, active `#0058CC`/`#00439C` (dark active `#0058CC` is 2.91 on surface, 2.81 on raised); 1px `--action-edge` `#3B8BFF` on dark `--surface`/`--raised` in every state. `#006EFF`/`#3B8BFF` stop being fills behind white text. | **Confirmed direction** (darker accessible blues); specific hex + edge rule **Proposed** |
| N3 | Brand spelling | `Rayu Code` in metadata (`app/layout.tsx` title/template) and **71 literal occurrences** across `app/`, `components/`, `lib/` (30 files, `git grep -o`); `RayuCode` already used **875** times in the same tree. | New and edited copy uses `RayuCode`; fix metadata/strings when touching the file; no mass rename this round. | **Confirmed** (spelling); rollout **Proposed** |
| N4 | Control boundaries | Decorative hairlines (`--ba-line` `#C9DAF5` light 1.33:1; `#1B315A` dark 1.53:1) are the only border role; inputs/checkboxes/secondary buttons have no 3:1 boundary role. | Add `--line-strong` for controls: light `#6A8BBC` (3.09–3.48:1), dark `#4E6B9C` (3.36–3.65:1); keep `--line` decorative only. | **Proposed** |
| N5 | Light status text | `#8A6A02` warning on `#EAF2FF` = **4.499803:1** (rounds to 4.50 but fails); `#CF2D56` danger on `#EAF2FF` = 4.4785:1. | `--warning` light `#806200` (5.09–5.73:1); `--danger` light `#C62850` (4.88–5.50:1). | **Proposed** |
| N6 | Focus visibility | Outline rules differ by scope; sticky 72px header can cover focused targets; no shared `scroll-padding-top`. | 2px solid `--focus` with 2px offset everywhere (light `#005BD4`, dark `#3B8BFF`, both ≥5.4:1); `scroll-padding-top` ≥ 80px; never remove outlines. | **Proposed** (WCAG 2.4.7 / 2.4.11 requirement) |
| N7 | Button sizes | Mixed heights across CSS: 36, 40, 44, 48px (`--ba-control-h: 48px`; home/hero 40–44; rows 36); 10px is the most common current button/input radius (`docs.module.css`), with 5–9px and 11–14px drift elsewhere. | 36 compact · 44 default · 48 prominent · 56 optional as **min-heights** (grow at 200% zoom); labels 13px compact (Khmer ≥14px) / 14px default / 16px prominent / 17px optional-56, weight 500; **10px radius preserved** for buttons and inputs, 12px cards, 16px dialogs/media, 999px pills (PROPOSAL §4–5). | **Proposed** |
| N8 | Typography + Khmer | `--ba-text-*` px clamps (hero 42→72); docs UI labels down to 10.5–13px; `brand.css` resets tracking for `[lang="km"]` but Khmer leading is not raised above Latin. | Semantic rem scale (PROPOSAL §3.2): body 16/1.75 Khmer leading, display 1.32 Khmer, headings Rayu Custom Color/Rayu Khmer 400 only, caption floor 13px Latin / 14px Khmer, no uppercase labels; per-surface titles — docs/legal/auth 32→40, dashboard (workspace) 28→32, admin 24→28, marketing hero 40→68 — with HTML heading levels kept independent of visual tokens. | **Proposed** |
| N9 | Form accessibility baseline | Field labels, error wiring and control sizes vary by surface; controls use 14–16px text in places. | 16px control text, visible label above, 44px control (48 promoted), `aria-invalid` + text error (not colour-only), error summary on submit. | **Proposed** |
| N10 | Documentation state | `DESIGN.md` describes a superseded warm-paper purple system; audits have no index. | 08 is the entrypoint; PROPOSAL is the draft standard; historical files stay untouched and reference-only. | **Confirmed** (current site first; historical reference only) |

## 5. NEXT — implementation after approval

| # | Area | Current | Recommended | Decision |
|---|---|---|---|---|
| X1 | Token consolidation | Blue Aurora scoped to `.rs.rs-blue` for `/`, `/download`, `/product/*`, `/models/*`, `/plans` and header/footer of `/dashboard` (`SiteChrome.tsx`); docs/auth/other public routes keep the `.rs` paper theme; admin uses warm paper/violet; miniapp defines `--mp-*`; dashboard `.rc` re-points legacy names. | One canonical Blue Aurora token block; legacy scoped names (`--green`, `--bg`, `.rc`, `.admin-root`, `--mp-*`) alias it. Migrate surface-by-surface in order: public marketing → docs → auth → dashboard → admin → miniapp. No visual redesign. | **Proposed** (after v1.0 approval) |
| X2 | Token implementation | `app/blue-aurora.css` holds 9 palette hexes + layout/type vars; `globals.css` holds the other palette; Tailwind maps only 3 font families. | Add the approved semantic tokens (`--action*`, `--line-strong`, `--link*`, `--focus`, status), map type scale/screens in `tailwind.config.js`, remove duplicate hexes from component CSS. | **Proposed** |
| X3 | Button/control primitives | Button CSS is duplicated per scope (`_home/home.css`, `blue-home.css`, `site.css`, `docs.module.css`, `console.css`, `admin.css`, `miniapp.module.css`). | One shared primitive or class set for the 4 sizes (min-height), 5 variants and 8 states on the 10px radius (PROPOSAL §5); tables/toolbars use compact 36px with 44px hit areas. | **Proposed** |
| X4 | Typography rollout | Mixed px sizes and leading; docs prose labels 10.5–13px; Khmer chrome labels (`lang="km"`) inherit Latin leading. | Apply PROPOSAL §3 rem scale; Khmer leading via `lang="km"` selectors; raise sub-13px UI text; keep docs measure ≤72ch. | **Proposed** |
| X5 | Forms | Inconsistent labels/errors/disabled vs read-only; some inputs below 16px. | PROPOSAL §6 anatomy, validation timing, `aria-describedby`, required wording, checkbox/radio 44px hit areas. | **Proposed** |
| X6 | Icons | Both `lucide-react` and `@heroicons/react` in dependencies. | `lucide-react` canonical (stroke 1.75; 16/18/20/24); freeze heroicons and migrate touched files; provider logos stay in `public/brand`. | **Proposed** |
| X7 | Motion | Hero session playback, scroll reveal (`.rv`), per-scope durations. | Tokenised durations/easing (150/200/300/500/700ms); reduced-motion skips playback and reveal; any auto motion >5s exposes pause/stop (2.2.2). | **Proposed** |
| X8 | Metadata/theme edges | `<meta name="theme-color">` is `prefers-color-scheme`-based (`#F4F8FF` light / `#050B1C` dark) while theme defaults to dark. | Derive `theme-color` from resolved `data-theme`; keep pre-paint script as source of truth. | **Proposed** |
| X9 | Contrast gate | Contrast ratios recorded only in comments (`blue-aurora.css`, `globals.css`). | Add the Python contrast check (PROPOSAL §2.7) as a repo script and CI check; every token PR includes measured pairs. | **Proposed** |
| X10 | Dashboard/admin states | Loading/empty/error patterns vary by page. | Shared states per PROPOSAL §9: skeleton/spinner + label, empty with one action, error with recovery, success confirmation. | **Proposed** |
| X11 | Copy sweep (files touched) | `Rayu Code` in metadata/strings. | Use `RayuCode` in titles, descriptions, alt text and empty states as files are edited. | **Confirmed** (spelling) |

## 6. LATER — after the migration settles

| # | Area | Recommended | Decision |
|---|---|---|---|
| L1 | WCAG 2.2 AA verification round | Manual pass per 07: keyboard only, 200% text zoom, 400% zoom reflow, screen reader spot-check of nav/forms, Khmer locale check. | **Proposed** |
| L2 | Legacy alias retirement | Delete warm-paper/violet legacy aliases and per-scope palettes after every surface is migrated; `blue-aurora.css` becomes the single token file. | **Deferred** |
| L3 | Theme options | Decide whether to add a "System" theme option alongside dark default and light; keep dark default unless changed. | **Pending** |
| L4 | Historical docs | Reconcile `DESIGN.md`, `DESIGN.voltagent.bak.md` and `PRODUCT.md` into an archive note that points to the approved design system — only with explicit approval, and only after v1.0 is approved. | **Deferred** |
| L5 | Living style reference | Optional internal specimen page (brand room or docs) generated from tokens for quick visual review. | **Deferred** |
| L6 | Density modes | Evaluate compact table density for admin and `56px` CTA usage review once the base system is stable. | **Deferred** |
| L7 | Ownership and versioning | Name a design-system owner and adopt minor/major versioning as in PROPOSAL §11. | **Pending** |

## 7. Checklists and acceptance criteria

### 7.1 Phase 2 delivery gate (this document set)

- [x] `08-RECOMMENDATIONS.md` is the entrypoint and links 01–07 plus the proposal by relative path.
- [x] `docs/design-system/PROPOSAL.md` separates **Confirmed** decisions from **Proposed** values.
- [x] Contrast verified in Python for every proposed foreground/background pair, both themes, including button states (`#005BD4` base).
- [x] WCAG 2.2 AA requirements are separated from preferences, with W3C links.
- [x] No code, active documentation, historical file or website change in this phase (only new files under `docs/`).
- [ ] **Open:** user approval of PROPOSAL §12 decisions 1–5 before any implementation starts.

### 7.2 Per-change checklist (copy into every future UI PR)

- [ ] Uses approved semantic tokens; no raw hex in component CSS.
- [ ] Every new/changed pair measured in light **and** dark; text ≥4.5:1, non-text ≥3:1 (see PROPOSAL §2.6).
- [ ] Focus: 2px outline + 2px offset visible and not obscured by the sticky header.
- [ ] Targets ≥24×24 CSS px (prefer 44); compact 36px only in dense chrome with ≥8px gap.
- [ ] Khmer check: correct face, raised leading, no tracking/uppercase, ≥14px body.
- [ ] Button uses one of the four sizes and has hover, active, focus, disabled, loading and (where applicable) selected states.
- [ ] Form fields have labels, text errors wired with `aria-invalid`/`aria-describedby`, and required wording.
- [ ] Motion respects `prefers-reduced-motion`; nothing auto-plays >5s without pause/stop.
- [ ] Copy uses the spelling `RayuCode`.
- [ ] `npm run typecheck`, `npm run lint`, `npm run test` pass; `git diff --check` clean.
- [ ] Visual check in both themes at 320 / 768 / 1280px plus a keyboard tab pass (320px reflow is a design target, not yet tested).

### 7.3 NEXT exit criteria

- One Blue Aurora token source consumed by marketing, docs, auth, dashboard, admin and miniapp; no warm-paper/violet tokens remain in surface scopes.
- All pairs in the approved contrast table re-measured and pass; automated contrast script runs in CI.
- Button/control primitives ship the 4 sizes and defined states; duplicated per-scope button CSS removed.
- Type scale applied with Khmer leading; no UI text below the approved floor.
- Docs updated: PROPOSAL bumped from Draft to approved version, 08 decisions updated from Proposed to Confirmed.
- Regression suite (`npm run test`, `npm run typecheck`, `npm run lint`) green.

## 8. Guardrails for this round

- **Do not** edit `DESIGN.md`, `DESIGN.voltagent.bak.md`, `PRODUCT.md`, `SECURITY-AUDIT-REPORT.md`, site code, tokens, or any route while working from this entrypoint.
- **Do not** treat proposed values as approved; the three Confirmed decisions are the only settled ground.
- **Do not** add dependencies, fonts or icon libraries; proposals only.
- **Do not** claim accessibility compliance from automated contrast alone — 1.4.1, 1.4.4, 1.4.10, 2.4.7 and 2.4.11 need manual verification.
- The audits are point-in-time snapshots of `3e20b55`; re-check source before acting on a stale line.

## 9. Decision log

| Date | Decision | Status |
|---|---|---|
| 2026-12-31 | Official spelling is `RayuCode` | Confirmed (user) |
| 2026-12-31 | Retain Blue Aurora; dark default + light theme; darker accessible blues behind white button labels | Confirmed (user) |
| 2026-12-31 | Current site first; historical plans reference only | Confirmed (user) |
| 2026-12-31 | `#005BD4` action stack (with dark-surface edge rule; `--danger` status separated from `--danger-fill`), control border and status colour corrections, per-surface type scale, button sizes (36/44/48/56 min-heights on retained 10px radius), radii, breakpoints | Proposed — awaiting approval |
| 2026-12-31 | Governance model, single token source, contrast gate, AI reuse contract | Proposed — awaiting approval |
