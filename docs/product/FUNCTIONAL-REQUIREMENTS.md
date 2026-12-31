# Functional Requirements

**Date:** 2026-12-31 · **Baseline:** `3e20b55` (`main`) · **Status:** authoritative functional preservation baseline — presentation-neutral.

**Companions:** [USER-JOURNEYS.md](./USER-JOURNEYS.md) · [PAGE-REQUIREMENTS.md](./PAGE-REQUIREMENTS.md) · Documentation index: [docs/README.md](../README.md)

**Evidence:** static source inspection summarized in the reference-only [01-CURRENT-WEBSITE-AUDIT.md](../audits/01-CURRENT-WEBSITE-AUDIT.md) and [04-PAGE-INVENTORY.md](../audits/04-PAGE-INVENTORY.md), checked against current source for roles, permissions and route guards. No runtime, browser, backend or payment verification was performed.

## 1. How to read this document

This file states **what the product must keep doing** — capabilities, access rules, data contracts, redirects and error states — independent of how pages look. A future redesign may replace any layout, section composition, color, typography, iconography, component structure or marketing wording; it must not remove or silently change the behavior below.

**Requirement language**

- **MUST** — preserve the observable behavior. Presentation is free.
- **MUST NOT** — current behavior explicitly forbids this.
- **MAY change** — presentation or implementation detail; not a functional contract.
- **NOT GUARANTEED** — absent from web source or owned by a backend/external service that this repository cannot verify.

**Guarantee classes used in brackets**

| Class | Meaning |
| --- | --- |
| `[SRC]` | Front-end behavior visible in this repository's source (routing, redirects, rendering, client gates, headers, states). |
| `[BE]` | Expected backend/auth/external contract. The frontend calls an endpoint and renders its result; success, authorization and ownership are **not verified by web source**. |
| `[DEMO]` | Local dev mock / isolated Vercel demo only. Partial, synthetic, read-only; never a production guarantee. |
| `[HIST]` | Historical or legacy continuity: redirects, retired docs, legacy aliases that must keep resolving where stated. |
| `[ABSENT]` | Explicitly not supported by current source. Do not promise it. |

