# RayuCode — Interactive redesign (section by section) — evidence and review

**Status:** Implemented 2026-12-31 on branch `feature/direction-d-interactive` (uncommitted working tree). Draft for owner review; this record is not a WCAG certification and approves no token value.

**Scope:** the public site, improved section by section across 18 lanes with non-overlapping file ownership — the home route (`app/(main)/_home`) plus Models, Plans, Download, About, the four Product routes, FAQ/credits/social, Auth, 404/legal and Docs chrome. Dashboard and admin (operate surfaces) were intentionally not touched. Evidence: [evidence/interactive-redesign/](evidence/interactive-redesign/).

**Authority:** [04-ANTI-AI-SLOP.md](../creative-direction/04-ANTI-AI-SLOP.md), [06-DESIGN-QUALITY-STANDARDS.md](../creative-direction/06-DESIGN-QUALITY-STANDARDS.md), [08-DESIGN-REVIEW-CHECKLIST.md](../creative-direction/08-DESIGN-REVIEW-CHECKLIST.md), [public/brand/brand.css](../../public/brand/brand.css) (brand faces), [app/blue-aurora.css](../../app/blue-aurora.css) (Blue Aurora tokens), [DESIGN.md](../../DESIGN.md).

**Owner instruction (this session):** improve the site section by section, keep it free of AI-slop patterns, make selected animations loop, inspired by <https://pro.reactbits.dev/> components; fonts, spacing and icons to international standards while respecting the repo rules.

## Summary (read first)

- **Thesis — "A calm night sky that is alive."** Ambient loops play the sky (aurora drift, star twinkle, wire sweeps); interactive motion belongs to the product (tilt, spotlight, decks, packets); content entrances are one-shot; everything stops under `prefers-reduced-motion`.
- **Build is green:** `npx tsc --noEmit` exit 0; `npm run lint` 0 errors (1 pre-existing warning); `npm run build` exit 0, 65/65 static pages; `npm test` 74 suites, 698 tests passed (1 skipped, pre-existing).
- **Audit is clean:** anti-slop grep of changed CSS/TSX finds no `background-clip:text`, no purple/cyan literals, no Khmer tracking/uppercase; every stylesheet with new `@keyframes` has a `prefers-reduced-motion` block.
- **Visual matrix:** 32 captures — 10 routes × {1280 dark, 1280 light, 390 dark} + home 390 light + home reduced-motion (dark/light) — 0px horizontal overflow, exactly one `h1`, 0 console errors on every capture.
- **Follow-ups are listed, not hidden:** 44×44 preferred targets unmeasured on every page; Khmer not screenshotted at 320 px on every route; `/faq` cards start open by design; four home lanes verified by lint/typecheck/build and the visual pass rather than per-interaction probes (see Limitations).

## Scope — 18 lanes, non-overlapping file ownership

Home route (`app/(main)/_home`):

- **Hero** (`BlueHero.tsx`/`.module.css`, new `AuroraField.tsx`/`.module.css`): reusable token-driven canvas aurora (4 drifting bands 17–33 s, ~80 twinkling stars 7–16 s; DPR ≤ 2; pauses off-screen/hidden; static gradient under reduced motion); planner→workers route sweep loops at 6.5 s; pointer parallax ±6 px; one-shot headline reveal; spotlight CTA; honest scroll cue. Fixed a mobile bug: at 390 px the `h1`/lead overflowed and the artwork stacked above the copy — now single column, art after copy, 0 px overflow at 320/390/1280.
- **Model cards** (`ModelTiltCards.*`): pointer tilt ±8°, spotlight border via `--mx`/`--my`, 7 s float loop per card (phase-offset), tabular mono rates.
- **Request transform** (`RequestTransform.*`): 5-node flow diagram; 4 packets traverse the path on a 7 s cycle (3 s travel, 1.5 s rest, all nodes lit); hover/focus pauses, click selects (`aria-pressed`); static final state under reduced motion.
- **Surface deck** (`SurfaceDeck.*`): interactive deck with prev/next 44 px, arrow keys, swipe, auto-advance with progress line paused on hover/focus, polite live region.
- **Sections** (`HomeSections.tsx`, `sections.module.css`): Toolkit bento with terminal widget (types once, 1 s cursor blink), Plans with 8 s conic border shimmer on the featured plan + spotlight hover, Events timeline with 2.4 s "now" pulse, Closing ring with 12 s orbit.
- **FAQ** (`HomeFaq.tsx`, new `HomeFaq.module.css`) + **reveal system** (`HomeReveal.tsx`, new `reveal.css`): native `<details>` with grid `0fr→1fr` open animation; named reveal variants head/lead/card/line/fade with 60 ms stagger.
- **Chrome** (`SiteChrome.tsx`, `site-header.css`, `BlueHomeChrome.module.css`, `HeaderThemeButton.*`, `_site/site.css`): header condenses on scroll with the single allowed glass layer, sliding nav underline, sun↔moon cross-fade, footer flowing hairline 14 s.

