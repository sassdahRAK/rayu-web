# RayuCode Direction D — Interactive (local draft) evidence and review

**Status:** Final evidence snapshot, 2026-12-31 (matrix and screenshots 12:27:46–12:29:06 UTC; interaction probe 12:29:21–12:29:51 UTC). **Draft — not approved.** Direction D remains a local draft; this review approves no direction, token, layout or rubric value and certifies no WCAG conformance.

**Scope:** the local preview route `/interactive` inside `docs/design-system/preview`, source [`docs/design-system/preview/app/interactive/`](../design-system/preview/app/interactive/page.jsx). Final source snapshot: 14 files (10 JSX/CSS files, 10,405 lines; 4 WebP screenshots), combined SHA-256 `575bb45894457e5a24829d719d03eaa28d045a0b8f6520256bd17c0d382e7890`, identical before and after the final run.

**Authority:** [docs/README.md](../README.md), [03-VISUAL-DIRECTION.md](../creative-direction/03-VISUAL-DIRECTION.md), [04-ANTI-AI-SLOP.md](../creative-direction/04-ANTI-AI-SLOP.md), [06-DESIGN-QUALITY-STANDARDS.md](../creative-direction/06-DESIGN-QUALITY-STANDARDS.md) (Draft rubric v2), [08-DESIGN-REVIEW-CHECKLIST.md](../creative-direction/08-DESIGN-REVIEW-CHECKLIST.md), and the confirmed owner decisions recorded in [PROCESS-REPORT.md](PROCESS-REPORT.md).

## Summary (read first)

- Direction D is a **four-view interactive prototype** on its own `/interactive` route — Gallery, Models, Credits, Plans — with a shared shell. It is **not** a Home, Docs or Dashboard page concept, so its surface differs from the A/B/C review surface; no page-score comparison is made (§7).
- **Final matrix:** 64/64 cases (4 views × EN/KM × dark/light × 320/390/768/1280), captured in one sequential Chrome 159.0.8154.113 instance with a fresh browser context per case. Flagged rows: 0, so the retry phase was not needed.
- **Measured clean:** HTTP 200 in 64/64; **0 console errors, 0 page errors, 0 failed network requests**; **0 broken images**; **1 H1 total and in main (64/64)**; **0 document or root horizontal overflow (64/64)**; **0 non-clipped overflow offenders**; **0 targets below 24×24 (64/64)**; **0 unnamed interactive controls**; **64/64 focus-visible pass**; **reduced motion: 0 animations, 0 transitions, 0 overflow**.
- **Credits chart fix holds:** 0 targets below 24 anywhere. On 320/390 the 19 bars keep a 24 px minimum inside a contained `.dc-chart-scroll` (+254 px at 320, +200 px at 390); document and root overflow remain 0.
- **Remaining observations:** below the **preferred** 44×44 (not the 24×24 requirement): 726 occurrences over 64 rows (6–27 per case). Visible text below 12 px: 568 occurrences (1–21 per case). Khmer text below the 14 px floor preference: 1,892 occurrences across all 32 KM rows. Details and distinction in §5.
- **Provenance:** content is traceable and labelled illustrative — current-site screenshots (Gallery), repo fixtures and model sources (Models), a synthetic Pro cycle (Credits), repo fixtures plus bundled docs chapters 18–20 (Plans).
- **Provisional component-level v2 categories** (reviewer judgment, not page scores, not comparable to A/B/C): Gallery 81, Models 76, Credits 74, Plans 78 / 100. None reaches 85; Gates 1 and 2 remain UNKNOWN; no approval.

## 1. What Direction D is

