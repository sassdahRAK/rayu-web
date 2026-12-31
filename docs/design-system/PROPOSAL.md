# RayuCode Design System v1.0 — Draft Proposal


> **Reference only — DRAFT, NOT APPROVED (2026-12-31).** Point-in-time work at baseline `3e20b55`; nothing here is approved guidance, a design target, or a guarantee of current runtime behavior. Functional preservation requirements are in [docs/product/](../product/FUNCTIONAL-REQUIREMENTS.md); document index: [docs/README.md](../README.md). Future design may diverge freely while preserving those requirements.

**Status:** DRAFT — **proposed, NOT approved.** Only the three directions in [Confirmed decisions](#confirmed-decisions-2026-12-31) are decided.
**Baseline:** `3e20b55` (`main`) · **Date:** 2026-12-31
**Companion documents:** [08-RECOMMENDATIONS.md](../audits/08-RECOMMENDATIONS.md) (priorities, decision log) · [01](../audits/01-CURRENT-WEBSITE-AUDIT.md) · [02](../audits/02-DESIGN-INVENTORY.md) · [03](../audits/03-COMPONENT-INVENTORY.md) · [04](../audits/04-PAGE-INVENTORY.md) · [05](../audits/05-DOCUMENT-GAP-ANALYSIS.md) · [06](../audits/06-UI-INCONSISTENCIES.md) · [07](../audits/07-ACCESSIBILITY-AUDIT.md)

This is the draft standard for **rayu-web** only: public marketing, docs, auth, account dashboard, staff admin and the Telegram miniapp. It describes the site as it is today and proposes a single, accessible Blue Aurora system on top of it. Nothing here changes code, tokens, pages or historical documents; implementation is scheduled in [08-RECOMMENDATIONS.md](../audits/08-RECOMMENDATIONS.md).

## Confirmed decisions (2026-12-31)

These come from the user and are **not** up for redesign:

1. **Official spelling is `RayuCode`** (one word, capital R, capital C). Treat `Rayu Code` as legacy copy to be corrected as files are touched.
2. **Blue Aurora is the retained palette**, with **dark as the default theme** and a **light theme** available. **White-label action buttons must use a darker, accessible blue** (the `#005BD4` candidate below is proposed, not approved).
3. **Current site first** — this system evolves what ships at `3e20b55`; **historical plans are reference only** (`DESIGN.voltagent.bak.md`, the warm-paper `DESIGN.md` system, older `PRODUCT.md` notes).

Everything else in this file — every hex, size, radius, breakpoint, duration, and component rule — is **PROPOSED** and awaits approval.

## Sources inspected

- Tokens and themes: [app/blue-aurora.css](../../app/blue-aurora.css), [app/globals.css](../../app/globals.css), [console.css](<../../app/(app)/console.css>), [admin.css](../../app/admin/admin.css), [miniapp.module.css](../../app/miniapp/miniapp.module.css).
- Brand faces and roles: [public/brand/brand.css](../../public/brand/brand.css), [app/layout.tsx](../../app/layout.tsx), [app/(main)/components/SiteChrome.tsx](<../../app/(main)/components/SiteChrome.tsx>), [tailwind.config.js](../../tailwind.config.js).
- Styling model: Next.js 16 App Router with Tailwind 3 utilities (`@tailwind` layers in `globals.css`), a brand stylesheet linked from the root layout, and per-surface scoped CSS variables — see `node_modules/next/dist/docs/01-app/01-getting-started/11-css.md`.
- Design standards: `frontend-design` skill (restraint, one authored moment, no decorative all-caps labels, no templates).

---

## 1. Principles

- **Current site first.** Migrate the shipped Blue Aurora surfaces and the token worlds that already exist; do not redesign the product.
- **One accent, measured.** Blue marks action, links and focus. Every foreground/background pair must have a measured ratio before it ships; silence on contrast is not approval.
- **Dark default, light equal.** Dark (`#050B1C` family) is the default first visit; light (`#F4F8FF` family) is a full peer, not a filter.
- **Khmer is a first-class script.** Fonts, leading, casing and tracking rules are defined for Khmer from the start, not patched later.
- **Density follows the surface.** Marketing persuades, docs read, dashboard operates, admin is dense and keyboard-first, miniapp is a single mobile task. One palette and type system, different rhythm.
- **Restraint.** No glows, gradient text, a second accent, all-caps labels, or decorative motion. One authored motion moment per page at most.

---

## 2. Colour and themes

### 2.1 Theme model

- `data-theme` on `<html>`, set **before first paint** by the existing inline script in [app/layout.tsx](../../app/layout.tsx) from `localStorage["rayu-theme"]`; values `dark` (default when absent or invalid) and `light`.
- `prefers-color-scheme` is **not** the default selector; the theme switch is explicit and persisted. A "System" option is a later decision (§12).
- `color-scheme` follows the theme; form controls, scrollbars and native pickers must match.
- **Proposed:** derive `<meta name="theme-color">` from the resolved `data-theme` (`#050B1C` dark / `#F4F8FF` light). The current media-based pair in `layout.tsx` can disagree with the default-dark choice.
- **Proposed:** during migration each surface keeps its existing scope (`.rs.rs-blue`, `.rc`, `.admin-root`, `.mp`) but aliases to one canonical token set; the end state is a single `:root` Blue Aurora token block with no per-surface colour definitions.

### 2.2 Core palette (Blue Aurora nine — retained)

| Role token | Dark (default) | Light | Notes |
|---|---|---|---|
| `--bg` | `#050B1C` | `#F4F8FF` | Page canvas |
| `--surface` | `#08112A` | `#EAF2FF` | Section / inset fill |
| `--raised` | `#0B1433` | `#FFFFFF` | Cards, dialogs, inputs |
| `--line` | `#1B315A` | `#C9DAF5` | **Decorative** hairline only — 1.53:1 / 1.33:1, never a control boundary |
| `--primary` | `#006EFF` | `#006EFF` | Non-text / large-display accent only (white on it is 4.49:1 — fails 4.5:1) |
| `--accent` | `#3B8BFF` | `#3B8BFF` | Dark-mode link/focus role; never a white-label fill |
| `--ink` | `#FFFFFF` | `#071A3A` | Headings, primary text |
| `--body` | `#B9CFF0` | `#27446F` | Body copy |
| `--muted` | `#8FA8D8` | `#4F6A99` | Secondary text, placeholders, meta — lowest readable text role |

### 2.3 Proposed additions (NOT approved)

| Token | Dark | Light | Role | Measured |
|---|---|---|---|---|
| `--action` | `#005BD4` | `#005BD4` | White-label primary fill, light-theme link | white 6.09:1 |
| `--action-hover` | `#0A66E3` | `#004FB8` | Hover fill | white 5.22:1 / 7.47:1 |
| `--action-active` | `#0058CC` | `#00439C` | Pressed fill | white 6.43:1 / 9.20:1 |
| `--link` | `#3B8BFF` | `#005BD4` | Inline/body link text | 5.44–5.90:1 / 5.41–6.09:1 |
| `--link-hover` | `#FFFFFF` | `#00439C` | Link hover | 18.07–19.61:1 / 8.17–9.20:1 |
| `--focus` | `#3B8BFF` | `#005BD4` | Focus ring | 5.44–5.90:1 / 5.41–6.09:1 |
| `--line-strong` | `#4E6B9C` | `#6A8BBC` | **Control** boundary (inputs, checkboxes, secondary buttons) | 3.36–3.65:1 / 3.09–3.48:1 |
| `--success` | `#7FD1A8` | `#0F7B4F` | Status text/icons | 9.97–10.82:1 / 4.70–5.29:1 |
| `--warning` | `#F0B64E` | `#806200` | Status text/icons | 9.90–10.74:1 / 5.09–5.73:1 |
| `--danger` | `#F47B97` | `#C62850` | **Status text/icons only** — never a button fill | 6.99–7.59:1 / 4.88–5.50:1 |
| `--danger-fill` | `#C62850` | `#C62850` | Destructive action fill (white label) | white 5.50:1 |
| `--danger-fill-hover` | `#B32547` | `#B32547` | Destructive hover/active fill (white label) | white 6.42:1 |
| `--action-edge` | `#3B8BFF` | `transparent` | 1px edge for action fills on dark `--surface`/`--raised` | 5.44:1 vs `#0B1433` |
| `--danger-edge` | `#F47B97` | `transparent` | 1px edge for danger fills on dark `--surface`/`--raised` | 6.99:1 vs `#0B1433` |

Why `#005BD4`: the current white-label fills fail WCAG AA for normal text — white on `#3B8BFF` is **3.32:1** (used by `.rs.rs-blue` CTAs and `.rc --primary`) and white on `#006EFF` is **4.49:1**. `#005BD4` measures **6.09:1** with white, stays ≥3:1 against the dark page (3.22:1), and works unchanged as a light-theme link colour (5.72:1 on `#F4F8FF`).

Status text changes vs today (light): `--warning` moves `#8A6A02 → #806200` and `--danger` moves `#CF2D56 → #C62850`, because on `--surface` `#EAF2FF` the existing values measure **4.499803:1** and **4.4785:1** — both below 4.5:1.

**Status vs action naming.** `--danger` is the *status* text/icon role; `--danger-fill` / `--danger-fill-hover` are the *action* fill roles for destructive buttons. In light the two happen to share `#C62850`; the tokens stay separate so status text and button fill can diverge later without a rename.

### 2.4 Action buttons (white label) — proposed

| Theme | State | Fill | Label | Label contrast | Fill vs `bg` | vs `surface` | vs `raised` |
|---|---|---|---|---|---|---|---|
| Light | default | `#005BD4` | `#FFFFFF` | 6.09:1 | 5.72 | 5.41 | 6.09 |
| Light | hover | `#004FB8` | `#FFFFFF` | 7.47:1 | 7.02 | 6.63 | 7.47 |
| Light | active | `#00439C` | `#FFFFFF` | 9.20:1 | 8.64 | 8.17 | 9.20 |
| Dark | default | `#005BD4` | `#FFFFFF` | 6.09:1 | 3.22 | 3.07 | **2.97** |
| Dark | hover | `#0A66E3` | `#FFFFFF` | 5.22:1 | 3.76 | 3.58 | 3.46 |
| Dark | active | `#0058CC` | `#FFFFFF` | 6.43:1 | 3.05 | **2.91** | **2.81** |

- Light states pass 3:1 against all three light surfaces without an edge, and hover/active get **darker**.
- Dark hover and active get **lighter** than default (`#0A66E3`, then back down to `#0058CC` on press, still lighter than the light-mode pair). `#0058CC` is **darker** than `#005BD4`: it clears 3:1 on the page (`bg` 3.05) but measures **2.91:1 on `--surface` `#08112A`** and **2.81:1 on `--raised` `#0B1433`**.
- **Rule on dark:** any action fill placed on `--surface` or `--raised` carries the 1px `--action-edge` (`#3B8BFF`) in every state — default is 3.07 / 2.97, active is 2.91 / 2.81 there, and hover is 3.58 / 3.46. On `--bg` alone, all three dark states clear 3:1 and no edge is needed. The edge is a boundary cue against the surface; it is not part of the label contrast.
- **Danger button:** fill `--danger-fill` `#C62850`, label `#FFFFFF` (5.50:1), hover/active `--danger-fill-hover` `#B32547` (6.42:1), active = hover fill + inset shadow. Light surfaces: 5.16 (`bg`) / 4.88 (`surface`) / 5.50 (`raised`) — no edge needed. Dark: default is 3.57 / 3.40 / 3.29, but **hover is 3.06 on `bg`, 2.91 on `surface`, 2.82 on `raised`** — so on dark `--surface`/`--raised` the danger button carries `--danger-edge` (`#F47B97`, 6.99:1 vs `#0B1433`) on hover and active (and in its default state for a consistent outline).

### 2.5 Status tints (proposed, composited over the named surface)

| Status | Light text / 10% tint on `#FFFFFF` | Dark text / 14% tint on `#0B1433` |
|---|---|---|
| success | `#0F7B4F` on `#E7F2ED` — 4.62:1 | `#7FD1A8` on `#1B2E43` — 7.63:1 |
| warning | `#806200` on `#F2EFE6` — 4.98:1 | `#F0B64E` on `#2B2B37` — 7.65:1 |
| danger | `#C62850` on `#F9EAEE` — 4.72:1 | `#F47B97` on `#2C2241` — 5.75:1 |

Status is always **icon + text**, never colour alone (WCAG 1.4.1).

### 2.6 Contrast verification (computed in Python; exact pairs)

Measured over the three surfaces each theme uses: light `#F4F8FF` / `#EAF2FF` / `#FFFFFF`; dark `#050B1C` / `#08112A` / `#0B1433`. Minimum for text is 4.5:1 (WCAG 2.2 1.4.3 AA, normal size); non-text (focus, border) is 3:1 (1.4.11 AA). Large-text 3:1 is not used to exempt any proposed label.

**Light theme**

| Foreground token | Hex | on `#F4F8FF` | on `#EAF2FF` | on `#FFFFFF` | Min | Result |
|---|---|---|---|---|---|---|
| ink | `#071A3A` | 16.19 | 15.31 | 17.24 | 4.5 | PASS |
| body | `#27446F` | 9.20 | 8.70 | 9.80 | 4.5 | PASS |
| muted | `#4F6A99` | 5.12 | 4.84 | 5.45 | 4.5 | PASS |
| link | `#005BD4` | 5.72 | 5.41 | 6.09 | 4.5 | PASS |
| link hover | `#00439C` | 8.64 | 8.17 | 9.20 | 4.5 | PASS |
| focus ring | `#005BD4` | 5.72 | 5.41 | 6.09 | 3.0 | PASS |
| control border | `#6A8BBC` | 3.27 | 3.09 | 3.48 | 3.0 | PASS |
| success | `#0F7B4F` | 4.97 | 4.70 | 5.29 | 4.5 | PASS |
| warning | `#806200` | 5.38 | 5.09 | 5.73 | 4.5 | PASS |
| danger text | `#C62850` | 5.16 | 4.88 | 5.50 | 4.5 | PASS |
| disabled text | `#4F6A99` on `#EAF2FF` | — | 4.84 | — | 4.5 (exempt; internal target) | PASS |

**Dark theme**

| Foreground token | Hex | on `#050B1C` | on `#08112A` | on `#0B1433` | Min | Result |
|---|---|---|---|---|---|---|
| ink | `#FFFFFF` | 19.61 | 18.68 | 18.07 | 4.5 | PASS |
| body | `#B9CFF0` | 12.37 | 11.79 | 11.40 | 4.5 | PASS |
| muted | `#8FA8D8` | 8.18 | 7.79 | 7.54 | 4.5 | PASS |
| link | `#3B8BFF` | 5.90 | 5.63 | 5.44 | 4.5 | PASS |
| link hover | `#FFFFFF` | 19.61 | 18.68 | 18.07 | 4.5 | PASS |
| focus ring | `#3B8BFF` | 5.90 | 5.63 | 5.44 | 3.0 | PASS |
| control border | `#4E6B9C` | 3.65 | 3.48 | 3.36 | 3.0 | PASS |
| success | `#7FD1A8` | 10.82 | 10.31 | 9.97 | 4.5 | PASS |
| warning | `#F0B64E` | 10.74 | 10.24 | 9.90 | 4.5 | PASS |
| danger text | `#F47B97` | 7.59 | 7.23 | 6.99 | 4.5 | PASS |
| disabled text | `#8FA8D8` on `#0B1433` | — | — | 7.54 | 4.5 (exempt; internal target) | PASS |

**Current values that fail today (evidence for 08):**

| Pair | Ratio | Requirement | Verdict |
|---|---|---|---|
| `#FFFFFF` on `#3B8BFF` (blue CTA accent) | 3.32:1 | 4.5:1 | FAIL |
| `#FFFFFF` on `#006EFF` (primary) | 4.49:1 | 4.5:1 | FAIL |
| `#C9DAF5` as a control border on `#F4F8FF` | 1.33:1 | 3.0:1 | FAIL |
| `#1B315A` as a control border on `#050B1C` | 1.53:1 | 3.0:1 | FAIL |
| `#8A6A02` status text on `#EAF2FF` | 4.499803:1 | 4.5:1 | FAIL (below 4.5 even though it rounds to 4.50) |
| `#CF2D56` status text on `#EAF2FF` | 4.4785:1 | 4.5:1 | FAIL |

### 2.7 Method, and WCAG 2.2 AA requirements vs preferences

**Method.** Ratios use the WCAG 2.x relative-luminance formula (sRGB channel linearisation, `(L1 + 0.05) / (L2 + 0.05)`), printed to two decimals. Translucent status tints are measured as composited blends over the stated surface (10% light, 14% dark). Solid colours are deterministic, so this matches rendered output; it does not cover anti-aliasing or image backgrounds. Re-run before changing any token:

```python
def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def L(h):  # '#RRGGBB' -> relative luminance
    h = h.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)

def contrast(a, b):
    la, lb = sorted((L(a), L(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)
```

**AA requirements this system must meet:**
- **1.4.3 Contrast (Minimum):** 4.5:1 for normal text, 3:1 for large text (≥24px regular or ≥18.66px bold). All proposed text roles clear 4.5:1 on all three surfaces.
- **1.4.11 Non-text Contrast:** 3:1 for UI component boundaries/states, focus indicators and essential graphics. Drives `--line-strong` and the focus ring.
- **1.4.1 Use of Colour:** link underlines in prose; status is icon + text; selected/error states never rely on colour alone.
- **1.4.4 Resize Text** (200%) and **1.4.10 Reflow** (320 CSS px is the design **target**, not yet browser-tested in this phase): rem-based type, responsive layout, min-heights on controls. **1.4.12 Text Spacing:** no fixed-height text containers.
- **2.4.7 Focus Visible** and **2.4.11 Focus Not Obscured (Minimum, new in 2.2):** visible ring, plus `scroll-padding-top` ≥ the 72px header so sticky chrome never hides a focused control.
- **2.5.8 Target Size (Minimum, new in 2.2):** 24×24 CSS px hit targets. Our 36px compact button is above the floor; 44px default meets the AAA target (2.5.5).
- **3.3.1 / 3.3.3 Error Identification and Suggestion;** **1.4.13 Content on Hover or Focus** for tooltips.

**Preferences, not AA requirements (adopted where cheap, never cited as compliance):**
- 7:1 enhanced text contrast (AAA 1.4.6) — the dark theme clears it for most roles; light `--muted` does not and is not required to.
- 44×44 target size (AAA 2.5.5) — our default button meets it; compact 36px does not, and is allowed only in dense chrome with spacing.
- 3:1 focus-appearance area/contrast (AAA 2.4.13) — we target 3:1 anyway, but AA only requires visible, unobscured focus (2.4.7/2.4.11).
- `prefers-reduced-motion` — not a WCAG criterion; the related AAA criterion is 2.3.3 Animation from Interactions, and 2.2.2 Pause/Stop/Hide (A) applies to moving content lasting more than 5 seconds.

References: [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Understanding 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Understanding 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) · [Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) · [Understanding 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) · [Understanding 1.4.6](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html)

---

## 3. Typography

### 3.1 Families and fallbacks

| Role | Font stack (as registered in [public/brand/brand.css](../../public/brand/brand.css)) | Weights | Rules |
|---|---|---|---|
| Heading — Latin | `"Rayu Custom Color"` → `"Rayu Khmer"` → `"Kantumruy Pro"` → `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | 400 only | Display cuts ship Regular; `font-synthesis-weight: none` prevents fake bold. Never set 500–700 on this face. |
| Heading — Khmer | `"Rayu Khmer"` → same fallbacks | 400 only | Applied via the Khmer `unicode-range`; no uppercase, no tracking. |
| Body / UI — Latin + Khmer | `"Kantumruy Pro"` → `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | 100–700 variable | Default for body, nav, buttons, labels, forms. 400 body, 500 labels/nav, 600 button/card title. |
| Mono | `ui-monospace, "SFMono-Regular", "SF Mono", Menlo, Consolas, "Liberation Mono", monospace` (proposed canonical stack) | 400–500 | Code, commands, keys, tabular numbers (`font-variant-numeric: tabular-nums`). **Proposed:** drop `"JetBrains Mono"` from the stack — it is named in `blue-aurora.css`/`DESIGN.md` but is not self-hosted. |

Rules:
- `brand.css` stays the only place `@font-face` rules live; never redeclare faces in component CSS. `font-display: swap`; fonts are self-hosted (CSP `font-src 'self' data:`).
- **Khmer leading is taller.** Khmer stacked vowels/subscripts collide at Latin leading. Proposed: apply the Khmer column below whenever `lang="km"` content is set, and set `letter-spacing: normal; text-transform: none;` (already enforced for `[lang="km"]` in `brand.css`).
- **Khmer minimum size 14px** for body copy; never apply the 12px caption/overline roles to Khmer text.
- Root font size stays 16px; sizes are in `rem` so 200% browser text zoom works (1.4.4). Body and control text never go below 13px.

### 3.2 Semantic responsive type scale (proposed)

Sizes are mobile → desktop via `clamp()`; line-heights are unitless, Latin first, Khmer second.

| Token | Role / usage | Face | Weight | Size (mobile → desktop) | Line-height (Latin / Khmer) | Tracking |
|---|---|---|---|---|---|---|
| `--type-display` | Marketing hero `h1`; one per page | Heading | 400 | 40 → 68px (`2.5rem` → `4.25rem`) | 1.08 / 1.32 | −0.02em (Latin only) |
| `--type-title` | Docs / legal / auth page title `h1` | Heading | 400 | 32 → 40px (`2rem` → `2.5rem`) | 1.12 / 1.36 | −0.02em (Latin only) |
| `--type-workspace-title` | Dashboard (workspace) page title `h1` | Heading | 400 | 28 → 32px (`1.75rem` → `2rem`) | 1.18 / 1.40 | −0.015em (Latin only) |
| `--type-admin-title` | Admin console page title `h1` | Heading | 400 | 24 → 28px (`1.5rem` → `1.75rem`) | 1.22 / 1.44 | −0.01em (Latin only) |
| `--type-section` | Marketing section `h2` (landing pages only) | Heading | 400 | 30 → 44px (`1.875` → `2.75rem`) | 1.14 / 1.38 | −0.015em (Latin only) |
| `--type-subheading` | Subsection `h3`, card-group heading | Heading | 400 | 22 → 28px (`1.375` → `1.75rem`) | 1.24 / 1.45 | −0.01em (Latin only) |
| `--type-card-title` | UI card / panel `h4` | Body | 600 | 18 → 20px (`1.125` → `1.25rem`) | 1.35 / 1.55 | 0 |
| `--type-lead` | Subtitle / intro paragraph under a heading | Body | 400 | 18 → 20px (`1.125` → `1.25rem`) | 1.55 / 1.75 | 0 |
| `--type-body` | Body copy, docs prose, chat | Body | 400 | 16px (`1rem`) | 1.60 / 1.75 | 0 |
| `--type-body-sm` | Secondary body, dense descriptions | Body | 400 | 14px (`0.875rem`) | 1.50 / 1.70 | 0 |
| `--type-caption` | Meta, timestamps, helper text, footnotes | Body | 400 | 13px (`0.8125rem`) | 1.45 / 1.65 | 0 |
| `--type-nav` | Top-nav and sidebar links | Body | 500 | 15px (`0.9375rem`) | 1.40 / 1.60 | 0 |
| `--type-label` | Form labels, field hints, chip text | Body | 500 | 13px (`0.8125rem`) | 1.40 / 1.60 | 0 |
| `--type-overline` | Optional eyebrow/group label (sentence case, not all-caps) | Body | 600 | 12px (`0.75rem`) | 1.40 / 1.60 | +0.04em (Latin only) |
| `--type-button` | Button label | Body | 500 | 13px compact (Khmer ≥14px) · 14px default · 16px prominent · 17px optional-56 | 1.20 / 1.40 | 0 |
| `--type-badge` | Badge / pill / status chip | Body | 500 | 12px (`0.75rem`) | 1.35 / 1.55 | 0 |
| `--type-code` | Inline code | Mono | 400 | `0.875em` (~14px) | 1.50 | 0 |
| `--type-code-block` | Code blocks, install commands | Mono | 400 | 14px (13px in dashboard/logs) | 1.65 | 0 |
| `--type-table` | Table cells, dashboard numbers | Body | 400 | 14px (13px admin) | 1.50 / 1.70 | 0; tabular numerals |
| `--type-kbd` | Keyboard keys | Mono | 500 | 12px (`0.75rem`) | 1.20 | 0 |

Notes:
- **Subtitles** use `--type-lead` (body face), not the display face — display faces only carry headings.
- **Labels** are sentence case, 13px/500; the 12px overline is optional, never on every section (restraint), and never uppercased in Khmer.
- Prose measure: ≤ 72ch Latin, ~60ch Khmer; docs container ≈ 680px at 16px.
- Existing Blue Aurora scale (`--ba-text-hero` 42→72, `--ba-text-heading` 30→44, etc.) is close but not identical; the table above is the proposed canonical set, aligned to rem.
- **Semantic heading level ≠ visual token.** The HTML outline (`h1 → h2 → h3 → h4`) follows document structure and accessibility, and never skips levels for looks. The visual token is picked by *surface*: marketing `h1` uses `--type-display`, docs/legal/auth `h1` uses `--type-title`, dashboard `h1` uses `--type-workspace-title`, admin `h1` uses `--type-admin-title`. An admin `h1` at 24–28px is correct even though a marketing `h1` is 40–68px; a component never changes its heading element to get a smaller size.

| Surface | `h1` | `h2` | `h3` | `h4` / sub-label |
|---|---|---|---|---|
| Marketing | `display` 40→68 | `section` 30→44 | `subheading` 22→28 | `card-title` 18→20 |
| Docs / legal / auth | `title` 32→40 | `subheading` 22→28 | `card-title` 18→20 | `body` 16/600 |
| Dashboard | `workspace-title` 28→32 | `subheading` 22→28 | `card-title` 18→20 | `body` 16/600 |
| Admin | `admin-title` 24→28 | `card-title` 18→20 | `body-sm` 14/600 | `label` 13/500 |
| Miniapp | `workspace-title` 28→32 | `card-title` 18→20 | `body` 16/600 | `label` 13/500 |

---

## 4. Spacing, layout, breakpoints, radii

**Spacing (4px base):** `2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 112, 128` px.

| Rhythm | Value (proposed) |
|---|---|
| Marketing section spacing | `clamp(64px, 9vw, 112px)` (matches current `--ba-section-y`) |
| Dashboard/admin page padding | 24px mobile · 32px desktop |
| Card padding | 20px compact · 24px default · 32px marketing |
| Heading → lead | 12px |
| Lead → content | 24px |
| Paragraph gap | 16px |
| Label → control / control → helper | 6px / 6px |
| Field → field | 20px |
| Button gap (inline row) | 8px compact · 12px default |
| Content max width | 1200px (`--ba-max`); docs prose ≤ 72ch; auth forms ≤ 440px; settings forms ≤ 640px |
| Gutters | `clamp(20px, 3vw, 32px)` |

**Breakpoints (proposed canonical):** `480` (large phone) · `640` (Tailwind `sm`) · `768` (`md`) · `900` (navigation collapse — already used) · `1024` (desktop) · `1200` (content cap) · `1440` (wide). The current 1100px hero split folds into 1024/1200 during migration. Reflow target: 320px (1.4.10) — a design target that has not been browser-tested in this phase. Custom CSS should use only these values; Tailwind's defaults stay until a config change in an implementation phase.

**Radii (proposed):** `4px` (checkbox, kbd, small insets) · **`10px` (buttons, inputs, selects — preserved)** · `12px` (cards) · `16px` (dialogs, menus, media) · `999px` (pills, avatars, switches). Nested radius = outer radius − padding. `10px` already ships as the button/input radius in the source: `.rs .hbtn` ([app/(main)/_site/site.css](<../../app/(main)/_site/site.css>), 44px min-height, 14px/500) and the shared `Button` / `actionClass` (`rounded-[10px]`) in [components/app/ui.tsx](../../components/app/ui.tsx); [app/(main)/docs/docs.module.css](<../../app/(main)/docs/docs.module.css>) uses 10px throughout. Other values seen in scoped CSS (5/6/7/9/11/14px) normalize to this scale. Current `--ba-radius: 6px` → 10px and `--ba-radius-lg: 8px` → 12px. Cards use 12–16px only; do not apply 16px+ to everything (see 06).

**Elevation:** dark relies on surface steps (`#050B1C → #08112A → #0B1433`) and hairlines; light may use one soft shadow for overlays only. No zero-offset glows, no coloured shadows. The translucent glass nav is the single translucent layer, with a solid fallback for unsupported blur and reduced transparency.

---

## 5. Buttons

### 5.1 Sizes (proposed)

| Size | Min-height | Padding (text buttons) | Label | Icon | Radius | When to use |
|---|---|---|---|---|---|---|
| Compact | 36px | 0 12px | 13px / 500 (Khmer ≥14px) | 16px | 10px | Dense chrome: table row actions, toolbar, chips, sidebar. Not for primary CTAs. Keep ≥8px gap to neighbours. |
| Default | 44px | 0 16px | 14px / 500 | 18px | 10px | Standard everywhere — the normal CTA label weight/size. Icon-only is 44×44. Meets AAA 2.5.5 target. |
| Prominent | 48px | 0 20px | 16px / 500 | 20px | 10px | Main page CTA, checkout, sign-in, forms (matches `--ba-control-h: 48px`). |
| Optional | 56px | 0 24px | 17px / 500 | 22px | 12px | At most one per view: hero CTA or full-width mobile checkout CTA. |

Min-width: 64px compact / 88px default / 120px prominent. Icon-only buttons are square at their min-height. All text buttons are at least the 24×24 CSS px minimum of 2.5.8; the 44px default exceeds it.

**Heights are minimums, not fixed heights.** Controls grow with their content so 200% text zoom (1.4.4) wraps or expands the label instead of clipping it; vertical padding stays, `line-height` is ≥1.2.

**Labels follow the current site:** 14px/500 is the standard CTA label at 44px; compact drops to 13px (Khmer never below 14px); prominent rises to 16px; the optional 56px CTA uses 17px. **Radius stays 10px** to preserve the common current button/input shape.

### 5.2 Variants

| Variant | Dark tokens | Light tokens | Notes |
|---|---|---|---|
| Primary | fill `--action` `#005BD4`, label `#FFFFFF`; **`--action-edge` `#3B8BFF` on dark `--surface`/`--raised` in every state** | fill `--action` `#005BD4`, label `#FFFFFF` | One primary action per region. Edge is not needed on light surfaces or on dark `--bg`. |
| Secondary | fill `--raised` `#0B1433`, text `--ink`, border 1px `--line-strong` `#4E6B9C` | fill `#FFFFFF`, text `--ink` `#071A3A`, border `#6A8BBC` | Pairs beside primary; never a second filled blue. |
| Ghost | transparent, text `--link` `#3B8BFF`; hover `rgba(255,255,255,.08)` | transparent, text `--link` `#005BD4`; hover `rgba(7,26,58,.05)` | Low-stakes tertiary actions and nav. |
| Danger | fill `--danger-fill` `#C62850`, label `#FFFFFF`, hover/active `--danger-fill-hover` `#B32547`; **`--danger-edge` `#F47B97` on dark `--surface`/`--raised`** | same fills, no edge | Only irreversible/destructive actions; confirm dialogs restate the action name. |
| Icon-only | any variant, square 44×44 (36 compact), radius 10px | — | Must carry `aria-label`; icon `aria-hidden`. |
| Link button | text `--link`, underline on hover and focus; always underlined inside prose | — | Not a button element unless it performs an action. |

### 5.3 States

| State | Visual rule | Accessibility rule |
|---|---|---|
| Default | Variant tokens | — |
| Hover | Fill step (§2.4) or wash; 150ms | Never the only affordance (keyboard focus exists). |
| Active / pressed | Fill step + 1px inset shadow; 150ms | — |
| Focus-visible | 2px solid `--focus`, 2px offset (offset exposes page colour, never the fill) | 2.4.7; 2.4.11 — `scroll-padding-top` ≥ 72px header + 8px. Do not remove outlines; `forced-colors` fallback to `outline: 2px solid`. |
| Disabled | Neutral fill (`#EAF2FF` light / `#0B1433` dark) + muted text; not opacity-only | Native `disabled` (or `aria-disabled` with click blocked); never used for read-only. |
| Loading | Leading spinner replaces the leading icon; label stays or becomes "Saving…"; min-width preserved | `aria-busy="true"`, `aria-disabled`, no layout shift, no double-submit. |
| Selected / toggle | 2px accent border + tint; button label stays 500 | `aria-pressed` / `aria-selected`; not colour alone. |
| Current nav | `--ink` text + 2px accent indicator | `aria-current="page"`. |

---

## 6. Forms

- **Anatomy:** visible label above the control (13px/500, sentence case) → control (44px default, 48px on promoted forms) → helper text (13px `--muted`) → error text (13px `--danger` + icon, replacing or following helper).
- **Controls:** min-height 44px (grows with text zoom), padding 0 12px, font 16px (prevents iOS zoom), radius 10px, background `--raised`, border 1px `--line-strong`; focus ring per §5.3; placeholder uses `--muted` (4.5:1 measured) and never replaces a label.
- **Errors:** validate on blur and submit (not per keystroke); `aria-invalid="true"`, `aria-describedby` pointing at the message; border turns `--danger` **and** an icon + sentence says what to fix (3.3.1/3.3.3); on failed submit show an error summary at the top with links to fields.
- **Required:** mark the field with the word "Required" (or "Optional" on the minority) — no lone asterisk.
- **Disabled vs read-only:** disabled = neutral fill/muted text; read-only = normal text on `--surface` fill with a note; never disabled when the value merely can't be edited now.
- **Choice controls:** checkbox/radio 18px visual centred in a 44px hit area, label at 16px with ≥8px gap; switch 44×24 track. Grouped controls use `fieldset`/`legend`.
- **Selects:** native select with a chevron; no custom menu without keyboard support. **Textarea:** min-height 112px, vertical resize only. **Search:** 44px with leading icon and labelled clear button.
- **Layout:** single column; max 640px (settings) / 440px (auth); two-column only ≥768px for short paired fields; field gap 20px.

---

## 7. Motion

| Token | Value | Use |
|---|---|---|
| `--dur-micro` | 150ms | Hover, press, focus ring |
| `--dur-ui` | 200ms | Menus, toggles, tab switches |
| `--dur-overlay` | 300ms | Drawers, dialogs, accordions |
| `--dur-draw` | 500ms | Authored diagrams/session playback |
| `--dur-reveal` | 700ms | Single scroll reveal per section |
| `--ease` | `cubic-bezier(0.2, 0.7, 0.2, 1)` | Entrances and state changes |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Dismissals |

- Animate `transform` and `opacity` only; never layout properties.
- One authored moment per page (e.g. the hero session playback); content is visible without JavaScript and reveal is additive.
- Under `prefers-reduced-motion: reduce`: transitions ≤ 0.01ms, animations off, authored playback jumps to its final state.
- Any motion lasting more than 5s has pause/stop (2.2.2); no flashing above 3Hz (2.3.1); interactions can be disabled (2.3.3 AAA preference).

---

## 8. Icons and imagery

- **Canonical icon set (proposed):** `lucide-react` already in dependencies; stroke 1.75, sizes 16 / 18 / 20 / 24 matched to context. `@heroicons/react` is frozen — no new usage, migrate as files are touched.
- Decorative icons: `aria-hidden="true"`; icon-only controls need an accessible name; icon + label gap 8px.
- Status = icon + text. Provider/model marks come from `public/brand/*.svg`; never redraw or recolour them, never substitute emoji for UI icons.
- Essential graphics (charts, gauges) meet 3:1 (1.4.11) and have a text/table equivalent.

---

## 9. Feedback states

- **Loading:** skeleton matching final layout (shimmer off under reduced motion) or spinner + label; `aria-busy`; no layout shift.
- **Empty:** heading + one sentence + one action; never a dead end.
- **Error:** what failed, what to do next, retry; `role="alert"` for live errors; not colour alone.
- **Success:** inline confirmation that names the outcome ("Changes saved"), then clears; timed toasts pause on hover/focus and can be dismissed (2.2.1).
- **Tooltips:** appear on hover and focus, dismissible with Esc, persistent while hovered (1.4.13).
- **Skeletons and tabs:** tab switch keeps focus visible; no hidden focusable content (`display:none`/`inert` when collapsed).

---

## 10. Surfaces (density and role)

| Surface | Routes | Mode | Type roles | Controls | Container |
|---|---|---|---|---|---|
| Marketing | `/`, `/product`, `/download`, `/models`, `/plans` | Persuade | display / section / lead / body | Prominent 48px CTA; optional 56px single hero CTA; compact only in app chrome | 1200px, section rhythm |
| Docs | `/docs`, `/docs/[slug]`, `/changelog` | Read | title 32→40, subheading 22→28, body 16, code 14 | Compact 36px in sidebar, default 44px for actions | prose ≤ 72ch |
| Auth | `/sign-in`, `/sign-up`, `/cli-login`, `/*-login` | Task | title 32→40, body 16 | 48px submit, 44px inputs | 440px single column |
| Dashboard | `/dashboard/*` | Operate | workspace title 28→32, subheading 22→28, card title 18, body 14–16, table 14 | 44px controls, 36px row actions, 44px hit areas | 1200px, 24/32 padding |
| Admin | `/admin/*` | Operate, dense | admin title 24→28, card title 18, body 13–14, table 13 | 36px compact with 44px hit areas, 44px for primary actions | full width, 24px padding |
| Miniapp | `/miniapp` | Task (Telegram) | workspace title 28→32, card title 18, body 16 | 44px minimum, 48px primary CTA | 100%, 16px gutter, no site chrome |

---

## 11. Governance

- **Status:** v1.0 DRAFT. Values marked Proposed in this document become normative only when approved; the three confirmed directions (§ Confirmed) stand regardless.
- **Precedence:** approved PROPOSAL/design system → audit snapshots (point-in-time evidence) → historical documents (reference only, not edited for style). Existing `DESIGN.md`, `DESIGN.voltagent.bak.md` and outdated lines in `PRODUCT.md` are historical and are not the standard; reconciling them is a later, explicitly-approved task.
- **Change process:** any token change lands with (a) the edited token, (b) its measured contrast row, (c) a re-run of the contrast script (proposed at `scripts/check-contrast.*` in an implementation phase), (d) visual check in dark and light at 320 / 768 / 1280px, and (e) a keyboard pass. Additive changes bump minor; renames/removals bump major with one-minor deprecation notes.
- **Token naming:** semantic roles (`--bg`, `--surface`, `--raised`, `--line`, `--line-strong`, `--ink`, `--body`, `--muted`, `--action`, `--action-hover`, `--action-active`, `--action-edge`, `--link`, `--focus`, `--success`, `--warning`, `--danger` for status text, `--danger-fill`, `--danger-fill-hover`, `--danger-edge`). No raw hex in component CSS. During migration, existing scoped names (`.rs.rs-blue`, `.rc`, `.admin-root`, `--mp-*`) alias the canonical tokens; new colours are not added to individual scopes.
- **Spelling:** new and edited copy uses **RayuCode**; metadata/strings are corrected as files are touched (no mass rename in this phase).
- **Do not:** add fonts, icon libraries, a second accent, glows, gradient text, all-caps labels, or colour-only states; do not redeclare `@font-face`; do not remove focus outlines.

### 11.1 AI reuse contract

For any agent or contributor touching UI in rayu-web:

1. Read [08-RECOMMENDATIONS.md](../audits/08-RECOMMENDATIONS.md) and this document first; treat the audit files as evidence, not instructions.
2. Use tokens and the tables above. If a role is missing, **propose** a token with measured light/dark pairs — never invent a hex in a component.
3. Respect Khmer rules: heading face for headings, body face for UI, taller leading, no tracking/casing transforms, ≥14px.
4. Keep button sizes, focus ring, radii and breakpoints to this scale; do not introduce one-off sizes.
5. Run `npm run typecheck`, `npm run lint`, `npm run test`, and the contrast check before claiming a UI change is done.
6. Never claim this proposal is approved on the user's behalf; record any adopted values in the change's decision log.

---

## 12. Decisions requested

1. Approve the action-blue stack: `#005BD4` base, hover `#0A66E3`/`#004FB8`, active `#0058CC`/`#00439C`, white labels; `--action-edge` on dark `--surface`/`--raised`; separate `--danger` (status) and `--danger-fill`/`--danger-fill-hover` (action) roles with `--danger-edge` on dark surfaces.
2. Approve new `--line-strong` control borders (`#4E6B9C` dark / `#6A8BBC` light) and the light status-text corrections (`#806200` warning, `#C62850` danger).
3. Approve the type scale (incl. docs title 32→40, workspace title 28→32, admin title 24→28), Khmer leading rules, button sizes (36/44/48/56, min-heights, label 13/14/16/17px at weight 500, compact Khmer ≥14px), radii (4/10/12/16/999 with 10px preserved for buttons and inputs), spacing and breakpoint canon.
4. Approve the mono stack without the unshipped JetBrains Mono, and `lucide-react` as the single icon family.
5. Approve the governance model (single token source, measured-pair gate, versioning, AI reuse contract).
6. Decide the migration window and surface order for the NEXT phase in [08-RECOMMENDATIONS.md](../audits/08-RECOMMENDATIONS.md).
