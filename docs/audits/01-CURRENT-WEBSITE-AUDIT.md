# 01 — Current Website Audit (Phases 1–2)


> **Reference only (2026-12-31).** Point-in-time audit snapshot at baseline `3e20b55`; not approved guidance, not a design target, and not a guarantee of current runtime behavior. Functional preservation requirements are in [docs/product/](../product/FUNCTIONAL-REQUIREMENTS.md); document index: [docs/README.md](../README.md). This snapshot does not constrain future design.

**Baseline:** `3e20b559750cb2a846f9d841fad8ed918af811f0` (`main`) · **Audit date:** 2026-12-31

**Scope:** Phases 1–2 only — the current website and its routes. **No application code changed.** Companion inventory: [04-PAGE-INVENTORY.md](./04-PAGE-INVENTORY.md).

## Method and evidence limits

- **Static source observation only.** I read every `app/**/page.tsx` (80 templates), the root/section layouts, [`proxy.ts`](../../proxy.ts), [`next.config.mjs`](../../next.config.mjs), [`auth.ts`](../../auth.ts), navigation config and the page-level data/auth helpers.
- **No runtime, browser, backend, or network verification was performed.** Nothing below claims a page is reachable in production or that an API succeeds. "Active" is not inferred from a file existing; status labels in the inventory come from routing, metadata/robots, sitemap, guards and redirects in source.
- **Plans are out of scope.** Future recommendations, target designs and roadmap proposals are not evaluated or asserted here.
- Per [`AGENTS.md`](../../AGENTS.md), I read `node_modules/next/dist/docs/01-app/01-getting-started/03-layouts-and-pages.md` before reviewing routes. `AGENTS.md` and `README.md` point to `../../agent.md`, which is not present in this workspace.
- Working tree before this audit already had `next-env.d.ts` and `package-lock.json` modified; they were left untouched. This audit adds only `docs/audits/01-CURRENT-WEBSITE-AUDIT.md` and `docs/audits/04-PAGE-INVENTORY.md`.

## Architecture at a glance

Next.js 16 App Router (`next ^16.4.5`), React 19, NextAuth v5 beta with a single Google provider. One codebase serves the public site, the signed-in console, the admin console (on an `admin.` host or local `/admin` path), and the Telegram Mini App.

| Group | Page templates | Layout and chrome | Auth / access | Caching and indexability |
|---|---|---|---|---|
| `app/(main)` | 31 | [`app/(main)/layout.tsx`](<../../app/(main)/layout.tsx>): `Providers` (NextAuth `SessionProvider`), org/website JSON-LD, `SupportChatProvider`, `SiteChrome` header/footer/widget, `PopMessages`. Auth pages and `/docs` render a bare frame. | Public; auth pages drive NextAuth Google flow | Indexable by default; tier 1 CDN-cacheable public paths, tier 2 private for auth/redirect/API paths ([`lib/cachePolicy.js`](../../lib/cachePolicy.js)) |
| `app/(app)` | 16 | [`app/(app)/layout.tsx`](<../../app/(app)/layout.tsx>): `Providers`, single `CustomerProvider`, `CustomerShell` gate, same `SiteChrome` | Client-gated on Rayu session token (see below); backend enforces API access | `robots: noindex`, `force-dynamic`; console cache header `private, max-age=0, must-revalidate` |
| `app/admin` | 32 (31 protected + 1 sign-in) | [`app/admin/layout.tsx`](<../../app/admin/layout.tsx>) chrome-free; [`(protected)/layout.tsx`](<../../app/admin/(protected)/layout.tsx>) wraps `AdminProvider` + `AdminShell` | Admin localStorage session validated against `/me`; role + per-route permission check; backend enforces authorization | `robots: noindex`; admin domain gets private `no-store` catch-all (including `/admin` 404 rewrite on public host) |
| `app/miniapp` | 1 | [`app/miniapp/layout.tsx`](<../../app/miniapp/layout.tsx>) loads `telegram-web-app.js` `beforeInteractive`, no site chrome | Telegram `initData` forwarded as `x-telegram-init-data`; backend verifies | `robots: noindex`, `force-dynamic`; console cache header; `X-Frame-Options` exempted so Telegram can iframe it |