| Part | Surface and interactions | Source |
| --- | --- | --- |
| Shell | `/interactive?view=…&lang=…&theme=…`; brand header with the draft badge, back link to A–C, view tabs with Arrow/Home/End key handling, EN/KM and dark/light segmented controls, skip link, live status, footer draft notice; URL state kept canonical with popstate restore; `documentElement.lang` follows the language | [page.jsx](../design-system/preview/app/interactive/page.jsx), [interactive.css](../design-system/preview/app/interactive/interactive.css) |
| Gallery | Layered deck of four screenshots of the current site (home, models, docs, plans); previous/next, chapter list, drag/swipe, arrow keys, 5.6 s Play tour that pauses when the stage receives focus and is disabled under reduced motion; links into the other three views | [Gallery.jsx](../design-system/preview/app/interactive/Gallery.jsx), [gallery.css](../design-system/preview/app/interactive/gallery.css) |
| Models | Read-only catalog snapshot of 10 enabled hosted models; search, All / My models / Restricted filter, cards, portalled detail dialog with focus capture and Escape focus return, request-example switch, provenance disclosure; pointer tilt only when fine pointer and motion are allowed | [Models.jsx](../design-system/preview/app/interactive/Models.jsx), [models.css](../design-system/preview/app/interactive/models.css) |
| Credits | Illustrative Pro account: plan and pay-as-you-go balances and meters, 19-day spending chart with selected-day reading, previous/next day, period segments, ledger table with pool filters and show-older, pacing windows, read-only top-up preview | [Credits.jsx](../design-system/preview/app/interactive/Credits.jsx), [credits.css](../design-system/preview/app/interactive/credits.css) |
| Plans | Personal ladder Free → Basic → Pro → Plus → Max; plan pills, billing-term options (monthly, quarterly, semiannual, yearly), six comparison rows with arrow-key navigation, outcome card, decorative aria-hidden fox trail linking the active row to its outcome | [Plans.jsx](../design-system/preview/app/interactive/Plans.jsx), [plans.css](../design-system/preview/app/interactive/plans.css) |

Direction D implements no Home, Docs, Dashboard, auth, download or checkout route.

## 2. Content provenance

| View | Content and derivation | Labelling and truth safeguards |
| --- | --- | --- |
| Shell | English and Khmer copy written for this draft in `page.jsx`; no external copy or assets | Footer reads “Local preview. Sample figures and names only — no live account, API call or payment.” plus Khmer equivalent; badge titled “Direction D — local draft”; brand icon is the repository `public/brand/Fox.svg` with empty alt beside the RayuCode wordmark |
| Gallery | Four screenshots captured locally from the current site routes `/`, `/models`, `/docs`, `/plans` at 1200×750, English, dark, reduced motion, then converted with sharp to WebP quality 84 into `media/gallery-agent.webp`, `gallery-models.webp`, `gallery-docs.webp`, `gallery-plans.webp`; slide copy and alt text authored for this preview in EN/KM | Caption states screenshots come from the current RayuCode site, captured locally, and figures and names inside them are illustrative, not a live account; `host` and `path` overlay show `rayucode.com` and the route |
| Models | Local read-only catalog snapshot of 10 enabled models, pricingVersion 1, updatedAt 2026-11-20, cache write = input × 1.25; mirrored from [lib/publicModels.ts](../../lib/publicModels.ts), [lib/devMockFixtures.ts](../../lib/devMockFixtures.ts), the `app/(main)/models` copy and Khmer labels, [lib/modelAccess.ts](../../lib/modelAccess.ts), [lib/modelApiSnippets.ts](../../lib/modelApiSnippets.ts) and [lib/brandLogo.ts](../../lib/brandLogo.ts); gateway base `https://gateway.rayucode.com`; worked example 8,000 input and 2,000 output tokens | Visible snapshot note (“Rates are not live”), “Illustrative” access demo tag and demo note, in-view “Source snapshot and provenance” disclosure, request examples labelled read-only; source header says nothing fetches, copies or writes |
| Credits | Synthetic sample Pro cycle: allocated 50,000 credits, day 19 of 30, cycle 2026-11-18 to 2026-12-17; 19 daily values (Nov 18 – Dec 6); PAYG 25,000 purchased − 18,750 consumed = 6,250; ledger derived from those events; pacing weekly cap 12,500 (25%) and session cap 625 (5% of weekly); top-up rate 5,000 credits per $1 with presets $5/$10/$25/$50; product rules mirror bundled docs chapters 18–20 (`app/(main)/docs/localDocs.ts`) | Kicker “Illustrative preview · Sample Pro account”; top-up notice “Illustrative only — nothing is charged, saved, or sent.”; rate note says live quote is not requested; footer says figures, dates and amounts are synthetic and not connected to an account, payment rail or billing system; pacing is labelled read-only |
| Plans | Illustrative snapshot from [lib/devMockFixtures.ts](../../lib/devMockFixtures.ts) (`DEV_MOCK_PLANS`, `DEV_MOCK_PLAN_MODELS`, `DEV_MOCK_MODELS`), `app/(main)/plans/PlansView.tsx` descriptions and rows, and bundled docs chapters 18–20; personal ladder Free $0, Basic $3, Pro $10, Plus $20, Max $50 with 0 / 15,000 / 50,000 / 115,000 / 300,000 credits and 0 / 3,750 / 12,500 / 28,750 / 75,000 weekly caps; monthly, quarterly, semiannual and yearly terms apply 0 / 5 / 10 / 20% discounts mirroring `billingOptionsFor()` | Visible “Illustrative preview data — not live pricing” label and provenance footnote: snapshot, not live pricing; nothing signs in, checks out or charges; worked-example arithmetic labelled as a documented example, not a usage forecast |

