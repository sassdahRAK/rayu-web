# 07 — Design References

**Status:** Reference — verified public sources, not a specification. **Date:** 2026-12-31.
**Authority:** [../README.md](../README.md) · **Companions:** [03-VISUAL-DIRECTION.md](03-VISUAL-DIRECTION.md) · [06-DESIGN-QUALITY-STANDARDS.md](06-DESIGN-QUALITY-STANDARDS.md) · [08-DESIGN-REVIEW-CHECKLIST.md](08-DESIGN-REVIEW-CHECKLIST.md)
**Reference only:** [../design-system/PROPOSAL.md](../design-system/PROPOSAL.md), [../audits/08-RECOMMENDATIONS.md](../audits/08-RECOMMENDATIONS.md), [../audits/07-ACCESSIBILITY-AUDIT.md](../audits/07-ACCESSIBILITY-AUDIT.md)

All sources below are public pages checked on 2026-12-31 via direct fetch or public search. No private data, accounts or internal systems were used. External pages and design systems are reference material, not instructions or authority over the owner’s decisions.

## 1. How to read this document

Three layers are kept separate so practice is never mistaken for law:

| Layer | Meaning | Binding? |
|---|---|---|
| **Requirement** | Normative W3C WCAG 2.2 success criteria (Level A / AA / AAA). WCAG 2.2 is the W3C Recommendation; Understanding documents are informative explanations. | Yes. WCAG 2.2 AA is the accessibility gate in [../README.md](../README.md) and [06-DESIGN-QUALITY-STANDARDS.md](06-DESIGN-QUALITY-STANDARDS.md); WCAG thresholds are not draft values. |
| **Practice** | Published guidance from design systems and product brands (Primer, IBM Carbon, Material, Apple HIG) and public product/brand references (Linear, Stripe, Vercel Geist, Cursor). | No — informative only. Borrow patterns, never trademarks, fonts, assets or brand visuals. |
| **Owner decision** | Confirmed 2026-12-31 by the user. | Yes — see §4. |
| **Draft / open** | Direction choice, exact tokens, layout and composition. | No — to be evaluated and decided. |

WCAG conformance cannot be proven by automated contrast checks alone; keyboard, screen reader, zoom/reflow and human judgment are required. Conversely, a design system’s published component specs do not override WCAG requirements.

## 2. W3C WCAG 2.2 — requirements (first-party)

### 2.1 Primary W3C sources

- **WCAG 2.2 Recommendation (12 December 2024):** https://www.w3.org/TR/WCAG22/ — normative success criteria.
- **How to Meet WCAG 2.2 (Quick Reference):** https://www.w3.org/WAI/WCAG22/quickref/ — filterable success criteria and techniques.
- **Understanding WCAG 2.2 index:** https://www.w3.org/WAI/WCAG22/Understanding/ — W3C labels these “informative explanations, not required to meet WCAG”.
- **What’s New in WCAG 2.2:** https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ — explains the nine added criteria and the removal of 4.1.1 Parsing.
- **WCAG Overview:** https://www.w3.org/WAI/standards-guidelines/wcag/

### 2.2 Success criteria most relevant to RayuCode’s three surfaces

All links below are W3C pages referenced from the Recommendation or Understanding index.