Other public routes:

- **Models, Plans** (new `PlansIntervalToggle.tsx` with sliding indicator), **Download** (typed install command + 1 s cursor blink; `WalkthroughStage` auto-advance 6 s), **About** (`AudienceDeck` interactive deck 6 s auto-advance; `MemoryGallery` spotlight), **Product ×4 routes** (new `ProductTilt.tsx`, `ProductReveal.tsx`; `product-global.css`), **FAQ/credits/social** (new `SocialMotion.tsx`), **Auth** (`AuthShell` on `AuroraField`), **404 + legal** (new `NotFoundPanel.module.css`; `LegalToc` sliding indicator), **Docs chrome** (sidebar sliding rule, collapsible groups grid `0fr→1fr`, TOC bead, pager cards).
- **Build fixer:** light-theme `--ba-*` tokens are now also defined on `html[data-theme="light"]` (not only `.rs.rs-blue`) so `AuroraField` paints the light palette on non-home routes; attribute-only selectors in `social.module.css` scoped under `.motion`; product smooth-scroll moved to `product-global.css`.
- **Polish:** `components/pop` announcement modal restyled from legacy violet to Blue Aurora tokens (root cause: `:root --primary` in `globals.css` is the legacy Relay violet and the modal mounts outside `.rs`).

## Looping motion — retained flagged pattern, with justification

[04-ANTI-AI-SLOP.md](../creative-direction/04-ANTI-AI-SLOP.md) flags "motion that loops". The owner explicitly asked for loops. They are retained **only** as ambient/demonstrative layers with these properties: aria-hidden or demonstrative, slow (1 s cursor blink is the fastest; ambient ≥ 2.4 s, sky 7–33 s), transform/opacity only, paused when off-screen (`IntersectionObserver`) or `document.hidden`, disabled under `prefers-reduced-motion` with a clean static state.

Justification, one sentence each:

| Loop | Why it is kept |
| --- | --- |
| Sky canvas | Gives the page the "alive" quality the owner asked for and marks the hero as the page's focal stage. |
| Route sweep / packets | Demonstrate the product's actual flow (planner→workers, request→reviewed change). |
| Floats / shimmer / pulse / orbit | Orient attention to the featured plan, the current event and the closing action. |
| Deck / walkthrough auto-advance | Navigation cues that pause on hover/focus and stop off-screen. |

## Rules respected

- **Brand faces only:** headings `var(--rayu-heading)` (Rayu Custom Color / Rayu Khmer, weight 400, no faux bold), body `var(--rayu-body)` (Kantumruy Pro), mono for numbers. No fonts added. No npm dependencies added (`framer-motion`, `lucide-react` were already present).
- **Tokens only** (`--ba-*` / `.rs`); no gradient text; no purple/cyan literals in changed files; Khmer never gets letter-spacing or uppercase; sub-12 px labels raised to 12 px.
- **Content:** every model rate, plan price, command, FAQ answer and event remains the real data; no invented metrics, testimonials or logos.

## Verification (coordinator, production build)

- `npx tsc --noEmit`: exit 0.
- `npm run lint`: 0 errors (1 pre-existing warning, `app/layout.tsx` `no-css-tags`).
- `npm run build`: exit 0, 65/65 static pages.
- `npm test`: 74 suites, 698 tests passed (1 skipped, pre-existing).
- **Anti-slop grep audit** of changed CSS/TSX: no `background-clip:text`, no purple/cyan literals, no Khmer tracking/uppercase; every stylesheet with new `@keyframes` has a `prefers-reduced-motion` block.
- **Visual matrix** via one headless Chrome against `next start`: 10 routes × {1280 dark, 1280 light, 390 dark} + home 390 light + home reduced-motion (dark/light) = 32 captures: 0 px horizontal overflow, exactly one `h1`, 0 console errors on every capture. Evidence: [evidence/interactive-redesign/_final/](evidence/interactive-redesign/_final/) (before: [evidence/interactive-redesign/_baseline/](evidence/interactive-redesign/_baseline/)).

## Limitations / follow-ups for the owner

1. 44×44 preferred targets were not measured on every page (24×24 minimum was the lane rule).
2. Khmer was checked by rule (no tracking/uppercase, ≥ 14 px) but not screenshotted at 320 px on every route.
3. `/faq` answer cards start open so the sticky index has real scroll range; collapse by default if preferred (remove `open` in `FaqAnswers.tsx`).
4. Dashboard and admin (operate surfaces) were intentionally not touched.
5. Interactive (hover/tilt/deck) behaviour on the four final home lanes (sections, deck, FAQ, chrome) was verified by lint/typecheck/build and the production visual pass rather than per-interaction browser probes, because the shared dev host ran out of memory during the lane verification window.