No claimed metrics, testimonials, logos, benchmarks or live prices appear in the final source snapshot.

## 3. Inspirations: what was adopted and what was rejected

| Inspiration | Adopted in Direction D | Rejected or not carried |
| --- | --- | --- |
| Confirmed owner decisions ([PROCESS-REPORT.md](PROCESS-REPORT.md), [03-VISUAL-DIRECTION.md](../creative-direction/03-VISUAL-DIRECTION.md)) | RayuCode spelling; refined Blue Aurora with dark default and light peer; brand faces; Khmer first-class; current site as functional reference | No new palette family, second accent, fonts or dependencies; the darker accessible blue `#005bd4` stays a draft example, not an approved token; current composition is not treated as a target |
| Draft rubric v2 and review checklist ([06-DESIGN-QUALITY-STANDARDS.md](../creative-direction/06-DESIGN-QUALITY-STANDARDS.md), [08-DESIGN-REVIEW-CHECKLIST.md](../creative-direction/08-DESIGN-REVIEW-CHECKLIST.md)) | One H1 per view, landmarks, skip link, 3 px focus-visible outline, live region, reduced-motion overrides, chart alternatives, 24 px minimum targets, 44 px preferred controls where implemented | The 44 px preference is not fully met (measured below); contrast pairs were not measured in this pass; no assistive-technology, five-second or native Khmer review |
| A — Precision Minimal | Monospace tabular numerals for chart axes, ledger and prices; precise labels and arithmetic; contained chart scroll instead of shrinking bars | Command-first terminal/workbench hero, all-mono brand typography and a terminal as the page’s main object — D is an interactive product walkthrough, not a terminal surface |
| B — Product Editorial | Kicker → H1 → lead composition and paced section openings (for example “RayuCode, up close.” and “Start on Free. Trace what every plan unlocks.”) | Long-form magazine narrative, oversized pull-quotes and editorial dominance over controls; product controls and data come first |
| C — RayuCode Native | Plans’ fox runner and blue trail connecting plan rows to outcome cards (`DenFox`, `.di-plans-map`, decorative and aria-hidden); one blue accent; outlined nodes tied to real selected state | Diagram-first hero occupying the page, blue-purple radial glow, cyan-purple gradients and looping pulse; D keeps glow blue-family, the trail is decorative, and reduced motion stops transitions |
| Current site implementation | Gallery’s four genuine screenshots and route overlays; Models catalog facts, Khmer labels and worked-example maths; Credits balances, pacing and spending-order rules; Plans ladder, discounts and comparison rows | Cloning the current site composition wholesale; fetching live data, account access, payments, clipboard actions or network requests from the preview |
| Lessons recorded in [COMPARISON.md](COMPARISON.md) | Chart values exposed as text (selected-day reading, aria-labels, visually hidden caption, ledger table); provenance disclosures; no invented figures; gallery autoplay pauses on focus and is off under reduced motion; Models tilt gated by motion; credits chart rebuilt with contained scroll so bars reach 24 px | Charts without data alternatives, looping decorative motion, hover-only information, fake dashboard data without labels, unsupported marketing claims |
| Anti-AI-slop catalogue ([04-ANTI-AI-SLOP.md](../creative-direction/04-ANTI-AI-SLOP.md)) | Sentence-case kicker without uppercase tracking; Khmer kicker resets letter-spacing; one authored interaction per view (deck, dialog, chart, trail) and product-first content | Decorative-only ornament is not fully absent: the fixed aurora sky blobs, kicker gradient and Plans track glow are blue-family decoration that can be challenged as “decorative glow”; recorded as a critique and limitation, not silently excepted |

## 4. Preservation and scope