**Design freedom (explicit):** existing visual composition is **not** a requirement. Future agents are free to substantially improve the design without copying current visuals, layouts or the draft design-system proposal; they are not free to drop functions, roles, journeys, redirects or error handling described here. See [§8](#8-design-freedom-and-non-requirements).

## 2. Roles and access model

| Role ID | Role | How source identifies it | Scope | Class |
| --- | --- | --- | --- | --- |
| R-GUEST | Public visitor | No session; public routes render identically for all visitors (tier-1 pages never call `auth()` server-side; identity resolves client-side) | All public `(main)` pages, installer endpoints, metadata routes, docs, legal, auth entry pages | `[SRC]` |
| R-GOOGLE | Google-authenticated identity | NextAuth session (Google OAuth, JWT stores `id_token`/refresh token) | Sign-in/up, device logins, Studio bridge, referral persistence across OAuth | `[SRC]`/`[BE]` |
| R-CUSTOMER | Signed-in Rayu customer | Rayu session object (`accessToken`, `refreshToken`, `expiresAt`, `user`) persisted in `localStorage['rayu_session']`; refreshed via `POST /cli/refresh`; gates on this token, never on NextAuth status | All 16 `/dashboard*` templates | `[SRC]` gate · `[BE]` data/authz |
| R-TEAM-ADMIN | Team (organization) admin | Team viewer `role === 'admin'` (backend-supplied) | Team management controls: members, allocations, top-ups, billing transfer, invites, join approvals | `[SRC]` UI · `[BE]` authz |
| R-TEAM-MEMBER | Team member | Organization membership returned by backend | View team, own membership; no admin controls | `[BE]` |
| R-INVITEE | Email invitee | Signed-in Rayu customer with invite token; backend requires signed-in email to match | Auto-accept invite; unauthenticated visitors go through Google first | `[SRC]` redirect · `[BE]` match |
| R-APPLICANT | Restricted-model applicant | Signed-in customer acting on `/dashboard/models/request/[modelCode]` | Accept policy, upload identity document, submit/cancel access request | `[SRC]` UI · `[BE]` review |
| R-ADMIN | Admin staff | Admin session in `localStorage`, validated against `/me`; non-admin roles rejected; per-route permission set supplied by backend | 31 protected `/admin*` templates on the admin host; nav filtered by permission | `[SRC]` gate · `[BE]` authz |
| R-SUPERADMIN | Super Admin | Role `superadmin`; can manage staff and transfer superadmin via Access Control (`admin_staff.manage`) | Access control, roles/permissions, staff, sessions | `[SRC]` UI · `[BE]` authz |
| R-TELEGRAM | Telegram Mini App user | `Telegram.WebApp.initData` forwarded as `x-telegram-init-data`; backend verifies launch credential | Single read-only `/miniapp` screen | `[SRC]` screen · `[BE]` verification |
| R-MACHINE | Crawler / machine client | Anonymous GET | `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, `/api/version`, `/healthz`, installer text endpoints | `[SRC]` |

**Access rules that must survive any redesign**

- **Client gates are UX only.** Console and admin gates live in the browser; real authorization and ownership **must** be enforced by backend endpoints. Web source cannot guarantee it (`[BE]`).
- **Console gate behavior:** while resolving the Rayu session show a loading/skeleton state; with no session show a sign-in surface linking to `/sign-in?next=<current path>` (it **must not** auto-redirect); on auth failure show an error surface. Never gate console access on NextAuth status (`[SRC]`).
- **Admin host separation:** on `admin.*` hosts, `proxy.ts` rewrites non-`/admin` paths into `/admin/*`, preserves cookies/headers and adds `X-Robots-Tag: noindex, nofollow`; on the public host outside local development `/admin*` is rewritten to `/404` with `no-store`. The proxy uses the `Host` header only, never `X-Forwarded-Host` (`[SRC]`).
- **Admin shell behavior:** validate the stored admin token against `/me` on load, refresh via `/cli/refresh`, reject non-admin roles, sign out ended sessions, revalidate permissions (throttled) mid-session; render only permitted navigation; guard each route with its required permission; `/admin` redirects to the first permitted section when `overview.view` is absent (`[SRC]`).
- **Invite vs join link:** an email invite token grants a seat only after acceptance and backend email match; a shared join link only submits a request that a team admin must approve (`[SRC]` UI · `[BE]` enforcement).

## 3. Guarantee classes and boundaries

| Boundary | What it covers | What must not be claimed |
| --- | --- | --- |
| Web source (`[SRC]`) | Routes, redirects, proxy pipeline, headers/cache tiers, robots/sitemap, client gates, rendered states, mock fixtures, all UI flows and endpoint calls | That any endpoint succeeds, that any payment completes, that production matches preview |
| Backend/external (`[BE]`) | Rayu auth and session mint/refresh, entitlements, credits, usage, payments (KHQR/card/promo), invoices/PDF, API keys, session revoke, referrals, teams/invites/join, model access, admin APIs/permissions/2FA, miniapp credential check, public facts, pop messages, testimonials, docs exchange, Google OAuth, GitHub docs tarball, payments rails, Telegram, VS Code Marketplace, GitHub Releases, external Studio | It is unverified here — every such flow requires its backend/external service to work |
| Demo (`[DEMO]`) | Local dev mock (`npm run dev:mock`, `NEXT_PUBLIC_RAYU_MOCK=1`, API/gateway at `/api/dev-mock`) and isolated Vercel preview (`VERCEL=1`, `VERCEL_ENV=preview`, branch `mock-preview`); fixed demo customer "Alex Morgan (Demo)"; GET fixtures: `/models`, `/plans`, `/me/plans`, `/plans/team`, `/plans/payg`, `/plans/models`, `/testimonials` (empty), `/me`, `/me/entitlements`, `/me/referrals`, `/me/credit-history`, `/billing/overview`, `/v1/credits`, `/usage/v2/summary`, `/organizations/mine`, `/pop-messages/active` (empty). Isolated demo redirects five login paths to `/dashboard`, returns null session, 404s other `/api/*`, and fails closed if promoted to production | Any write action (no write handler exists — checkout, top-up, promo claim, API-key create/revoke, session revoke, team/invite/join, model-access requests); any unlisted GET; full console functionality. Demo must never be presented as production behavior. |
| Historical (`[HIST]`) | Legacy aliases listed in [§4 FR-GEN-8](#4-global-functional-requirements) and the 24 config redirects; retired docs slugs; legacy installers; historical documents under external `documents-template` referenced only by audit 05 | Retired content is not a current feature; historical files are reference only, not requirements |
| Absent (`[ABSENT]`) | No profile editing endpoint in source (settings is display-only); no write/destructive action in `/miniapp`; no customer self-service refund UI (refund is an admin payments action); no server-side `auth()` on console pages; no database adapter for NextAuth in this repo; no guarantee of email delivery or 2FA delivery from web source | These must not be promised by a redesign; adding them is new product scope, not preservation |

## 4. Global functional requirements

| ID | Requirement | Class |
| --- | --- | --- |
| FR-GEN-1 | **Shared public chrome:** every public page (except bare-frame auth and docs surfaces) renders the shared header/footer from one navigation source: Product (`/product`, `/product/cli`, `/product/vscode`, `/product/desktop`, Studio → `/download#studio`), Plans (`/plans`, `/models`, credits docs; signed-in adds plan/credits/billing), Docs, Resources (`/faq`, `/about`, `/changelog`, `/brand`, `/social`, Telegram support); signed-in visitors get a Dashboard entry; footer carries legal pages, social links, GitHub, Marketplace, Studio, language switch. Destinations must remain reachable; visual arrangement is free. | `[SRC]` |
| FR-GEN-2 | **Theme and language:** dark theme is default, light theme supported, user choice persisted (`rayu-theme`) and applied before paint; English and Khmer are supported, preference persisted (`rayu-lang`); `<html lang="en">` with Khmer labels marked `lang="km"`; Khmer content exists on legal pages, FAQ entries, docs where a translation is available, changelog, privacy/terms/refund. | `[SRC]` |
| FR-GEN-3 | **Route families:** `(main)` 31 public templates; `(app)/dashboard` 16 templates gated by the Rayu session, `force-dynamic`, `robots: noindex`; `admin` 32 templates (1 public sign-in + 31 protected), noindex, admin host; `miniapp` 1 template, Telegram-gated, noindex, `force-dynamic`. All 80 remain mapped as in [PAGE-REQUIREMENTS.md](./PAGE-REQUIREMENTS.md). | `[SRC]` |
| FR-GEN-4 | **Request pipeline (`proxy.ts`):** reject request bodies over 64 KB (`413`); apply `allowWebsiteRequest` protection (`429` when denied); split admin/main by `Host`; admin host rewrite; main-host `/studio` and `/studio/*` 308 to `https://studio.rayucode.com` preserving path and query; public-host `/admin*` → `/404` outside local dev; tier-1 public paths bypass NextAuth (no session cookies); isolated demo branch; otherwise pass through NextAuth. | `[SRC]` |
| FR-GEN-5 | **Headers, CSP, frames, cache tiers:** HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP, report-only CSP; `X-Frame-Options: DENY` everywhere except `/miniapp`; every HTML route declares one cache tier — public (`public, max-age=0, s-maxage=300, stale-while-revalidate=86400, stale-if-error=86400`), private (`private, no-store, max-age=0`), console (`private, max-age=0, must-revalidate`); a test fails when a page has no tier. | `[SRC]` |
| FR-GEN-6 | **Indexability:** `robots.ts` allows `/` and disallows `/admin/`, `/api/`, `/billing/`, `/chatbot/`, `/cli-login/`, `/credits/`, `/dashboard/`, `/miniapp/`, `/sign-in/`, `/sign-up/`, `/vscode-login/`, and points to the sitemap; the sitemap lists canonical public pages plus docs slugs and model ids only; auth, admin, console, miniapp and `/chatbot` are noindex. | `[SRC]` |
| FR-GEN-7 | **Recovery surfaces:** public 404 reuses site navigation; docs and models have scoped not-found surfaces; docs and changelog have error boundaries; console has a loading boundary; console gate supplies loading, sign-in-required and auth-error states. | `[SRC]` |
| FR-GEN-8 | **Alias continuity (`[HIST]`):** keep the 24 permanent (308) config redirects, the 6 page-template aliases, proxy `/studio/*` redirect, admin host rewrite and public-host admin 404. Exact sources and destinations are in [PAGE-REQUIREMENTS.md §6](./PAGE-REQUIREMENTS.md#6-aliases-redirects-and-non-template-routes). | `[SRC]`/`[HIST]` |
| FR-GEN-9 | **Support chat:** `/chatbot` full-page chat and the floating site widget share one conversation state; `POST /api/support-chat` is anonymous, docs-grounded, streams NDJSON, checks origin, applies per-IP and global quotas and uses a server-held gateway key; missing key/docs yields a not-configured/error response; the chat links to docs. | `[SRC]`/`[BE]` |
| FR-GEN-10 | **Public content degradation:** home server-loads plans/models/testimonials with timeouts and falls back to built-in defaults when live data is missing; `publicFacts` uses a 5 s timeout and, in production outside build, throws on a missing live fact so the last good ISR page is kept; `/models` catches catalog failure into an unavailable state; `/plans` relies on ISR last-good behavior; `/docs` and `/changelog` throw in non-build when unavailable (caught by their error boundaries) provided the bundled docs mirror is also missing. | `[SRC]` |
| FR-GEN-11 | **Pop announcements and public facts:** admin-authored pop messages target audiences/products and are fetched client-side (`/pop-messages/active`); FAQ/about/plans/home consume live public facts through the shared `publicFacts` helper. | `[SRC]`/`[BE]` |
| FR-GEN-12 | **No dead-end recovery:** every failed page-level load in public content either shows an error/unavailable state, a fallback mirror, or an error boundary with navigation out; no route may render a blank frame without recovery. | `[SRC]` |

## 5. Domain functional requirements

### 5.1 Public discovery and content — FR-PUB

| ID | Requirement | Class |
| --- | --- | --- |
| FR-PUB-1 | **Home `/`:** landing that lets visitors reach `/download`, `/product`, `/plans`, `/models`, `/docs`; server-loads public plans/models/testimonials with defaults fallback; emits organization/website JSON-LD. | `[SRC]`/`[BE]` |
| FR-PUB-2 | **Product family:** `/product` presents CLI, VS Code, Desktop and Studio and links to each; `/product/cli` exposes capabilities, workflow, models, install CTA (`/download#cli`, docs, `/models`); `/product/desktop` gates its download CTA on catalog availability (`/download#desktop` when verified, else `/download`) and links sibling products/Studio; `/product/vscode` exposes the `vscode:extension/RayuCode.rayucode` URI, Marketplace link, docs and product links. | `[SRC]` |
| FR-PUB-3 | **Download hub `/download`:** offers CLI (v3 and legacy channels), Desktop, VS Code and Studio; detects OS; shows a copyable install command and guided terminal walkthrough; supports deep links `#cli`, `#desktop`, `#vscode`, `#studio` (plus legacy aliases); links installer scripts, GitHub Releases, Marketplace/VS Code URI and `https://studio.rayucode.com`. Installer text endpoints `/install`, `/desktop`, `/desktop.sh`, `/desktop.ps1` and static `install*.{sh,ps1}` remain served. | `[SRC]`/`[BE]` |
| FR-PUB-4 | **Models catalog `/models`:** renders the public hosted-model catalog (cached, revalidated every 300 s) with rates, context and capabilities; signed-in visitors get All / My models / Restricted views from `/me/entitlements`; search, pricing/API examples and detail links are available; catalog failure shows an unavailable state. | `[SRC]`/`[BE]` |
| FR-PUB-5 | **Model detail `/models/[modelCode]`:** dynamic detail with rates, context, capabilities, API example and JSON-LD; copy model id/commands; links to docs/catalog; unknown id renders the branded model 404 (`dynamicParams=true`). | `[SRC]`/`[BE]` |
| FR-PUB-6 | **FAQ `/faq`:** answers sourced from live public facts plus Khmer entries, FAQ JSON-LD, links to docs and Telegram support. | `[SRC]`/`[BE]` |
| FR-PUB-7 | **About `/about`:** vision, mission, values, road moments and community feedback with testimonial fallback. | `[SRC]` |
| FR-PUB-8 | **Social `/social`:** directory of external channels grouped into release alerts and community (Telegram, X, TikTok, LinkedIn, Facebook). | `[SRC]` |
| FR-PUB-9 | **Changelog `/changelog`:** release notes parsed from the docs source, Khmer map, GitHub fallback notice, `revalidate=300`, error boundary, link to open changelog on GitHub. | `[SRC]`/`[BE]` |
| FR-PUB-10 | **Brand review rooms:** `/brand`, `/brand/mascot`, `/brand/typography` are public review rooms with cross-navigation; `/brand/typography` keeps its live proof/specimen controls. They are reference rooms, not part of the core product journey. | `[SRC]` |
| FR-PUB-11 | **Concept preview `/concept`:** internal Blue Aurora preview, noindex, not in sitemap; reads plans/testimonials. It is not a public marketing contract and may be retired by its owner, but must never become indexed. | `[SRC]` |
| FR-PUB-12 | **Legal pages:** `/privacy` (effective 13 Nov 2026), `/refund-policy` (effective 13 Nov 2026) and `/terms` (local `lib/terms` source) render EN and KM with section navigation/jump links. | `[SRC]` |

### 5.2 Pricing and checkout — FR-PAY

| ID | Requirement | Class |
| --- | --- | --- |
| FR-PAY-1 | **Public pricing `/plans`:** server-render public plans (`revalidate=300`) then refresh for the signed-in visitor and reveal private plans; support billing-interval switching, plan comparison from live plan limits, and deep links `?plan=&interval=` (one-shot checkout intent that survives sign-in) and `?promo=` (remembered for checkout); team tiers point to `/dashboard/team/new`. | `[SRC]`/`[BE]` |
| FR-PAY-2 | **Checkout:** in-page checkout modal; guests get a sign-in prompt that resumes checkout after authentication; signed-in users pay via `POST /payments/khqr` (ABA KHQR) or enabled card rails through the same endpoint, preview and claim `$0` promos via `/payments/promo/claim`, and poll `/payments/:id/status` for status. | `[SRC]`/`[BE]` |
| FR-PAY-3 | **Payment boundary:** all prices, limits, enabled rails and payment status come from the backend; no payment path is guaranteed by web source or executed in audits. | `[BE]` |

### 5.3 Documentation and changelog pipeline — FR-DOC

| ID | Requirement | Class |
| --- | --- | --- |
| FR-DOC-1 | **Docs home `/docs` and article `/docs/[slug]`:** ISR (`revalidate=300`) over a docs snapshot fetched from the configured GitHub tarball (environment-overridable repo/ref/URL; 5-min TTL, 15 s timeout, 25 MB cap) with a bundled dated mirror fallback; provides sidebar/nav, search, headings/TOC, pager, copy-page and chapter flows; Khmer content renders where available; unknown slug renders the docs 404. | `[SRC]`/`[BE]` |
| FR-DOC-2 | **Docs search `/api/docs-search`:** English search uses the live snapshot and answers `503 docs_unavailable` without it; Khmer search builds from the docs state including the bundled mirror; the docs UI receives `searchFallback` while the local mirror is in use. | `[SRC]`/`[BE]` |
| FR-DOC-3 | **Docs revalidate `POST /api/docs-revalidate`:** bearer-authenticated by `DOCS_REVALIDATE_SECRET` (`503` if unset, `401` if unauthorized); clears the snapshot cache and revalidates `/docs`, `/changelog`, `/sitemap.xml` and `/`. | `[SRC]` |
| FR-DOC-4 | **Version `/api/version`:** returns the latest changelog version with `v3.0.0` fallback. | `[SRC]`/`[BE]` |
| FR-DOC-5 | **Docs/model slugs:** concrete doc slugs and live model ids are not enumerable from this repository; sitemap entries for them derive from the runtime snapshot/catalog. | `[SRC]` |

### 5.4 Authentication and sign-in bridges — FR-AUTH

| ID | Requirement | Class |
| --- | --- | --- |
| FR-AUTH-1 | **Web sign-in `/sign-in`:** Google OAuth sign-in; optional `?ref` referral preview via `/referrals/preview/:code`; referral persists across OAuth; only safe same-site `?next` is honored; exchanges the Google id token at `POST /auth/oauth/google` (with referral code) to mint the Rayu session; link to sign-up; success goes to `next` or `/dashboard`. | `[SRC]`/`[BE]` |
| FR-AUTH-2 | **Web sign-up `/sign-up`:** Google OAuth sign-up plus optional referral-code field (debounced preview, persisted across OAuth), same session exchange, link to sign-in. | `[SRC]`/`[BE]` |
| FR-AUTH-3 | **Session lifecycle:** persist the Rayu session in `localStorage['rayu_session']`; refresh with `POST /cli/refresh`; sign out when refresh fails; logout clears the NextAuth cookie and Rayu session and returns to the marketing site. | `[SRC]`/`[BE]` |
| FR-AUTH-4 | **Console gate:** single shared session; loading state → "Sign in to continue" linking to `/sign-in?next=<path>` for `/dashboard` paths, or an auth-error surface; never auto-redirect; never gate on NextAuth status. | `[SRC]` |
| FR-AUTH-5 | **CLI/Desktop device login `/cli-login`:** accepts `?port&state[&client]` where client is `cli`, `vscode` or `desktop`; Google sign-in; exchanges at `/{client}/exchange`; returns the one-time code to `http://127.0.0.1:<port>/callback`; handles retry/re-auth states. | `[SRC]`/`[BE]` |
| FR-AUTH-6 | **VS Code device login `/vscode-login`:** validates parameters; exchanges at `/vscode/exchange`; opens the hardcoded `vscode://rayu-dev.rayucode/auth` deep link with a manual-open fallback button; never accepts a query-controlled redirect target. | `[SRC]`/`[BE]` |
| FR-AUTH-7 | **Studio OAuth bridge `/studio-login`:** requires an authenticated NextAuth session; validates `state` format and an allow-listed `redirect_uri` (`STUDIO_ALLOWED_REDIRECT_URIS` or defaults `https://studio.rayucode.com/auth/callback`, `rayustudio://auth`); `POST /api/studio-login` calls backend `/studio/exchange` and redirects to the allowed URI with only a one-time code. Invalid state/redirect must be rejected without redirecting. | `[SRC]`/`[BE]` |
| FR-AUTH-8 | **Auth indexability:** `/sign-in`, `/sign-up`, `/cli-login`, `/vscode-login` are disallowed by robots and noindex; auth pages are private (tier 2) and not in the sitemap; `/studio-login` is not in the sitemap and must not be indexed. | `[SRC]` |

### 5.5 Customer console — FR-CON

All routes are under the console shell/gate (R-CUSTOMER).

| ID | Requirement | Class |
| --- | --- | --- |
| FR-CON-1 | **Overview `/dashboard`:** shows plan, credit meter, extra credits, quick actions, recent credit history and a credit-pacing switch; reads `/me/entitlements`, `/billing/overview`, gateway `/v1/credits`, `/usage/v2/summary`, `/me/credit-history`, `/me/referrals`; links to usage, credits, plan, referrals and API keys. | `[SRC]`/`[BE]` |
| FR-CON-2 | **Usage `/dashboard/usage`:** requests, model routing and credit spend across CLI, Studio and API keys, with filters/charts. | `[SRC]`/`[BE]` |
| FR-CON-3 | **Credits `/dashboard/credits`:** balance, ledger, PAYG history and top-up with KHQR or card: quote `/payments/topup/quote`, top up via `/payments/topup-khqr` or `payWithCard`, poll `/payments/:id/status`. | `[SRC]`/`[BE]` |
| FR-CON-4 | **Plan `/dashboard/plan`:** loads `/plans`, `/payments/mine`, `/me/entitlements`; upgrade/change/cancel/reactivate, KHQR/card payment, promo claim, invoices/PDF and billing overview mutations; polls payment status. | `[SRC]`/`[BE]` |
| FR-CON-5 | **Invoice detail `/dashboard/invoices/[id]`:** validates numeric id; view invoice and download PDF; ownership enforced by API; back to `/dashboard/plan`; invalid id or API 404 renders an error state. | `[SRC]`/`[BE]` |
| FR-CON-6 | **API keys `/dashboard/api-keys`:** list, create and revoke keys via `/me/api-keys`; link to `/docs/15-api-keys`; team feature notice. | `[SRC]`/`[BE]` |
| FR-CON-7 | **Signed-in apps `/dashboard/apps`:** list devices/sessions from `GET /me/sessions` and revoke one via `DELETE /me/sessions/:id` after confirmation. | `[SRC]`/`[BE]` |
| FR-CON-8 | **Referrals `/dashboard/referrals`:** code/link, invited users, stats, assigned promo codes and share links from `GET /me/referrals`; copy/share actions; referral claim is reachable from the dashboard. | `[SRC]`/`[BE]` |
| FR-CON-9 | **Settings `/dashboard/settings`:** display-only profile, current plan and session location; **no profile editing** (`[ABSENT]`); confirmed sign-out. | `[SRC]`/`[ABSENT]` |
| FR-CON-10 | **Legacy models route `/dashboard/models`:** once a token exists, client-replace to `/models`; also offers a manual "Continue to models" link. | `[SRC]`/`[HIST]` |
| FR-CON-11 | **Restricted model access `/dashboard/models/request/[modelCode]`:** reads `GET /me/model-access/:code`; accepts policy, uploads an identity document, submits/cancels a request (`/request`, `/cancel-request`); shows access status, plan-unlock hints and API error states. | `[SRC]`/`[BE]` |

### 5.6 Teams (customer side) — FR-TEAM

| ID | Requirement | Class |
| --- | --- | --- |
| FR-TEAM-1 | **Team landing `/dashboard/team`:** lists memberships (0 or 1) from `GET /organizations/mine`; shows create-team CTA and benefits; opens the team or `/dashboard/team/new`. | `[SRC]`/`[BE]` |
| FR-TEAM-2 | **Create team `/dashboard/team/new`:** free owner-funded team or paid team plan via `?plan=`; validates slug and SSO domain; either creates the org via `/organizations`, or pays first via `/payments/team-plan` (KHQR/card) and claims/seeds it; returns to the team. | `[SRC]`/`[BE]` |
| FR-TEAM-3 | **Team management `/dashboard/team/[slug]`:** shows org/team state; members, credit allocation, top-ups, team plan/billing transfer and invite/join links; admin-only controls are gated on team viewer `role === 'admin'` (backend enforces); API errors show an error state. | `[SRC]`/`[BE]` |
| FR-TEAM-4 | **Accept email invite `/dashboard/team/[slug]/invite/[token]`:** auto-accepts via `POST /organizations/invites/:token/accept`; token is the authorization but the backend requires the signed-in email to match; unauthenticated visitors go through Google first; redirects to the team page; failure shows the backend message. | `[SRC]`/`[BE]` |
| FR-TEAM-5 | **Join request `/dashboard/team/[slug]/join/[token]`:** previews via `GET /organizations/join/:token`; sends a request, withdraws/cancels it and waits for admin approval; **never grants a seat directly**; handles invalid link and existing-member states. | `[SRC]`/`[BE]` |
| FR-TEAM-6 | **Admin teams oversight:** `/admin/organizations` (search, pagination, members/plan summary) and `/admin/organizations/[id]` (members, invites, plan override, credits, lifecycle actions) under `organizations.view` plus `organizations.manage` / `credits.manage` / `plans.view` as applicable. | `[SRC]`/`[BE]` |

### 5.7 Admin console — FR-ADM

| ID | Requirement | Class |
| --- | --- | --- |
| FR-ADM-1 | **Admin sign-in `/admin/sign-in`:** public on the admin domain; email/password via `POST /admin-login`; Telegram 2FA challenge via `/admin-login/verify`; first-login Telegram 2FA setup wizard via `/admin-login/2fa/setup-status` and `/admin-login/2fa/confirm-setup` (deep link/QR + pairing code); stores the admin session in `localStorage`. | `[SRC]`/`[BE]` |
| FR-ADM-2 | **Admin shell and provider:** validate stored token against `/me`, refresh via `/cli/refresh`, reject non-admin roles, sign out ended sessions, revalidate permissions (throttled once per 5 s); render only permitted nav items; wrap each route in a permission guard; redirect `/admin` to the first permitted section when `overview.view` is absent. | `[SRC]`/`[BE]` |
| FR-ADM-3 | **Permissioned sections:** each protected route requires its permission — overview (`overview.view`), analytics (`analytics.view`), model analytics (`model_analytics.view`), users (`users.view`, plus `users.export`, `users.delete` for those actions), organizations (`organizations.view`, `organizations.manage`), plans (`plans.view`, `plans.edit`), billing (`billing.view`, plus `credits.manage`, `billing.authority.manage`), invoices/invoice settings (`invoices.view`; edit `plans.edit`), promo codes (`promo.view`, `promo.edit`), referrals (`referrals.view`, `referrals.edit`), payments (`payments.view`, refunds `refunds.manage`), providers (`providers.view`, `providers.edit`), models (`models.view`, `models.edit`), model policies (`model_policies.view`, `model_policies.manage`), access requests (`model_access_requests.view`, `.review`), media/audio (`media.view`, `media.edit`), studio (`studio.view`), testimonials (`testimonials.view`, `testimonials.edit`), pop messages (`pop_messages.view`, `pop_messages.edit`), feedback (`feedback.view`), access control (`admin_staff.manage`), login logs (`admin_login_logs.view`), audit (`audit.view`). Unpermitted routes must not expose data or navigation; backend must enforce. | `[SRC]`/`[BE]` |
| FR-ADM-4 | **Observability:** `/admin` overview (analytics/stats cards, signup/active/revenue charts, recent users), `/admin/analytics` (7/30/90-day ranges, refresh), `/admin/model-analytics` (overview, daily cost, forecast/stock, users/credits, spend/cache, provider budgets, pricing check, date/cohort filters), `/admin/audit` (action group, actor, date filters, pagination), `/admin/login-logs` (stats, filters, pagination), `/admin/feedback` (type filter, pagination). | `[SRC]`/`[BE]` |
| FR-ADM-5 | **User management:** `/admin/users` search/filter/paginate, status actions, bulk status, CSV export, delete with confirmation; `/admin/users/[id]` tabs for billing, credits, payments, activity, audit, model access, organizations and plan override, each gated by its tab/edit permission. | `[SRC]`/`[BE]` |
| FR-ADM-6 | **Plans and credits:** `/admin/plans` unified plan/credit console — create/clone/reorder/retire plans, billing cycles, inheritance, model access, credit projection and settings, plan preview; `/admin/credit-settings` and `/admin/team-plans` redirect to it under `plans.view`. | `[SRC]`/`[BE]` |
| FR-ADM-7 | **Billing operations and money documents:** `/admin/billing` engine limits, reconciliation report, stuck payment events, manual adjustment (view `billing.view`; actions check `credits.manage`/`billing.authority.manage`); `/admin/invoice-settings` edits the 7 seller invoice identity fields (`GET`/`PATCH /admin/invoice-settings`); `/admin/invoices` list with status/kind filters, pagination and receipt links; `/admin/invoices/[id]` detail with buyer/seller blocks and receipt; `/admin/payments` list, receipts and refund dialog (`refunds.manage`). | `[SRC]`/`[BE]` |
| FR-ADM-8 | **Catalog and providers:** `/admin/providers` keys, health, model lists, provider tests (view/edit); `/admin/models` all hosted models edit/delete/reorder, routes, credit settings; `/admin/model-order` reorder hosted models and subagent-tier badges; `/admin/model-policies` policy documents CRUD, risk levels, versions; `/admin/media` image/video/OCR catalogs and pricing CRUD; `/admin/audio` TTS/STT catalog management and provider tests. Edits require `*.edit`/`media.edit`/`model_policies.manage`. | `[SRC]`/`[BE]` |
| FR-ADM-9 | **Restricted-model access review:** `/admin/model-access-requests` lists requests; `model_access_requests.review` can view identity documents, approve (with expiry) or reject; document read/purge requires its permission. | `[SRC]`/`[BE]` |
| FR-ADM-10 | **Marketing/ops content:** `/admin/promo-codes` CRUD + pause/resume; `/admin/referrals` program settings (rewards, plan rewards) and activity list; `/admin/testimonials` landing testimonials CRUD (quote, author, rating, order, active); `/admin/pop-messages` announcement CRUD with audience/product targeting, preview and recipients; `/admin/studio` Studio management (overview, connections, projects, deployments, providers, remove actions). | `[SRC]`/`[BE]` |
| FR-ADM-11 | **Access control:** `/admin/access-control` manages roles/permissions, admin staff, active sessions, promote/demote and transfer superadmin (`admin_staff.manage`), with confirmation dialogs. | `[SRC]`/`[BE]` |
| FR-ADM-12 | **Admin boundaries:** all admin actions depend on backend endpoints and permission checks; 2FA delivery is backend-owned; admin domain routing requires the reverse proxy to pass `Host`; admin surfaces are noindex. | `[BE]`/`[SRC]` |

### 5.8 Telegram Mini App — FR-MIN

| ID | Requirement | Class |
| --- | --- | --- |
| FR-MIN-1 | **`/miniapp`:** loads Telegram's web app script; reads `Telegram.WebApp.initData` and sends it as `x-telegram-init-data` to `GET /miniapp/overview`; renders devices plus open `rayu-cli` sessions (online state, session title/cwd, attached "Driving this chat" flag, stale-snapshot message); mirrors host light/dark scheme; distinguishes not-opened-from-Telegram, load-error-with-retry and ready states; has **no write or destructive actions** (the bot remains the action channel); noindex, `force-dynamic`, frame embedding allowed. | `[SRC]`/`[BE]` |

### 5.9 Platform, metadata and machine routes — FR-PLAT

| ID | Requirement | Class |
| --- | --- | --- |
| FR-PLAT-1 | **Metadata and machine endpoints:** `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, `/api/version`, `/healthz` (`{status:"ok",service:"rayu-web"}` with `no-store`), NextAuth `/api/auth/[...nextauth]` (GET/POST), installer text endpoints and `/api/dev-mock/[...path]` (GET-only, guarded) keep their contracts. | `[SRC]` |
| FR-PLAT-2 | **Demo isolation fails closed:** mock flags compile to constants; isolated preview rejects production environment; `/api/dev-mock` answers 404 unless the dev/isolation guard passes; outside those guards production is unaffected by mock env vars. | `[SRC]`/`[DEMO]` |

## 6. Error and edge-state contract

| Condition | Required behavior | Class |
| --- | --- | --- |
| Unknown public route | Public 404 with site navigation | `[SRC]` |
| Unknown docs slug | Docs-scoped 404 | `[SRC]` |
| Unknown model id | Branded model 404 (`dynamicParams=true`) | `[SRC]` |
| Invalid/unknown invoice id | Error state; API 404 → error | `[SRC]` |
| Team slug API failure | Error state | `[SRC]`/`[BE]` |
| Invalid invite/join token | Failed / invalid-link error state with backend message where available | `[SRC]`/`[BE]` |
| Admin detail not found | Loading / 404 / error frame | `[SRC]` |
| Console without session | Sign-in-required surface linking to `/sign-in?next=<path>`; no auto-redirect | `[SRC]` |
| Console auth failure | Auth-error surface | `[SRC]` |
| Docs or changelog unavailable | Bundled mirror first; if neither live nor mirror exists, throw outside build → section error boundary | `[SRC]` |
| Docs search (EN) without live snapshot | `503 docs_unavailable` | `[SRC]` |
| Docs revalidate without secret / bad auth | `503` / `401` | `[SRC]` |
| Models catalog failure | Unavailable state | `[SRC]` |
| Live public fact missing | Production outside build throws to keep last-good ISR; home falls back to built-in defaults when its live data is missing | `[SRC]`/`[BE]` |
| Support chat not configured | `not_configured` / error response, no crash | `[SRC]` |
| Payment mutating call in demo/mock | Unsupported writes surface their own error/empty state; no status is claimed for unsupported methods | `[DEMO]` |
| Request body over 64 KB / blocked client | `413` / `429` | `[SRC]` |
| Device login bad params or expired state | Retry / re-auth states; never redirect to an unvalidated target | `[SRC]` |
| Studio login invalid `state` or disallowed `redirect_uri` | Rejected without redirect | `[SRC]` |
| Miniapp outside Telegram / load failure | Explanation state / error with retry | `[SRC]` |
| Admin missing a route permission | Route denied / nav hidden; `/admin` redirects to first permitted section if `overview.view` absent | `[SRC]` |
| Admin session ended or refresh fails | Sign out of admin session | `[SRC]` |
| Unauthenticated email invite or join link | Google sign-in first, then return to the flow | `[SRC]` |
| Guest attempts checkout | Sign-in prompt; intent persists and resumes after auth | `[SRC]` |

## 7. Preservation tests (behavioral acceptance)

These are presentation-independent checks a redesign must still pass. They are functional checks, **not** visual or DOM snapshots.

| ID | Preservation test |
| --- | --- |
| P-01 | All 80 `app/**/page.tsx` templates in [PAGE-REQUIREMENTS.md](./PAGE-REQUIREMENTS.md) exist and are mapped exactly once; group counts remain 31 / 16 / 32 / 1; 11 dynamic templates remain dynamic. |
| P-02 | Every redirect in [PAGE-REQUIREMENTS.md §6](./PAGE-REQUIREMENTS.md#6-aliases-redirects-and-non-template-routes) returns its stated 308/server-redirect/client-replace destination, preserving query where stated; `/studio/*` 308s to Studio preserving path/query. |
| P-03 | Public routes render without a session; console routes show the sign-in-required surface (not a redirect) without a Rayu session; admin routes on the public host are hidden as 404 outside local dev; admin host paths rewrite to `/admin/*`. |
| P-04 | Auth journeys call the stated endpoints: `/auth/oauth/google` with referral code and safe `next`; `/{client}/exchange` to `127.0.0.1:<port>/callback`; `/vscode/exchange` + hardcoded deep link; `/api/studio-login` with allow-listed redirect; logout clears both NextAuth and Rayu session. |
| P-05 | Pricing journey: `?plan=&interval=` survives sign-in and resumes checkout; guest gets sign-in prompt; promo preview/claim; KHQR/card payment call and `/payments/:id/status` polling exist; team tiers reach `/dashboard/team/new`. |
| P-06 | Console capabilities each remain reachable with their operations: dashboard pacing, usage, credits top-up + ledger, plan management, invoice detail/PDF, API keys create/revoke, session list/revoke, referrals share, settings display-only + sign-out, team create/manage/invite/join, model-access request lifecycle. |
| P-07 | Team rules: join link only requests (no seat grant); invite acceptance requires signed-in email match (backend); admin-only controls hidden for non-admin viewers; `/dashboard/models` client-replaces to `/models`. |
| P-08 | Admin journey: sign-in handles 2FA challenge and first-login setup; permission-filtered nav and per-route guard; missing `overview.view` redirects to first permitted section; all 31 protected sections retain their listed operations and destinations; admin aliases redirect to `/admin/plans`. |
| P-09 | Docs/changelog: live snapshot with bundled mirror fallback; unknown slug → docs 404; EN search returns `503` when no live snapshot; search fallback while mirror in use; revalidate auth (`503`/`401`) and revalidation targets; `api/version` fallback. |
| P-10 | Degradation and errors: every condition in [§6](#6-error-and-edge-state-contract) renders its stated state; no blank frames; recovery paths exist. |
| P-11 | Platform: robots disallow list and sitemap contents; security headers; `X-Frame-Options: DENY` except `/miniapp`; cache tier per page and public/private/console headers; `/healthz`, `/llms*`, installer endpoints, proxy 413/429 intact. |
| P-12 | Demo isolation: mock fixtures remain GET-only and fail closed; writes and unlisted reads do not appear to succeed; no mock behavior leaks into production; demo mode is never documented as production capability. |

## 8. Design freedom and non-requirements

The following are **explicitly not functional requirements** and may be replaced wholesale:

- Page composition, section order, grid, spacing, imagery, illustration, iconography, motion, hero style, card layout and component anatomy.
- Color palette, exact tokens, gradients, typography choices and scale, shadows, radii — including everything in the draft [design-system proposal](../design-system/PROPOSAL.md) and audit observations. Those documents are reference only.
- Current CSS architecture, class names, shared component boundaries, DOM structure and screenshot appearance.
- Marketing wording and tone, provided factual claims (prices, model availability, legal text, dates) remain accurate and sourced from the same live/public-facts or legal sources.
- The current visual identity may be substantially improved or replaced by future agents; do **not** require copying current visuals or AI-generated layout artifacts. Brand spelling is **RayuCode** (one word) and brand fonts/wordmark rules follow the owner's direction, not this document.

## 9. Backend and external boundary summary

**Web source guarantees:** route existence, redirect map, proxy pipeline, headers/cache tiers, robots/sitemap, client-side gates and permission UI, render states/error boundaries, docs fallback rendering, mock fixtures and demo isolation.

**Expected from backend/external, unverified here:** Rayu auth exchanges and refresh, NextAuth Google flow, payment creation/status/cards/promos, entitlements and private plans, credits/usage/ledger, invoices and PDFs, API keys, session revoke, referrals, organizations/members/invites/join, model access review, all admin endpoints and 2FA, Telegram initData verification, docs GitHub snapshot and changelog, public facts/testimonials/pop messages, support-chat gateway, Studio hand-back, installers' own behavior and third-party download hosts.

**Demo-only:** fixed demo customer, GET fixtures listed in [§3](#3-guarantee-classes-and-boundaries), read-only partial console showcase. **Historical:** legacy redirects, retired docs slugs, legacy installers. **Absent:** profile editing, miniapp writes, customer self-service refund, server-side console authorization, email/2FA delivery from this repo.