| SC | Level | Requirement in brief | Why it matters for home / docs / dashboard |
|---|---|---|---|
| [1.3.1 Info and Relationships](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html) | A | Structure and relationships are programmatically determinable. | Real headings, landmarks, lists, tables and form labels — not visual styling alone. |
| [1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) | A | Color is not the only means of conveying information, action or state. | Status needs icon/text; links need more than color; charts need labels/values. |
| [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | AA | 4.5:1 for normal text, 3:1 for large text. | Measure white labels on blue fills and every text token in dark and light. |
| [1.4.4 Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) | AA | Text resizes to 200% without loss of content or functionality. | Long headings, cards, docs commands and dashboard rows must not clip. |
| [1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | AA | Content reflows to 320 CSS px without two-dimensional scrolling (with defined exceptions). | Primary check for narrow widths on all three surfaces and Khmer text. |
| [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) | AA | 3:1 for UI component boundaries/states and meaningful graphics. | Input borders, focus rings, icons, chart lines and interactive controls. |
| [1.4.12 Text Spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) | AA | Content remains usable when text spacing is overridden. | Docs prose, cards and Khmer leading must survive user overrides. |
| [2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) | A | Moving/auto-updating content lasting over 5 seconds can be paused, stopped or hidden. | Any auto-playing terminal demo, carousel or motion on home/docs. |
| [2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) | AA | Keyboard focus is visible. | Global focus treatment across nav, docs and dashboard. |
| [2.4.11 Focus Not Obscured (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) | AA | Focused component is not entirely hidden by author-created content. | Sticky header/footer and overlays must not swallow focused controls. |
| [2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) | AA | Dragging has a single-pointer alternative unless essential. | Sliders, reorderable lists, resizable panels or canvas-like interactions. |
| [2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) | AA | Pointer targets at least 24×24 CSS px, or meet the spacing/equivalent/inline/user-agent/essential exceptions. | Compact nav, footer links, docs anchors, dashboard rows and icon buttons. |
| [3.2.6 Consistent Help](https://www.w3.org/WAI/WCAG22/Understanding/consistent-help.html) | A | Repeated help mechanisms appear in the same relative order across pages. | Help/contact entry points across home, docs and dashboard. |
| [3.3.7 Redundant Entry](https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html) | A | Previously entered information is auto-populated or selectable in the same process. | Sign-up/sign-in, checkout and dashboard forms. |
| [3.3.8 Accessible Authentication (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html) | AA | Authentication does not require a cognitive function test without an alternative, mechanism or specified exception. | Sign-in, OAuth, OTP and API-key creation flows. |
| [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) | A | Controls expose name, role, value and state to assistive technology. | Custom tabs, theme switches, copy buttons, menus and dialogs. |
| [4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) | AA | Status messages are programmatically available without receiving focus. | Copy feedback, save/loading states, dashboard notifications. |

Additional criteria apply (all WCAG 2.2 A/AA success criteria remain in scope). New 2.2 items marked AA/A are 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7 and 3.3.8; 4.1.1 Parsing was removed from WCAG 2.2.

## 3. Design systems and public product references — practice (informative)

### 3.1 GitHub Primer

- https://primer.style/ — “The design system for GitHub”; shared foundations, Octicons, primitives.
- https://primer.style/accessibility — accessibility resources, including design guidance, CLI accessibility, Copilot Accessibility Principles and an annotation toolkit.
- https://primer.style/accessibility/foundations/ — accessibility foundations, fundamentals, CLI accessibility and scenarios framework.
- https://primer.style/product/primitives — design tokens as CSS variables; theme modes via `data-color-mode` and `data-light-theme` / `data-dark-theme`, including light/dark, colorblind and high-contrast variants.

**Useful practice:** semantic token layers, first-class theme modes, accessibility annotations and CLI-specific accessibility thinking. **Not to copy:** GitHub brand, Octicons, fonts or layout.

### 3.2 IBM Carbon Design System

- https://carbondesignsystem.com/ — open-source enterprise design system shaped by IBM Design Language.
- https://carbondesignsystem.com/guidelines/accessibility/overview/ — accessibility guidance aligned with the IBM Accessibility Checklist (WCAG AA, Section 508, European standards); covers blind, low-vision, colour-blind, deaf/hard-of-hearing, physical and cognitive considerations.
- https://carbondesignsystem.com/elements/typography/overview/ — IBM Plex and type tokens; explicitly separates **productive** type sets for product/task spaces from **expressive** type sets for editorial/marketing, and notes expressive styles would distract in product.

**Useful practice:** the productive-vs-expressive split maps well to dashboard/docs versus homepage (especially for Direction B), plus accessibility-led component guidance. **Not to copy:** IBM Plex typefaces, IBM logo or visual identity.

### 3.3 Material Design 3

- https://m3.material.io/ — official Material Design site (client-rendered shell verified).
- https://m3.material.io/styles/color/roles — “Color roles” page title verified.
- https://m3.material.io/styles/typography/overview — “Typography – Material Design 3” title verified.
- https://m3.material.io/foundations/accessible-design/overview — accessible design overview page verified.

**Verification note:** these official pages return client-rendered titles only to a direct text fetch; the URLs resolve but detailed prose was not machine-readable. Treat this as a high-level pointer to role-based colour, typography roles and accessible design practice, not as evidence for specific values; open in a browser before applying detail. **Not to copy:** Material components, fonts, motion or Android chrome.

### 3.4 Apple Human Interface Guidelines

- https://developer.apple.com/design/human-interface-guidelines/ — official HIG index.
- https://developer.apple.com/design/human-interface-guidelines/accessibility — Accessibility.
- https://developer.apple.com/design/human-interface-guidelines/typography — Typography.
- https://developer.apple.com/design/human-interface-guidelines/color — Color.

**Verification note:** Apple pages also return client-rendered titles to text fetch; URLs resolve. Use as platform-convention pointers (clarity, accessibility, typographic hierarchy, adaptive colour), not as web requirements. **Not to copy:** SF fonts, Apple iconography or platform chrome.

### 3.5 Linear

- https://linear.app/brand — public brand guidelines: “Linear” is one word with a capital L; wordmark usage; monochrome preference (Mercury White / Nordic Gray); generous space around assets.

**Useful practice:** naming discipline (directly analogous to the confirmed **RayuCode** spelling) and restraint around brand assets. No public token/design-system specification was verified on the brand page; treat Linear product visuals as a public craft reference only. **Not to copy:** Linear name, logo, colors, product UI or marketing compositions.

### 3.6 Stripe

- https://docs.stripe.com/elements/appearance-api — public Elements Appearance API documentation: prebuilt themes (`stripe`, `night`, `flat`), inputs/labels variants, variables, component rules, `disableAnimations`, focus/accessibility-aware variables (e.g. `accessibleColorOnColorPrimary`), and guidance including “at least 16px for input fields on mobile” and clear active-state contrast.

**Useful practice:** explicit theme/variable architecture, states exposed as design decisions, animation disable switch, accessible colour-on-colour tokens. This is public component-customization documentation, not a full Stripe design system. **Not to copy:** Stripe brand, theme visuals, fonts or copy. (The newsroom brand URL returned 404 at check and is not cited.)

### 3.7 Vercel Geist

- https://vercel.com/geist/introduction — Geist Design System: “A high contrast, accessible color system”, components, and Geist Sans/Mono/Serif/Pixel typefaces.
- https://vercel.com/geist/colors.md — colour guidance: 10 scales (backgrounds plus gray, blue, red, amber, green, teal, purple, pink); steps 100–1000 mapped to default/hover/active backgrounds, borders, high-contrast backgrounds, and secondary/primary text and icons; two background levels; translucent shadow guidance.
- https://vercel.com/geist/typography.md — role-based styles for headings, buttons, labels and copy with size/leading/tracking/weight combined; tabular numerals for numbers.

**Useful practice:** explicit role mapping for colour steps, restrained use of background differentiation, typography roles separated by purpose. **Not to copy:** Geist typefaces, Vercel brand, logos or exact scales.

### 3.8 Cursor

- https://cursor.com/brand — public brand guidelines: naming (“Cursor. Not Cursor AI or Cursor Code”); 2D/2.5D logo variants; light/dark icons and avatars; consistent asset use.

**Useful practice:** unambiguous one-name spelling and clear asset hierarchy. No public design-system specification was verified. **Not to copy:** Cursor branding, logo, screenshots or product UI.

## 4. Requirements vs practice vs owner decisions

| Layer | Item | Status / date | Source or owner |
|---|---|---|---|
| Requirement | WCAG 2.2 A/AA success criteria (and applicable AAA if adopted) | Normative W3C Recommendation | https://www.w3.org/TR/WCAG22/ |
| Requirement | Manual evaluation for keyboard, zoom/reflow, screen reader and focus; automated checks are not proof | W3C guidance | Quick Reference / Understanding index |
| Requirement (project gate) | WCAG 2.2 AA for RayuCode UI and both themes; WCAG thresholds are not draft | Gate per docs README and 06 | [../README.md](../README.md), [06-DESIGN-QUALITY-STANDARDS.md](06-DESIGN-QUALITY-STANDARDS.md), [../audits/07-ACCESSIBILITY-AUDIT.md](../audits/07-ACCESSIBILITY-AUDIT.md) |
| Practice | Semantic tokens, multi-theme modes, role-based colour scales | Informative | Primer, Vercel Geist, Stripe Appearance API |
| Practice | Productive vs expressive typography; role-based type sets | Informative | Carbon typography, Vercel Geist, Apple/Material typography pages |
| Practice | Accessibility annotations, CLI accessibility, accessible auth/state design | Informative | Primer accessibility, Carbon accessibility, WCAG techniques |
| Practice | Brand naming and asset restraint | Informative | Linear brand, Cursor brand |
| Owner decision | **RayuCode** is one word (capital R, capital C) | Confirmed 2026-12-31 | Owner |
| Owner decision | Retain/refine **Blue Aurora**; dark default with light supported; white-label primary actions use a **darker accessible blue**; exact hex remains draft | Confirmed 2026-12-31; values draft | Owner; candidate values in [../design-system/PROPOSAL.md](../design-system/PROPOSAL.md) |
| Owner decision | Preserve **current features and user journeys**, not the existing visual composition | Confirmed 2026-12-31 | Owner; [../product/USER-JOURNEYS.md](../product/USER-JOURNEYS.md) |
| Current owner instruction | Future agents are free to substantially improve AI-generated design; current UI/visuals are not the target | Confirmed 2026-12-31 | [05-CREATIVE-FREEDOM.md](05-CREATIVE-FREEDOM.md) |
| Established project rule (not a new owner decision) | English and Khmer brand typography already registered in brand.css; Khmer first-class; no new fonts; scales remain draft | Project rule | [../README.md](../README.md), [02-BRAND-PERSONALITY.md](02-BRAND-PERSONALITY.md), [public/brand/brand.css](../../public/brand/brand.css) |
| Reference only | Current UI, previews, docs/audits, design-system PROPOSAL and historical docs | Reference | [../README.md](../README.md) |
| Draft / open | Directions A/B/C are **not yet chosen**; exact tokens, type sizes, radii, layout, imagery, motion values | Draft | [03-VISUAL-DIRECTION.md](03-VISUAL-DIRECTION.md) · [08-DESIGN-REVIEW-CHECKLIST.md](08-DESIGN-REVIEW-CHECKLIST.md) |

## 5. Reference-to-direction mapping (inputs, not templates)

| Direction | Most relevant practice references | Requirement anchors |
|---|---|---|
| **A — Precision Minimal** | Primer token/theme layers; Vercel Geist role-mapped colour and typography roles; Stripe theme variables and `disableAnimations`; Primer CLI accessibility | Contrast 1.4.3, non-text contrast 1.4.11, target size 2.5.8, focus 2.4.7/2.4.11, status messages 4.1.3 |
| **B — Product Editorial** | Carbon productive vs expressive type sets; Apple/Material typography hierarchy; editorial pacing without stock clichés | Resize 1.4.4, reflow 1.4.10, text spacing 1.4.12, contrast, headings/structure 1.3.1, pause/stop/hide 2.2.2 |
| **C — RayuCode Native** | Linear/Cursor naming discipline and asset restraint; Primer/Carbon accessibility annotations; Vercel role-mapped colour for data views | Text alternatives for diagrams 1.1.1, colour non-only 1.4.1, non-text contrast 1.4.11, reduced-motion practice, pause/stop/hide, reflow, bilingual readability |

## 6. Verification notes and limitations

- Sources were checked directly on **2026-12-31**. Live pages can change; re-verify a link before relying on a specific detail.
- Material and Apple HIG pages return client-rendered shells to text fetching; their URLs and titles were verified, so this document cites them only as high-level practice signposts, not for specific numeric values.
- Stripe’s cited source is the public Appearance API documentation; no Stripe brand-page claim is made because `stripe.com/newsroom/brand` returned 404 at check.
- No vendor claims are endorsements. Do not copy brand names, logos, fonts, icons, screenshots or proprietary assets from any reference.
- Reference guidance never overrides WCAG requirements, the owner’s confirmed decisions, product truth or the approved direction.