Confirmed decisions preserved by the draft:

- **Name:** RayuCode, one word, in titles, copy and regions.
- **Palette and themes:** refined Blue Aurora tokens on `.di-root` (`#050b1c` dark family, `#f4f8ff` light family), dark default, light complete; primary white-label action fill uses draft `#005bd4` with an action edge; focus and accent use the single blue role.
- **Typography:** existing registered faces only — `--rayu-heading` (Rayu Custom Color / Rayu Khmer) and `--rayu-body` (Kantumruy Pro) from [public/brand/brand.css](../../public/brand/brand.css) imported by the preview [layout.jsx](../design-system/preview/app/layout.jsx); headings keep weight 400 with `font-synthesis-weight: none`; no new fonts or dependencies.
- **Behaviour contract:** only a prototype subset of [USER-JOURNEYS.md](../product/USER-JOURNEYS.md) is demonstrated; production parity remains a requirement.

| Preserved or demonstrated in the prototype | Status | Evidence |
| --- | --- | --- |
| RayuCode spelling and draft labelling | Preserved | Shell, page title, footer notices; draft badge |
| Dark default + complete light theme | Preserved | Correct `data-theme` on 64/64 rows; probe toggles theme and `aria-pressed` becomes false/true |
| English + Khmer on every view | Preserved | Correct `lang` on 64/64 rows; `documentElement.lang` follows selection; Khmer H1 and labels render on all four views |
| Brand faces, no new fonts | Preserved | Brand stylesheet imported; module tokens fall back to the same faces; no added font files |
| One H1, landmarks, skip link, focus ring, live status | Preserved | H1 total = main = 1 in 64/64; landmarks and heading outlines per view; probe skip link skips then moves focus to MAIN; focus-visible 64/64 |
| Reduced motion | Preserved | 0 animations and 0 transitions in 64/64; probe: gallery Play disabled with visible note, slides still change via buttons; Models tilt absent, transform none |
| Required 24×24 target minimum (WCAG 2.2 SC 2.5.8) | Preserved | 0 below 24 in 64/64; credits bars 24 px minimum inside contained chart scroll |
| Preferred 44×44 controls (Draft project preference) | Partial | 6–27 below 44 per case (§5) |
| Khmer readable floor preference (≥ 14 px) | Partial | 1,892 visible Khmer text nodes below 14 px on KM rows (§5) |
| Product facts mirrored from repo sources | Preserved as labelled illustrative snapshot | Models, Credits, Plans provenance rows in §2 |
| Core evaluation journey: evaluate → docs → dashboard | Partial / prototype | Gallery tour → Models → Credits → Plans; no production routes, auth, billing or docs search |
| Production loading, empty and error states; assistive-tech support; full AA; per-page skip links | Not demonstrated — production requirement | Prototype scope |

## 5. Final evidence snapshot

**Method.** Scratch Playwright harness, headless Chrome 159.0.8154.113 (`channel: chrome`), one browser, strictly sequential: warmup then 64 matrix cases then 4 screenshots, each case in a **fresh browser context and page**. Viewports 320×844, 390×844, 768×1024 and 1280×900 at device scale 1; URL `http://127.0.0.1:3219/interactive?view=<view>&theme=<theme>&lang=<lang>` (local preview dev server, Next.js 16.4.6 dev, loopback only). Every `console` error event, page error, failed request and HTTP ≥ 400 response was recorded per case with no filtering. The source snapshot hash was identical before and after the run. Screenshots are full-page captures taken in the same browser immediately after the matrix.