Root [`app/layout.tsx`](../../app/layout.tsx) sets self-hosted fonts, dark default theme with pre-paint `localStorage` prefs (`rayu-theme`, `rayu-lang`), and keeps `<html lang="en">` while Khmer chrome labels carry `lang="km"`. `app/not-found.tsx` is the public 404 (reuses `SiteNav` + `NotFoundPanel`); `(main)/not-found.tsx`, docs/model-specific not-found files, docs and changelog error boundaries, and `(app)/loading.tsx` exist as recovery surfaces.

### Request pipeline ([`proxy.ts`](../../proxy.ts), served via `next.config.mjs`)

1. Rejects bodies over 64 KB (`413`) and applies `allowWebsiteRequest` protection (`429` when denied).
2. Uses the `Host` header only (never `X-Forwarded-Host`) to split admin from the main site.
3. **Admin host (`admin.*`)**: rewrites non-`/admin` paths into `/admin/*`, preserves cookies/headers, adds `X-Robots-Tag: noindex, nofollow`. NextAuth is bypassed.
4. **Main host**: `/studio` and `/studio/*` 308 to `https://studio.rayucode.com` (path and query preserved); `/admin*` outside local hosts rewrites to `/404` with `no-store`.
5. **Tier-1 public paths** ([`lib/cachePolicy.js`](../../lib/cachePolicy.js) list) return without NextAuth at all, so no session cookies are set and responses stay CDN-cacheable; identity on these pages is resolved client-side from `/api/auth/session` and stored Rayu sessions.
6. **Hosted isolated demo mode** (see [Mock and demo behavior](#mock-and-demo-behavior)) bypasses or redirects auth for `/dashboard*` and mock APIs.
7. Everything else passes through NextAuth (`auth()`), with `/sign-in` set as the NextAuth sign-in page.

Installer endpoints (`/install`, `/desktop`, `*.sh`, `*.ps1`) are excluded from the proxy matcher and served as plain text with short cache TTLs.

### Security and cache headers

[`next.config.mjs`](../../next.config.mjs) adds HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP, and a **report-only** CSP (inline scripts are still required). `X-Frame-Options: DENY` applies everywhere except `/miniapp`. Three HTML cache tiers are defined in [`lib/cachePolicy.js`](../../lib/cachePolicy.js): public (`public, max-age=0, s-maxage=300, stale-while-revalidate=86400, stale-if-error=86400`), private (`private, no-store, max-age=0`), console (`private, max-age=0, must-revalidate`); a test suite is documented as failing when a page has no tier.

## Actual journeys and boundaries

### Public marketing and content

- **Entry and navigation.** [`lib/siteNav.ts`](../../lib/siteNav.ts) is the single source for the shared header: **Dashboard** (signed-in only), **Product** (`/product`, `/product/cli`, `/product/vscode`, `/product/desktop`, Studio → `/download#studio`), **Plans** (`/plans`, `/models`, `/docs/19-credits-and-limits`; signed-in adds plan/credits/billing), **Docs**, and **Resources** (`/faq`, `/about`, `/changelog`, `/brand`, `/social`, external Telegram support). Footer adds legal pages, social links, GitHub, Marketplace, Studio and language switch.
- **Home `/`** server-loads public plans/models/testimonials with timeouts and falls back to built-in home defaults when live data is missing. **`/models`** renders the public hosted-model catalog from the backend (cached, revalidated every 300 s) and adds signed-in **All / My models / Restricted** views from `/me/entitlements`; **`/models/[modelCode]`** is a detail page with rates, capabilities, API examples and JSON-LD (`notFound()` for unknown ids).
- **`/faq`**, **`/about`**, **`/plans`** and home consume live backend facts through [`lib/publicFacts.ts`](../../lib/publicFacts.ts) (5 s timeout; in production outside build, a missing live fact throws so the last good ISR page is kept rather than showing stale hard-coded prices). **`/plans`** renders public plans server-side, then refreshes for the signed-in visitor and can reveal private plans. **`/models`** catches catalog failure and shows an "unavailable" state.
- **Brand rooms `/brand`, `/brand/typography`, `/brand/mascot`** are public review rooms. **`/concept`** is an internal `noindex` preview. **`/chatbot`** is the full-page support chat (noindex); the same conversation state powers the floating widget from `SupportChatProvider`, calling `POST /api/support-chat` (server-held gateway key, origin check, per-IP/global quotas, docs retrieval). It needs `RAYU_BOT_API_KEY` and docs; otherwise it returns a `not_configured`/error response per route code.
- **Boundaries:** any wording, pricing, model availability or FAQ content tied to the backend reflects runtime data that was not fetched in this audit. Support chat, testimonials and plan/model facts degrade or fail independently.

### Authentication and sign-in

- **NextAuth** ([`auth.ts`](../../auth.ts)): Google OAuth with offline access; JWT stores Google `id_token`, refresh token and expiry, refreshes near expiry, and clears `idToken` with `tokenError` if refresh fails. It has no database adapter here.
- **Web sign-in/sign-up** ([`/sign-in`](<../../app/(main)/sign-in/page.tsx>), [`/sign-up`](<../../app/(main)/sign-up/page.tsx>)): optional referral code (`?ref`, previewed via `/referrals/preview/:code`, persisted across OAuth), safe same-site `?next` via `resolveAuthNext`, then `POST /auth/oauth/google` with the Google id token (and referral code) to mint the Rayu session. The session (`accessToken`, `refreshToken`, `expiresAt`, `user`) is persisted in `localStorage['rayu_session']`; refresh uses `POST /cli/refresh`; the app shell signs the user out only when refresh fails. Logout also clears the NextAuth cookie and returns to the marketing page.
- **Console gate** ([`components/app/CustomerShell.tsx`](../../components/app/CustomerShell.tsx)): resolves the single session from `CustomerProvider`; shows a skeleton, then a "Sign in to continue" surface with `/sign-in?next=…` for `/dashboard` paths, or an auth-error surface. It **does not auto-redirect**, and gates only on the Rayu token — never on NextAuth status, because a Rayu token can exist without a NextAuth cookie (source comment).
- **Device login bridges**:
  - [`/cli-login`](<../../app/(main)/cli-login/page.tsx>) handles `?port&state[&client=cli|vscode|desktop]`, signs in with Google, exchanges at `/{client}/exchange`, and returns a one-time code to `http://127.0.0.1:<port>/callback`.
  - [`/vscode-login`](<../../app/(main)/vscode-login/page.tsx>) exchanges at `/vscode/exchange` and opens the hardcoded `vscode://rayu-dev.rayucode/auth` deep link (no query-controlled redirect target).
  - [`/studio-login`](<../../app/(main)/studio-login/page.tsx>) requires authenticated NextAuth session, then calls [`/api/studio-login`](../../app/api/studio-login/route.ts), which checks `state` format and an allow-listed `redirect_uri` (`STUDIO_ALLOWED_REDIRECT_URIS` or defaults `https://studio.rayucode.com/auth/callback` and `rayustudio://auth`), calls backend `/studio/exchange`, and redirects with only a one-time `code`.
- **Boundaries:** browser-side session storage and client gate mean actual data protection depends on backend token checks. Device-code exchange, refresh and Studio hand-back require the backend and were not exercised.

### Download and install

- [`/download`](<../../app/(main)/download/page.tsx>) is a client page driven by [`lib/installProducts.ts`](../../lib/installProducts.ts) (CLI, Desktop, VS Code, Studio), OS detection (`lib/useInstallOs`), and CLI channel data from [`lib/cliInstallers.ts`](../../lib/cliInstallers.ts) / [`lib/desktopInstallers.ts`](../../lib/desktopInstallers.ts). It copies a command, opens a guided terminal walkthrough (`GuidedTerminal` / `WalkthroughStage`), supports hash deep links (`#cli`, `#desktop`, `#vscode`, `#studio` plus legacy aliases), and links installer scripts, GitHub Releases (Desktop), Marketplace/VS Code URI (extension) and `https://studio.rayucode.com` (Studio, `/web-bridge` command). Source comment: the initial selected product is Desktop even though the rail order starts with CLI.
- Installer text endpoints: [`app/install/route.ts`](../../app/install/route.ts) serves `public/install.sh`; [`app/desktop/route.ts`](../../app/desktop/route.ts) serves `public/install-desktop.sh`; static `public/install.ps1`, `install-desktop.ps1`, `install-rayu-legacy.{sh,ps1}` are also present. `/desktop.sh`, `/desktop.ps1`, `/install-desktop` and the `lagacy` typo aliases redirect via config.
- **Boundaries:** the page cannot install anything itself; success depends on external Releases/Marketplace/Studio and the installer scripts' own behavior, none of which was executed.

### Pricing and checkout

- **`/plans`**: server-loads public plans (`revalidate = 300`), then [`PlansView`](<../../app/(main)/plans/PlansView.tsx>) refreshes plans for the current token, supports billing intervals, comparison rows from live plan `limits`, and an in-page checkout modal ([`PlanCheckoutModal.tsx`](<../../app/(main)/plans/PlanCheckoutModal.tsx>)). `?plan=&interval=` is a one-shot checkout intent that survives sign-in and resumes after auth; `?promo=` is remembered for checkout. Guests see a sign-in prompt; signed-in users pay via `POST /payments/khqr` (ABA KHQR) or enabled card rails (Dodo/Stripe through the same endpoint), claim $0 promos via `/payments/promo/claim`, preview promos, and poll `/payments/:id/status`. Team tiers point to `/dashboard/team/new`.
- **Aliases:** `/pricing` → `/plans` (config 308); `/billing` → `/dashboard/plan` (query preserved); `/billing/invoices/[id]` → `/dashboard/invoices/[id]`; `/credits` → `/dashboard/credits`.
- **Boundaries:** all prices, plan limits, enabled rails and payment status come from the backend; no payment path was executed.

### Account and console

- All 16 console routes sit under `CustomerShell`. Overview `/dashboard` reads `/me/entitlements`, `/billing/overview`, gateway `/v1/credits`, `/usage/v2/summary`, `/me/credit-history` and `/me/referrals`, and exposes quick links plus the credit-pacing switch. Dedicated routes cover **usage**, **credits** (ledger, PAYG history, KHQR/card top-up with polling), **plan** (checkout, promo, billing overview mutations, invoices/PDF), **invoice detail**, **API keys**, **signed-in apps** (`/me/sessions` list/revoke), **referrals** (code/link/promo share links), **settings** (display-only profile/plan/session; no PATCH `/me` in source), **teams** (memberships, create, manage, invite accept, request-to-join, billing transfer), and **restricted model access requests** (policy acceptance, ID-card upload, request/cancel). `/dashboard/models` is a legacy client redirect to `/models`.
- **Boundaries:** teams, payments, API keys, sessions and model-access flows all require backend endpoints and verification; invite acceptance and join requests distinguish email invites (seat grant with email match) from shareable join links (request only, admin approval). The console is client-gated, so real authorization and ownership checks live in the backend.

### Docs and changelog

- **`/docs`** and **`/docs/[slug]`** are ISR (`revalidate = 300`) over a docs snapshot. In [`lib/docsSource.ts`](../../lib/docsSource.ts), the live snapshot is fetched from the `Rayu-Code/RayuCode-Docs` GitHub tarball (`main` by default; overridable via `RAYU_DOCS_REPO`, `RAYU_DOCS_REF`, `RAYU_DOCS_TARBALL_URL`) with a 5-minute TTL, 15 s timeout and 25 MB size cap. If live content is unavailable, [`getDocsState`](<../../app/(main)/docs/getDocs.ts>) serves a bundled mirror (`LOCAL_DOCS_MIRROR_DATE = 2026-12-15`, source comment cites mirror commit `94d0189`). Khmer translations live as 30 JSON files under `app/(main)/docs/km` (`getKhmerDoc(slug)`).
- Features: sidebar/nav manifest, docs search, headings/TOC, copy-page, pager, chapter flows, Khmer content where present; unknown slug renders the docs 404. `generateStaticParams` and the sitemap derive slugs from the docs snapshot.
- **`/changelog`** parses changelog markdown from the same docs source, has a GitHub fallback notice and an error boundary, and throws outside build phase if the changelog cannot be loaded. **`/api/docs-search`** returns the search index (English uses the live snapshot and returns `503 docs_unavailable` without it; Khmer builds from `getDocsState`, which can use the bundled mirror) — the docs UI is passed `searchFallback` when the local mirror is in use. **`/api/docs-revalidate`** is an authenticated POST (`DOCS_REVALIDATE_SECRET`, `503` if unset, `401` if unauthorized) that clears the snapshot cache and revalidates `/docs`, `/changelog`, `/sitemap.xml` and `/`. **`/api/version`** derives the latest changelog version with `v3.0.0` fallback.
- **Boundaries:** docs and changelog availability and freshness depend on GitHub at runtime; the bundled mirror is a dated fallback and may lag. Live docs/model slugs cannot be enumerated from this repo.

### Admin console

- Access path: `admin.*` host rewrites any path to `/admin/*`; `/admin` on the public host is hidden as 404 outside local dev. `/admin/sign-in` ([`app/admin/sign-in/page.tsx`](../../app/admin/sign-in/page.tsx)) posts credentials to `/admin-login`, then either handles a Telegram 2FA challenge (`/admin-login/verify`) or a first-login Telegram 2FA setup wizard (`/admin-login/2fa/setup-status`, `/admin-login/2fa/confirm-setup`), and stores the admin session in `localStorage`. [`AdminProvider`](<../../app/admin/AdminProvider.tsx>) revalidates the token against `/me` on load, refreshes via `/cli/refresh`, rejects non-admin roles, signs out on ended sessions, and supplies `apiFetch` with the bearer token. [`AdminShell`](<../../app/admin/AdminShell.tsx>) renders only permitted nav items and wraps each route in `RequirePermission` using the route→permission map; `/admin` redirects to the first permitted section when `overview.view` is absent.
- Sections in the 31 protected templates: Overview, Analytics, Model & Cost analytics, Users (list + detail), Teams (list + detail), Plans & Credits, Invoice Settings, Invoices (list + detail), Promo Codes, Referrals, Payments, Billing Ops, Providers, All Models, Model Policies, Access Requests, Media Catalogs, TTS/STT (Audio), Studio, Model Order, Testimonials, Pop Messages, Feedback, Access Control, Login Logs, Audit Trail. `/admin/credit-settings` and `/admin/team-plans` are redirect aliases to `/admin/plans`. The per-page purpose, route permission and API endpoints are listed in [04-PAGE-INVENTORY.md](./04-PAGE-INVENTORY.md).
- **Boundaries:** admin UI authorization is a client-side gate layered over backend endpoints; every admin action depends on the backend and its permission checks. The Host-to-admin routing depends on the reverse proxy preserving `Host` (the proxy deliberately ignores `X-Forwarded-Host`).

### Telegram Mini App

- [`/miniapp`](<../../app/miniapp/page.tsx>) is a single read-only screen. The layout loads Telegram's web app script `beforeInteractive`; the page reads `Telegram.WebApp.initData`, mirrors the host light/dark scheme, sends `x-telegram-init-data` to `GET /miniapp/overview`, and renders devices plus open `rayu-cli` sessions (online state, session title/cwd, attached flag, stale-snapshot message). It distinguishes "not opened from Telegram", load error with retry, and ready states. It has no write/destructive actions; the bot remains the action channel (source comment). Not indexable, not in sitemap, and exempt from frame denial so Telegram can embed it.
- **Boundaries:** only functional when launched from the bot with a valid launch credential; depends on the backend `/miniapp/overview` contract.

## Route handlers and non-page routes

| Route | Source | Purpose / notes |
|---|---|---|
| `/api/auth/[...nextauth]` | [route.ts](<../../app/api/auth/[...nextauth]/route.ts>) | Re-exports NextAuth `GET`/`POST` (Node runtime) |
| `/api/dev-mock/[...path]` | [route.ts](<../../app/api/dev-mock/[...path]/route.ts>) | `GET` only; synthetic demo fixtures; 404 unless dev/isolation guard passes |
| `/api/docs-revalidate` | [route.ts](<../../app/api/docs-revalidate/route.ts>) | `POST` bearer-authenticated cache revalidation |
| `/api/docs-search` | [route.ts](<../../app/api/docs-search/route.ts>) | `GET` docs search index (`?lang=km` supported) |
| `/api/studio-login` | [route.ts](<../../app/api/studio-login/route.ts>) | `POST` Studio OAuth bridge (NextAuth session → backend exchange → allow-listed redirect) |
| `/api/support-chat` | [route.ts](<../../app/api/support-chat/route.ts>) | `POST` anonymous docs-grounded support chat, streaming NDJSON; rate-limited; server-side gateway key |
| `/api/version` | [route.ts](<../../app/api/version/route.ts>) | `GET` latest changelog version (`v3.0.0` fallback) |
| `/install`, `/desktop` | [install/route.ts](<../../app/install/route.ts>), [desktop/route.ts](<../../app/desktop/route.ts>) | `GET` shell installer text (`public/install.sh`, `public/install-desktop.sh`) |
| `/healthz` | [route.ts](<../../app/healthz/route.ts>) | `GET` `{status:"ok",service:"rayu-web"}` with `no-store` |
| `/robots.txt`, `/sitemap.xml` | [robots.ts](<../../app/robots.ts>), [sitemap.ts](<../../app/(main)/sitemap.ts>) | Metadata routes; sitemap lists public canonical pages + docs slugs + model ids only |
| `/llms.txt`, `/llms-full.txt` | [llms.txt/route.ts](<../../app/llms.txt/route.ts>), [llms-full.txt/route.ts](<../../app/llms-full.txt/route.ts>) | Plain-text facts/docs summaries for AI assistants |

## Mock and demo behavior

Two distinct modes share [`lib/devMockSession.ts`](../../lib/devMockSession.ts) and [`lib/previewMode.js`](../../lib/previewMode.js):

1. **Local dev mock** — `npm run dev:mock` runs `next dev` on `127.0.0.1:3100` with `NODE_ENV=development`, `NEXT_PUBLIC_RAYU_MOCK=1`, and both API/gateway URLs set to `/api/dev-mock`. It builds into `.next/mock` so it can run beside normal dev. The mock session is an in-memory fixed customer (`alex@example.test`, display name "Alex Morgan (Demo)") that never reads, writes or clears real `localStorage` credentials or NextAuth state, and skips refresh timers.
2. **Isolated Vercel demo** — enabled only when `VERCEL=1`, `VERCEL_ENV=preview` and `VERCEL_GIT_COMMIT_REF=mock-preview`; [`next.config.mjs`](../../next.config.mjs) compiles the mock flags and `RAYU_ISOLATED_DEMO_BUILD=1` into bundles, otherwise the constant is `'0'`. Runtime fails closed if `VERCEL_ENV` reports `production` (e.g. promoted preview). In `proxy.ts`, `/dashboard*`, `/api/dev-mock*` and `/api/docs-search` bypass NextAuth; the five login paths redirect to `/dashboard`; `/api/auth/session` returns `null`; all other `/api/*` return 404. Public pages render with synthetic plans/models from the mock fixtures.

**Mock API coverage (GET only):** `/models`, `/plans`, `/me/plans`, `/plans/team`, `/plans/payg`, `/plans/models`, `/testimonials` (empty), `/me`, `/me/entitlements`, `/me/referrals`, `/me/credit-history`, `/billing/overview`, `/v1/credits`, `/usage/v2/summary`, `/organizations/mine`, `/pop-messages/active` (empty). An unmatched `GET` path — any endpoint not in that list — returns 404 in the mock (`resolveMock` returns `null`, the handler answers 404). Writes (checkout, top-up, promo claim, API-key create/revoke, session revoke, team/invite/join actions, model access requests) are **unsupported**: [`app/api/dev-mock/[...path]/route.ts`](<../../app/api/dev-mock/[...path]/route.ts>) exports `GET` only, so no write handler exists; this audit makes no claim about the status returned for unsupported methods (runtime behavior is covered by the separate runtime/accessibility verification work in [07-ACCESSIBILITY-AUDIT.md](./07-ACCESSIBILITY-AUDIT.md)). The route is gated by `isDevMockSessionEnabled()`.

**Demo boundary:** the isolated demo is a read-only, partial console showcase. Panels that call unmocked or mutating endpoints will show their own error/empty states. Outside these exact guards, production is unaffected even if public mock env vars are present (per source comments and the build-time constant).

## Source-level findings and observations

1. **Coverage:** 80 `page.tsx` templates exist (31 `(main)`, 16 `(app)`, 32 admin, 1 miniapp); 11 are dynamic. Exact filesystem cross-check passed (see below).
2. **Alias proliferation:** 24 config redirects plus 6 page-template aliases plus proxy-level `/studio/*` redirects and host rewrites. Details and exact destinations are in [04-PAGE-INVENTORY.md](./04-PAGE-INVENTORY.md#aliases-and-redirects). `/billing` and `/credits` are also real page templates solely to redirect, while `/pricing` and `/account` rely on config redirects.
3. **Brand review disclaimer is stale:** [`app/(main)/brand/layout.tsx`](<../../app/(main)/brand/layout.tsx>) tells visitors the brand rooms are not "linked from the site navigation or the sitemap yet", but [`lib/siteNav.ts`](../../lib/siteNav.ts) lists `/brand` under Resources, the footer links `/brand`, and the sitemap includes `/brand`, `/brand/typography`, `/brand/mascot`. This is an internal copy/state inconsistency observable in source.
4. **`/studio-login` indexability gap:** unlike `/sign-in`, `/sign-up`, `/cli-login` and `/vscode-login`, `/studio-login` is absent from the `robots.ts` disallow list and carries no page-level `noindex`; the `(main)` layout sets `robots.index = true`. It is not in the sitemap. Whether crawlers index it in practice was not checked.
5. **Docs runtime dependency and fallback asymmetry:** docs home, doc slugs, changelog, sitemap doc entries and `/api/version` read external GitHub content at runtime (5-minute cache, 15 s timeout). The bundled docs mirror is dated 2026-12-15. The English branch of `/api/docs-search` does not use the bundled fallback (returns 503 when the live snapshot is missing), while Khmer search and the docs UI's `searchFallback` do use it. This is a robustness difference, not a verified production failure.
6. **Client-side console gate:** `/dashboard` routes render behind a client `CustomerShell` check on a localStorage Rayu token, with no auto-redirect and no server `auth()` call in console pages. Protection of user data therefore rests on backend bearer-token enforcement; the route HTML/RSC shell itself is not server-gated. Source comments state this is deliberate so email/password Rayu users without a NextAuth cookie can use the console.
7. **Admin deployment assumptions:** admin routing depends on the `Host` header matching `admin.*` (proxy ignores `X-Forwarded-Host` by design) and on the reverse proxy passing `Host` through. On the public host outside local dev, `/admin*` is rewritten to `/404`. Local dev intentionally permits `/admin`.
8. **Demo is intentionally partial:** isolated preview fixtures cover only the GET endpoints listed above; unmocked GET reads return 404, and writes are unsupported because [`app/api/dev-mock/[...path]/route.ts`](<../../app/api/dev-mock/[...path]/route.ts>) exports `GET` only (no status is claimed for unsupported methods). This should not be mistaken for full console functionality.
9. **Docs/changelog failure semantics:** `/docs` and `/docs/[slug]` throw outside build phase when neither live nor bundled docs are available (handled by `docs/error.tsx`), `/changelog` throws when changelog is unavailable (handled by `changelog/error.tsx`), while `/models` catches catalog failure into an unavailable state and `/plans` relies on ISR last-good behavior in production.
10. **Instruction-file gap:** `AGENTS.md`/`README.md` reference `../../agent.md`, which does not exist in this workspace; no content was available to apply beyond `AGENTS.md` and the Next.js docs guide.

## Verification performed

- **Filesystem cross-check (Python):** inventory rows = **80**, filesystem `app/**/page.tsx` = **80**; missing = **0**, extra = **0**, duplicates = **0**; group counts `(main)` 31, `(app)` 16, `admin` 32, `miniapp` 1; dynamic templates = **11**.
- **Relative links:** all relative Markdown links in both documents resolved to existing files from `docs/audits/` (01: 61 links, 04: 102 links; 0 broken).
- **`git diff --check`:** clean (exit 0); whitespace check on the untracked docs (`git diff --no-index --check /dev/null <file>`) produced no warnings. Only `docs/audits/01-CURRENT-WEBSITE-AUDIT.md` and `docs/audits/04-PAGE-INVENTORY.md` were added by this task, alongside the pre-existing working-tree modifications to `next-env.d.ts` and `package-lock.json`.
- **Not run:** dev/production servers, builds, tests, typecheck, browser crawl, backend API calls, or external network checks. Runtime behavior remains unverified by design for this source-only audit.
