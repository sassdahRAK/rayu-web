# 07 — Accessibility Audit (rayu-web)


> **Reference only (2026-12-31).** Point-in-time audit snapshot at baseline `3e20b55`; not approved guidance, not a design target, and not a guarantee of current runtime behavior. Functional preservation requirements are in [docs/product/](../product/FUNCTIONAL-REQUIREMENTS.md); document index: [docs/README.md](../README.md). This snapshot does not constrain future design.

Date: 2026-12-31 · Commit: `3e20b55` · Mode: read-only local browser audit (mock/demo site)
No accessibility certification is claimed; see [Limitations](#limitations).

## Scope and environment

- **Served build**: isolated temporary copy of the repo (app, components, lib, types, public + config files; `node_modules` symlinked). The repo `.env` and all real secrets were excluded; only dummy local values (`AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, all `local-audit-dummy*`) were set so NextAuth initialises locally. Repository files were not modified.
- **Command**: `next dev --webpack -H 127.0.0.1 -p 3199` with `NEXT_PUBLIC_RAYU_MOCK=1`, `NEXT_PUBLIC_RAYU_API_URL=/api/dev-mock`, `NEXT_PUBLIC_RAYU_GATEWAY_URL=/api/dev-mock`, `DOCS_OFFLINE=1` (bundled docs snapshot; no external fetches), `DOCS_OFFLINE` verified with the "bundled docs snapshot" banner.
- **Browser**: headless Chromium 1248 (Chrome for Testing, cached, throwaway profile) driven through a Playwright-compatible automation library (patchright). Not a screen reader.
- **Safety**: read-only navigation only; no logins, no form submissions, no external requests (all traffic to `127.0.0.1:3199`). Mock identity is synthetic (`Alex Morgan (Demo)`).
- **Server lifecycle**: the local dev server was stopped after evidence collection.

## Coverage (exact)

| Matrix | Routes | Widths | Themes | Language | Loads |
|---|---|---|---|---|---|
| English matrix | 10: `/`, `/models`, `/plans`, `/faq`, `/sign-in`, `/docs`, `/docs/01-installation`, `/dashboard`, `/dashboard/usage`, `/dashboard/api-keys` | 320, 390, 768, 1024, 1280, 1440, 1920 | dark, light | en | **140** |
| Khmer chrome | 4: `/`, `/docs`, `/docs/01-installation`, `/dashboard` | 390, 1280 | dark, light | km | **16** |

- All 156 loads returned HTTP 200; `data-theme` / `data-lang` matched the requested theme and `km` chrome on every row.
- Spot checks: keyboard walk on 5 routes (`/`, `/docs`, `/docs/01-installation`, `/dashboard`, `/sign-in`) × first 14 Tab stops at 1280 dark; `prefers-reduced-motion: reduce` on 6 routes at 390; skip-link/target activation on all 10 routes; 200% text-size heuristic on 5 routes at 1280 light; mobile drawer on `/` at 390 dark; computed-contrast pair verification (7 route/theme snapshots); docs skip-link focus check (light + dark).
- Raw rows: [evidence/browser-matrix.csv](evidence/browser-matrix.csv) (140 rows), [evidence/browser-matrix-km.csv](evidence/browser-matrix-km.csv) (16 rows), [evidence/browser-spotchecks.csv](evidence/browser-spotchecks.csv) (30 rows).

### Metrics measured per row

`status`, applied theme/lang, document overflow (`scrollWidth − clientWidth`), non-inline touch targets `< 24 px` and inline exceptions, computed text contrast (WCAG relative luminance; 4.5:1 normal / 3:1 large ≥ 24 px or ≥ 18.66 px bold; opacity and solid/compositable ancestor backgrounds included), controls without an accessible-name heuristic, `<img>` without `alt`, form controls without a label/aria-label heuristic, `h1` count and heading-level jumps, main/nav landmarks, skip-link presence, duplicate ids, running animations (`document.getAnimations()`), console errors, failed/4xx+ requests, load time.

## Findings

Severity is practical risk, not a formal conformance verdict. "Runtime" = observed via computed DOM in Chromium; "Source" = corroborated in the checked-in source.

### A11Y-01 — High — Brand blue fails normal-text contrast in both themes

**Runtime (verified computed values):**

| Pair | Ratio | Required (normal text) | Where observed |
|---|---|---|---|
| `#FFFFFF` on `#3B8BFF` (`rgb(59,139,255)`) | **3.32:1** | 4.5:1 | Filled buttons/links: `Run relay` 13px/500 (home light+dark), `Dashboard` 16px/600 and `Download Rayu` 15px/600 (home dark), `Manage plans` 14px/500 (dashboard light+dark), `Install Rayu` 14px/500 (docs light), `Continue with Google` 15px/600 (sign-in light+dark), `Copy` 13px/600 (FAQ light+dark) |
| `#3B8BFF` text on `#F4F8FF` | **3.12:1** | 4.5:1 | Home light links (`All models and rates`, `See plans`, `How Orchestrator works`) |
| `#3B8BFF` text on `#EAF2FF` | **2.95:1** | 4.5:1 | Home light step numbers (`01`–`03`) |
| `#006EFF` text on `#F4F8FF` / `#EAF2FF` / `#E0EDFF` | **4.22 / 3.99 / 3.79:1** | 4.5:1 | Docs light links, TOC links (`13–16px`), inline code chip, kicker |
| `#CF2D56` on `#F1EAF3` (`Not found` / `HTTP 404`) | **4.28:1** | 4.5:1 | Dashboard usage/api-keys error state (mock 404s) |

`#3B8BFF` on the dark canvas `#050B1C` is **5.90:1** and passes normal text; the failure is white-on-blue fills and blue text on light surfaces. The matrix detector flagged 1,122 text-node instances across 133/140 rows (counted per page load, not distinct elements); only the pair-verified patterns above are reported as defects — 1,146 text nodes were skipped where a background image/gradient made computed contrast indeterminate, and known non-issues (aria-hidden `.giant` watermark at opacity 0.12, off-screen focused-only skip links) were excluded.

**Source**: theme colour tokens (Blue Aurora `--primary`/`--hc-*` and paper-theme `--primary`/docs blue variables) resolve to these hex values in computed styles; screenshots [browser-home-320-dark.png](evidence/browser-home-320-dark.png) and [browser-dashboard-1280-light.png](evidence/browser-dashboard-1280-light.png) show the white-on-blue CTAs.

**Suggested direction**: darken the filled-blue token so white labels reach 4.5:1, and use the darker blue for blue-on-light text (matches the user's confirmed direction to refine Blue Aurora with a darker accessible blue for white labels).

### A11Y-02 — High — Homepage has no `main` landmark

- **Runtime**: on `/`, `document.querySelectorAll('main,[role="main"]').length === 0`; the skip-link target is `<div id="main" tabindex="-1">`. On `/models`, `/plans`, `/faq` a `<main>` exists; docs has `<main id="docs-main">`; sign-in has `<main>`; dashboard has `<main id="main">`.
- **Source**: `app/(main)/components/SiteChrome.tsx:141` renders `<div id="main" tabIndex={-1} className="rs-main ...">` for public pages, while the dashboard branch at `SiteChrome.tsx:120` renders `<main id="main" tabIndex={-1}>`. The homepage relies on the public branch.
- **Impact**: keyboard skip link works (focus moves to `div#main`), but screen-reader landmark navigation has no main landmark on the highest-traffic page.

### A11Y-03 — Medium — Docs skip link is late in tab order; sign-in has none

- **Runtime**: on `/docs` and `/docs/01-installation` the first Tab stop is the header logo (`RayuCode` link); the skip link (`#docs-main`) is at focusable index 11 at 1280 (after header controls). When focused it moves on-screen (`top −60 → +10/11`), gains the 2px outline, and has good contrast (16.19:1 light, 19.61:1 dark). On `/sign-in` no skip link exists; first Tab is the brand link.
- **Source**: `app/(main)/docs/DocsLayout.tsx:108` (`<a href="#docs-main" className={s.skipLink}>`) is rendered after the shared chrome/header; `_auth/AuthShell.tsx` has no skip link and `SiteChrome.tsx:134` suppresses the public skip link on `bare` routes.
- **Contrasting pass**: on `/`, `/models`, `/plans`, `/faq`, `/dashboard*` the skip link is the first Tab stop and activation moves focus to `#main` (`div#main` on public, `main#main` on dashboard).

### A11Y-04 — Medium — Interactive targets below 24×24 px (WCAG 2.2 2.5.8)

Non-inline targets flagged (inline prose links excluded; the 24 px spacing exception was **not** evaluated, so flagged items are candidates, not confirmed distinct violations):

| Route | Flagged per row | Verified samples (computed rect) |
|---|---|---|
| `/` | 7 | 6 model-name links `h ≈ 20.9 px`; footer `CLI` `22.8 × 48 px` |
| `/faq` | 15 | 9 docs links `h = 21 px` |
| `/docs` | 3 | quick-setup links `h = 18.8 px` |
| `/sign-in` | 3 | `Terms` 35.6×18.8, `Docs` 29×18.8, `Support` 46.6×18.8 |
| `/dashboard` | 2 | `Top up` 38.6×18; footer `CLI` 22.8×48 |
| `/models` | 2 | `Dashboard →` 81.3×19.5; footer `CLI` 22.8×48 |
| `/plans`, `/dashboard/usage`, `/dashboard/api-keys` | 1 each | footer `CLI` 22.8×48 |
| `/docs/01-installation` | 0–1 (width-dependent) | — |

Totals across the 140-row matrix: **496 non-inline target instances** flagged across repeated page loads (same route counted at each width/theme — not 496 distinct elements) plus 1,470 inline exceptions. These counts are per-load observations; spacing and other WCAG 2.2 2.5.8 exceptions were not assessed. **Source**: `.footer .footLink` sets `min-height: 48px` but no minimum width (`app/(main)/components/BlueHomeChrome.module.css:1466`), so one-word links like `CLI` stay 22.8 px wide.

### A11Y-05 — Medium — Heading level jumps on two routes

- **Runtime**: heading sequence jumps `h1 → h3` on `/plans` (14/14 configs) and `/dashboard/api-keys` (14/14 configs). All 140 rows had exactly one `h1`.
- **Source**: `app/(main)/plans/PlansView.tsx:614` and `:711` render plan names as `<h3>` with no intervening `h2` in the rendered order.

### A11Y-06 — Low/Medium — 200% text-size heuristic

Method: injected inline `font-size ×2` (and px `line-height ×2`) on visible text-bearing elements at 1280×900 light, then measured overflow/clipping. This is a heuristic, not native browser text-only zoom.

| Route | Overflow after | Clipped text | Notes |
|---|---|---|---|
| `/` | 0 px | 5 | `MomentsFromTheRoad` `.cardCaption` line-clamp (`scrollHeight 252` vs `clientHeight 168`); CSS uses `-webkit-line-clamp: 2; overflow: hidden` (`MomentsFromTheRoad.module.css:241`). Hero `.builds` (`white-space: nowrap`) extends to `right = 1616` on a 1280 viewport |
| `/dashboard` | **92 px** horizontal | 0 | Dashboard content is not fully reflow-safe under text doubling |
| `/docs/01-installation` | 0 px | 0 | 8 offscreen items detected (SVG `<text>` and table cell); likely horizontal-scroll containers, not confirmed as loss |
| `/faq` | 0 px | 0 | 1 decorative span |
| `/sign-in` | 0 px | 0 | Clean |

### A11Y-07 — Low — Reduced motion mostly honoured; residual transitions

- **Runtime**: with `prefers-reduced-motion: reduce`, running animations dropped from 2→0 on `/docs` and `/docs/01-installation`; 0 on `/`, `/models`, `/faq`, `/dashboard`. Residual non-animation transitions remain under reduce: `div.rs` `0.35s` on most routes and `div.h-full` `0.5s` on `/dashboard` (transitions only; no automatic animation was observed running).
- **Source**: `app/globals.css:1079` disables skeleton/pulse/cursor animations; per-feature CSS modules include their own reduced-motion blocks (e.g. `BlueHomeChrome.module.css:1610`), and `SiteChrome.tsx:82` skips the reveal observer under reduce.

### Environment/mock observations (not accessibility defects)

- `/dashboard/usage` triggers 404s for `/api/dev-mock/usage/v2/{daily,by-model,by-provider,by-api-key,by-product}?days=30`; `/dashboard/api-keys` triggers 404 for `/api/dev-mock/me/api-keys`; the UI shows error text (`Not found`, `HTTP 404`) — see A11Y-01 ratio 4.28:1. `/plans` has two aborted requests (`/api/dev-mock/billing/overview`, `/api/dev-mock/organizations/mine`, `net::ERR_ABORTED`) with no console errors. These are dev-mock gaps, not production backend results.
- Docs were served from the bundled offline snapshot (`DOCS_OFFLINE=1`); the fallback banner and content rendered correctly.
- The Next dev overlay button (`N`) appears in screenshots and in two `/sign-in` Tab traces (`nextjs-portal`, `body`); it is dev-only and excluded from findings.

## Verified passes

- **No horizontal overflow**: 0 px on all 140 English and 16 Khmer rows, widths 320–1920, both themes (max `scrollWidth − clientWidth = 0`).
- **Accessible names/alt/labels (heuristic)**: 0 nameless buttons/links, 0 `<img>` without `alt`, 0 unlabeled visible form controls across 140 rows.
- **Single `h1`**: 140/140 rows; no duplicate ids flagged.
- **Keyboard focus visibility**: 70 Tab stops recorded (5 routes × 14 at 1280 dark). Every real control showed a solid 2 px outline (e.g. `solid 2px rgb(59,139,255)`); the two `NONE` stops on `/sign-in` are the dev-only `nextjs-portal` and `<body>`, not page controls.
- **Mobile drawer (390 dark, `/`)**: burger is 44×44 with `aria-label="Open menu"` and `aria-expanded`; drawer is `role="dialog" aria-modal="true" aria-label="Menu"` (359×844), `body` overflow locked, focus moved inside to `Close menu` and stayed inside for 6 Tabs; Escape returned focus to the burger (`Open menu`). The dialog node was still present 350 ms after Escape (exit animation timing not explored further). Screenshot: [browser-drawer-390-dark.png](evidence/browser-drawer-390-dark.png).
- **Skip links**: present and first focus stop on public/dashboard routes; activation moves focus to `#main`. Docs has a working `#docs-main` skip link (late in tab order, see A11Y-03).
- **Khmer chrome**: 16/16 loads HTTP 200, `data-lang="km"`, no overflow, no console errors; layout renders Khmer labels at 390 and 1280 in both themes ([browser-home-390-km-dark.png](evidence/browser-home-390-km-dark.png), [browser-docs-390-light.png](evidence/browser-docs-390-light.png)).
- **Reduced motion**: 0 running animations under reduce on all 6 tested routes.

## Limitations

- This is a **representative audit, not WCAG 2.2 AA certification**; no screen-reader (VoiceOver/NVDA) or expert manual evaluation was performed.
- Contrast was computed for visible text nodes with deterministic solid/compositable backgrounds; 1,146 text nodes over gradients/background images were skipped, and pseudo-element/SVG text was not contrast-checked.
- Target-size checks do not evaluate the 24 px spacing exception, focus-not-obscured, or pointer drag/motion criteria.
- Keyboard testing covered the first 14 Tab stops at 1280 dark on 5 routes only, not full-page traversal, every overlay/menu, or all widths; mobile keyboard testing was limited to the home drawer.
- The 200% text-size check is an injected heuristic, not the browser's native text-zoom setting.
- Dashboard and docs states were exercised against dev-mock/offline data only; protected-page coverage is limited to the mock demo state, and unavailable mock endpoints produce the error states listed above.
- Automated checks (e.g. axe-core) and live network behavior were intentionally out of scope.

## Evidence

| File | Contents |
|---|---|
| [browser-matrix.csv](evidence/browser-matrix.csv) | 140 rows: 10 routes × 7 widths × dark/light, all metrics |
| [browser-matrix-km.csv](evidence/browser-matrix-km.csv) | 16 rows: Khmer chrome at 390/1280, dark/light |
| [browser-spotchecks.csv](evidence/browser-spotchecks.csv) | 30 rows: keyboard, reduced motion, skip links, resize heuristic, drawer, docs skip, landmarks |
| [browser-home-320-dark.png](evidence/browser-home-320-dark.png) | 320 px home dark (no overflow; white-on-blue CTA visible) |
| [browser-home-390-km-dark.png](evidence/browser-home-390-km-dark.png) | 390 px Khmer chrome home dark |
| [browser-docs-390-light.png](evidence/browser-docs-390-light.png) | 390 px docs article light (offline-snapshot banner) |
| [browser-dashboard-1280-light.png](evidence/browser-dashboard-1280-light.png) | 1280 px dashboard light (mock demo data) |
| [browser-drawer-390-dark.png](evidence/browser-drawer-390-dark.png) | 390 px mobile drawer open, dark |

Screenshots contain synthetic demo content only; no real account, credential, or personal data is present.