| Check | Final result |
| --- | --- |
| HTTP status | 200 on 64/64 |
| Console errors | 0 on 64/64; no `console_samples` and no `error_detail` recorded in any row |
| Page errors / network errors | 0 / 0 on 64/64 |
| Root state | One `.di-root` per case; `data-theme`, `data-view`, `lang` match the requested state 64/64 |
| Images | 0 broken; gallery 5 images per case (4 deck screenshots + brand icon); models, credits, plans 1 each (brand icon) |
| H1 | total = 1 and main = 1 in 64/64; computed size 36 px at 320, 36.07 px at 390, 48.544 px at 768, 60 px at 1280 |
| Heading outlines | gallery h1=1 h2=5; models h1=1 h2=10; credits h1=1 h2=4 h3=3; plans h1=1 h2=2 h3=6 |
| Landmarks | gallery main=1 nav=2 header=1 footer=1 sections=2; models main=1 nav=1 header=2 footer=1 sections=1; credits main=1 nav=1 header=2 footer=2 sections=3; plans main=1 nav=1 header=2 footer=1 sections=1 |
| Horizontal overflow | Document overflow false 64/64; root overflow false 64/64; non-clipped out-of-bounds offenders 0; contained horizontal scrollers 8 rows, all credits at 320/390: `div.dc-chart-scroll` +254 px at 320 and +200 px at 390 (intentional chart scroll, not document overflow) |
| Document height range | gallery 1440–1859 px; models 2963–6301 px; credits 3956–7057 px; plans 2530–4135 px |
| Reduced motion | 0 animations and 0 transitions on 64/64; document overflow false in the reduced pass 64/64 |
| Focus | Focus ring visible on every recorded stop 64/64; tab stops gallery 22, models 28, plans 23, credits 30 (roving `tabIndex` keeps 18 of 19 non-selected bar buttons out of Tab order; focusable total 48); missing samples 0; unnamed interactive controls 0; `nextjs-portal` dev overlay skipped 0 times in the final run |
| Targets ≥ 24×24 (required) | 0 below 24 in 64/64; target totals per case: gallery 22, models 28, credits 48, plans 23 |
| Targets ≥ 44×44 (preferred) | 726 observations over 64 rows; 6–27 per case: gallery 6–7, models 6–7, plans 6–7, credits 25–27; mainly shell controls (`di-seg__btn` EN and Khmer at 34 px, theme icon buttons, `di-return` at 36 px, `di-brand`, `di-skip`) and credits `dc-bar` at 24 px wide on 320/390 (height 196 px, width-only shortfall) |
| Small text below 12 px | 568 observations; per case gallery 13, models 5, credits 12–21, plans 1; smallest computed text 10 px (draft “D” badge) and 11 px (chart axes/ticks); examples: 11 px chart y-axis and x ticks, 10.5–11 px screenshot card host and path, 11.96 px provenance code labels, 11.5 px description-list labels |
| Khmer text below 14 px | 1,892 observations on all 32 KM rows; per KM case gallery 4–8, models 103, credits 100–103, plans 26; examples: 12.5–13.5 px Khmer labels, notes, hints and captions; level: project readable-floor preference, not a WCAG size criterion; EN rows 0 |
| Case duration | 771–1,395 ms (average 988 ms) per case for the full measurement cycle (load, in-page measure, keyboard pass, reduced pass) on the local dev server; not a load-performance claim |

**Required versus preferred, stated explicitly.** 24×24 CSS px is the WCAG 2.2 SC 2.5.8 minimum (with exceptions) and is met everywhere measured: 0 below 24 in 64/64. 44×44 is a Draft project preference in the review checklist, not a WCAG failure; it is not met everywhere (726 observations, above). Text smaller than 12 px and Khmer text below the 14 px floor preference are typography and Khmer-readiness observations, not 24 px target failures.

**Console and hydration integrity.** All console error events were collected unfiltered. Earlier measurement passes recorded React “tree hydrated but some attributes of the server rendered HTML didn't match the client properties” console errors (25, 28 and 2 affected rows across successive preliminary runs) while the scratch harness's keyboard focus probe wrote a `data-dd-focus-seen` attribute into React-owned DOM before hydration completed on the dev server. After moving visited-stop tracking to a window-scoped set with no DOM writes, and capturing each case in a fresh context, the final matrix recorded 0 console errors, 0 page errors and 0 network errors over 64/64. Limitation: this is dev-server behaviour caused by test instrumentation; a production build was not tested for hydration, and the `nextjs-portal` dev overlay is ignored only for the focus-ring check (never for app controls); in the final run it was skipped 0 times.

**Representative screenshots** (full page, PNG, 8-bit RGB colour type 2, valid signature):

| File | Case | Dimensions | Size |
| --- | --- | --- | --- |
| [gallery.png](evidence/direction-d/gallery.png) | gallery, en, dark, 1280 | 1280×1238 | 372,183 bytes |
| [models.png](evidence/direction-d/models.png) | models, en, dark, 1280 | 1280×2903 | 409,695 bytes |
| [credits.png](evidence/direction-d/credits.png) | credits, km, light, 390 | 390×6670 | 453,607 bytes |
| [plans.png](evidence/direction-d/plans.png) | plans, km, light, 390 | 390×3661 | 417,174 bytes |

![gallery.png](evidence/direction-d/gallery.png)

![models.png](evidence/direction-d/models.png)

![credits.png](evidence/direction-d/credits.png)

![plans.png](evidence/direction-d/plans.png)

## 6. Interaction verification

Probe run after the matrix in the same browser sequence: 33 checks, console errors 0, no probe error.

| Area | Checks observed |
| --- | --- |
| Shell | Initial state dark/gallery/en, URL canonical `?view=gallery&lang=en&theme=dark`, one root; view tab to Models updates view, URL and H1 and focuses `main`; Khmer segment switches root `lang` and `documentElement.lang` and shows the Khmer H1; light theme sets `aria-pressed` to false/true; ArrowRight on the current nav tab moves focus to Models; skip link is first Tab stop and Enter moves focus to MAIN |
| Gallery | Initial chapter 01 Agent, title “Plan, build, review”; Next experience moves to 02 Models; ArrowRight on stage moves to 03 Docs; chapter 3 click stays on Docs; Play sets `aria-pressed` true and focusing the stage sets it false; under reduced motion Play is disabled with the visible reduced-motion note and Next still advances to 02 Models |
| Models | “Showing 10 of 10 models” with 10 cards; search `deepseek` gives 2 of 10; Restricted filter gives 3 of 10; opening a card shows dialog “DeepSeek V4 Flash” with focus inside on Close; Escape closes and returns focus to the `dm-detail` trigger; pointer move applies tilt class and variables; under reduced motion tilt class is absent and transform is none |
| Credits | Initial period Cycle so far, stats 32,480 / 1,709 / peak 2,780 Nov 27, ledger “Showing 8 of 22 entries”, empty top-up quote; Last 14 days gives stats 23,080 / 1,649 / peak and 14 bars; selecting a bar gives reading Nov 26, 2026 with 1,450 credits; next-day button gives Nov 27 with 2,780; Pay as you go ledger filter shows 3 of 3 entries; $10 top-up preview fills the quote and clears the empty state; pacing details disclosure opens with the weekly and 5-hour explanation |
| Plans | Initial Free $0 with BYOK outcome; Pro pill gives $10 / month and 50,000 credits; yearly term gives $96 / year, approximately $8/mo effective and Save 20%; row 6 selects API access; ArrowUp on the active row selects Agent features; ArrowRight on the active pill selects Plus $192 / year; outcome text updates with every selection |

## 7. Comparison with A/B/C and provisional component-level evaluation

**Not the same surface.** [COMPARISON.md](COMPARISON.md) scored nine page concepts — A Precision Minimal, B Product Editorial and C RayuCode Native, each on Home, Docs and Dashboard (144 rows; per-page scores 75–81; totals A 227, B 240, C 233 across three surfaces). Direction D is one interactive preview route with four views (Gallery, Models, Credits, Plans) and a shared shell; it implements none of the Home, Docs or Dashboard pages and was not evaluated on the same journey script or by the same review panel. **A/B/C page scores and totals are not comparable with anything here; no ranking, winner or selection follows.**

What carries over is shared context: the confirmed owner decisions, brand faces, Khmer first-class rule, and review lessons (chart data alternatives, labelled synthetic data, motion hygiene, target sizing). What does not carry over is the objects being scored: interactive components rather than page layouts.

**Provisional component-level evaluation** using Draft rubric v2 categories and weights for transparency only. It is reviewer judgment on the four D components, is not a page score, and is explicitly not comparable to the A/B/C page scores in [COMPARISON.md](COMPARISON.md) §2.

| Component | Hierarchy /15 | Typography /15 | Layout /15 | UX /15 | Identity /10 | Originality /10 | Accessibility /10 | Responsive /5 | Motion /5 | Total /100 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Gallery | 13 | 12 | 13 | 12 | 7 | 7 | 7 | 5 | 5 | 81 |
| Models | 13 | 11 | 12 | 12 | 7 | 6 | 6 | 5 | 4 | 76 |
| Credits | 12 | 10 | 12 | 12 | 7 | 6 | 6 | 5 | 4 | 74 |
| Plans | 12 | 11 | 12 | 11 | 8 | 8 | 7 | 5 | 4 | 78 |

**Math check (row sums).** Gallery 13+12+13+12+7+7+7+5+5 = 81. Models 13+11+12+12+7+6+6+5+4 = 76. Credits 12+10+12+12+7+6+6+5+4 = 74. Plans 12+11+12+11+8+8+7+5+4 = 78. Every category is above its 60% v2 floor (9 / 9 / 9 / 9 / 6 / 6 / 6 / 3 / 3); no total reaches 85.

- **Gallery (81)** — strongest authored moment and identity: a layered screenshot deck with one clear interaction model, 44 px deck controls in the module, 5.6 s tour that pauses on focus and is disabled under reduced motion, and links onward. Deductions: screenshot overlay host/path at 10.5–11 px, shell controls below the 44 preference and Khmer strings below 14 px.
- **Models (76)** — deep content with visible provenance, search, filters, snippet switch and a modal with verified focus capture and return; tilt gated to motion-safe fine pointers. Deductions: 103 Khmer labels below 14 px, provenance code at 11.96 px, 6–7 sub-44 controls per load, long 320 px page (6,301 px).
- **Credits (74)** — strongest data integrity: labelled bar buttons, selected-day reading, ledger table, top-up preview disclaimer, pacing details; chart scroll holds 24 px bars at 320/390 without page overflow. Deductions: 12.5–13.5 px Khmer notes, 10–11.5 px chart labels and axis text, 25–27 sub-44 controls per load (19 bars at 24 px wide plus shell controls).
- **Plans (78)** — strongest identity and originality: blue fox runner trail tied to real selected rows, arrow-key row and pill navigation, transparent worked example and term arithmetic. Deductions: 26 Khmer strings below 14 px, 12 px pill price text, 6–7 sub-44 controls per load; decorative trail is aria-hidden and stops under reduced motion.

| Gate (Draft v2) | Component-level prototype verdict | Basis |
| --- | --- | --- |
| 1 Journey preservation | UNKNOWN — production requirement | Four interactive preview views only; no production routes, auth, API, payments, docs search, downloads or dashboard modules |
| 2 Accessibility AA | UNKNOWN — partial evidence | 0 below 24, focus visible 64/64, H1 1, reflow clean 64/64, reduced motion 0/0, unnamed 0; but contrast pairs not measured, no assistive-technology run, 44 preference shortfalls, small text and Khmer floor observations |
| 3 Khmer readiness | PARTIAL | EN/KM complete, `lang` propagated, no overflow, Khmer headings and body; 1,892 visible Khmer text nodes below the 14 px floor preference; no native Khmer review |
| 4 Theme integrity | PARTIAL | Both themes complete and correct on 64/64 rows, toggle verified; contrast pairs not measured here; module CSS carries draft hard-coded fallbacks |
| 5 Functional truth | PASS (prototype) | Clean runtime 64/64, 0 failed requests, illustrative data labelled with visible provenance, no invented claims; production states not demonstrated |

Draft v2 blocks approval when any gate is not PASS; Gates 1 and 2 are UNKNOWN and Gates 3 and 4 are PARTIAL. **Nothing in Direction D is approved, and no page score exists for it.** Performance and finish is a qualitative note, not points: the runtime is clean, but draft hard-coded fallback colours remain in module CSS, 320 px pages are long in Models and Credits, and the aurora/kicker/track glow remains a finish-observation candidate.

**Anti-slop quick check (judgment).** Swap test PARTIAL: Plans’ fox trail and Gallery’s deck are ownable, while Models and Credits are conventional product UI wearing the D type and tokens. Removal test: controls carry real state; aurora sky blobs, kicker gradient and track glow are decorative and are recorded as candidate decorative-glow observations. Content-first and evidence PASS through provenance and labelled synthetic data; state coverage PARTIAL (search empty, filters, period and top-up preview exist, production loading and error states do not). Five-second clarity and human Khmer review are UNKNOWN; no human test was run.

## 8. Limitations

1. **Prototype only.** D lives in `docs/design-system/preview`; it is not wired into the production site. Gate 1 stays UNKNOWN until real routes, auth, API, payments, docs and dashboard modules run end to end.
2. **No approval.** No direction, token, layout, type value or rubric number becomes official; owner decisions D1 and D2 remain open.
3. **Measurement bounds.** Chrome 159.0.8154.113 headless on macOS, widths 320/390/768/1280 at 844/1024/900 heights, DPR 1, EN/KM and dark/light only; one fresh context per case; local Next.js dev server. The `load_ms` column is full-cycle harness duration, not a performance benchmark.
4. **Hydration/dev limitation.** The final matrix has 0 console errors with unfiltered collection. Earlier preliminary runs exposed a test-instrumentation hydration race in the dev server (DOM attribute written before hydration by the harness), removed before the final run; production-build hydration and CSS/JS runtime errors outside these paths were not tested. `nextjs-portal` is skipped only for focus-ring checks (never real app controls) and was skipped 0 times in the final run.
5. **Accessibility evidence is partial.** No contrast-pair measurement in this pass, no assistive-technology or screen-reader run, no 200% or exact-2× text-enlargement stress, no layout-shift measurement, no manual keyboard session beyond the probe, and WCAG conformance is not certified.
6. **Target sizes.** Required 24×24 passes everywhere measured. The 44×44 project preference is not met everywhere: 726 occurrences, 6–27 per case, mostly shell segmented controls, return link and brand, plus 19 credits bars that are 24 px wide (196 px tall) at narrow widths.
7. **Text and Khmer floor.** 568 visible text nodes below 12 px (smallest 10 px) and 1,892 visible Khmer text nodes below the 14 px preference. These are draft typography and Khmer-readiness findings; no native Khmer language review has been performed.
8. **Contained chart scroll.** At 320/390 the credits chart is a keyboard-focusable horizontal scroll region (role group, aria-label, `tabIndex=0`); it is deliberate, keeps bars at 24 px, and is not page overflow.
9. **Screenshots.** Only four representative full-page PNGs exist (EN dark 1280 for Gallery and Models; KM light 390 for Credits and Plans); the other 60 matrix cases are measured but not captured as images.
10. **Interaction probe scope.** 33 scripted checks cover primary paths of all four views; they are not an exhaustive or assistive-technology journey, and production loading, error, auth and payment paths are untested. `nextjs-portal` isolation and the fresh-context harness run in scratch, outside the repository, accompany this report.

## 9. Evidence index and verification

- **[matrix.csv](evidence/direction-d/matrix.csv)** — 64 rows, 59 columns: case identity and URL; HTTP status; console, page and network errors plus samples; image totals and broken images; root count and attributes; H1 counts, text and computed size; document and root overflow; overflow offenders and contained scrollers; target totals, counts and samples below 24 and 44; smallest text and counts plus samples below 12 px and below 14 px Khmer; unnamed interactive controls; focusable total, tab stops, dev-portal skips, focus-ring result, missing samples and focus labels; reduced-motion animation, transition, samples and overflow; heading outline and landmarks; `load_ms`; `error_detail` and `console_samples`.
- **Screenshots:** [gallery.png](evidence/direction-d/gallery.png), [models.png](evidence/direction-d/models.png), [credits.png](evidence/direction-d/credits.png), [plans.png](evidence/direction-d/plans.png).
- **Source reviewed:** [page.jsx](../design-system/preview/app/interactive/page.jsx) (367 lines), [Gallery.jsx](../design-system/preview/app/interactive/Gallery.jsx) (540), [Models.jsx](../design-system/preview/app/interactive/Models.jsx) (1196), [Credits.jsx](../design-system/preview/app/interactive/Credits.jsx) (1214), [Plans.jsx](../design-system/preview/app/interactive/Plans.jsx) (1335), [interactive.css](../design-system/preview/app/interactive/interactive.css) (873), [gallery.css](../design-system/preview/app/interactive/gallery.css) (690), [models.css](../design-system/preview/app/interactive/models.css) (1462), [credits.css](../design-system/preview/app/interactive/credits.css) (1627), [plans.css](../design-system/preview/app/interactive/plans.css) (1101), plus media `gallery-agent.webp`, `gallery-models.webp`, `gallery-docs.webp` and `gallery-plans.webp`.
- **Verification run:** the harness verify stage re-read the CSV, required all 64 expected case IDs exactly once, checked HTTP 200, zero console/page/network errors, zero broken images, one root with matching attributes, one H1 total and in main, zero document/root overflow, zero non-clipped offenders, zero sub-24 targets, zero unnamed controls, focus-visible true, reduced-motion zero, PNG signatures and IHDR dimensions — **failures: none**. Markdown GFM/table/link/image verification is recorded in the completion report for this file.
