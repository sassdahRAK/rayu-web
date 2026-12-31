# Page Requirements

**Date:** 2026-12-31 · **Baseline:** `3e20b55` (`main`) · **Status:** authoritative page map for functional preservation, presentation-neutral.

**Companions:** [FUNCTIONAL-REQUIREMENTS.md](./FUNCTIONAL-REQUIREMENTS.md) · [USER-JOURNEYS.md](./USER-JOURNEYS.md) · Documentation index: [docs/README.md](../README.md)

**Evidence:** reference-only [04-PAGE-INVENTORY.md](../audits/04-PAGE-INVENTORY.md) and [01-CURRENT-WEBSITE-AUDIT.md](../audits/01-CURRENT-WEBSITE-AUDIT.md), cross-checked against `app/**/page.tsx` (80 templates) and current source for roles/permissions. Static source inspection only; no route is claimed reachable in production and no backend call is claimed to succeed. Classes: `[SRC]`, `[BE]`, `[DEMO]`, `[HIST]`, `[ABSENT]` — as defined in [FUNCTIONAL-REQUIREMENTS.md §1](./FUNCTIONAL-REQUIREMENTS.md#1-how-to-read-this-document).

**Presentation freedom:** each brief states a template's access, functional responsibility, data/actions and required states. Visual composition, section order, layout, wording, styling and component structure are **not** requirements and may be substantially redesigned. Routes and redirects listed here must remain available with their functional responsibilities.

## 1. Summary and reading guide

| Group | Templates | Access | Indexability |
| --- | --- | --- | --- |
| `app/(main)` public site, docs and auth | 31 | Public; auth pages drive NextAuth Google flow | Canonical public pages indexable; auth/redirect/bot pages excluded per below |
| `app/(app)/dashboard` signed-in console | 16 | Rayu session client gate (`CustomerShell`); backend enforces ownership | `robots: noindex`, `force-dynamic` |
| `app/admin` staff console | 32 (31 protected + 1 sign-in) | Admin host + admin local session + per-route permission; backend enforces | `noindex`, `X-Robots-Tag: noindex, nofollow` on admin host |
| `app/miniapp` Telegram webview | 1 | Telegram `initData` forwarded as `x-telegram-init-data`; backend verifies | `noindex`, `force-dynamic` |
| **Total** | **80 templates** | | 11 dynamic templates |

- **Dynamic templates (11):** `/billing/invoices/[id]`, `/docs/[slug]`, `/models/[modelCode]`, `/dashboard/invoices/[id]`, `/dashboard/models/request/[modelCode]`, `/dashboard/team/[slug]`, `/dashboard/team/[slug]/invite/[token]`, `/dashboard/team/[slug]/join/[token]`, `/admin/invoices/[id]`, `/admin/organizations/[id]`, `/admin/users/[id]`.
- **Status labels** (sitemap-listed, indexable, noindex, protected, alias) come from routing, metadata/robots, sitemap, guards and redirects in source. A file existing is not evidence of production availability.
- **Guarantee boundary:** console/admin/miniapp gates are client-side or header-based UX; every listed data call depends on backend endpoints and permissions (`[BE]`). Demo mode is a read-only partial showcase (`[DEMO]`) — see [FUNCTIONAL-REQUIREMENTS.md §3](./FUNCTIONAL-REQUIREMENTS.md#3-guarantee-classes-and-boundaries).
- **Console global rule:** every `/dashboard*` template sits under `app/(app)/layout.tsx` (`force-dynamic`, `robots: noindex`, console cache tier) and the single `CustomerShell` gate: loading skeleton → sign-in-required surface linking to `/sign-in?next=<path>` (no auto-redirect) → or auth-error surface. Per-row "States" list page-specific states beyond this gate.
- **Admin global rule:** every protected `/admin*` template sits under `AdminProvider` + `AdminShell`: token validated against `/me`, role/permission check via route guard, nav filtered by permission; backend still enforces. `/admin/sign-in` is the only unprotected admin template.

## 2. `(main)` — public site, docs and auth (31 templates)

### 2.1 Home, product family and install (6)

| Route · source | Access / status | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/` · [page.tsx](<../../app/(main)/page.tsx>) | Public · indexable · sitemap | Landing that routes visitors to download, product, plans, models and docs; frames the product offer with live models/plans, testimonials and FAQ; JSON-LD | CTAs and nav to `/download`, `/product`, `/plans`, `/models`, `/docs`; theme/language controls; support widget | Server-loads plans/models/testimonials with timeouts and falls back to built-in defaults when live data is missing | `[SRC]`/`[BE]` |
| `/product` · [page.tsx](<../../app/(main)/product/page.tsx>) | Public · indexable · sitemap | Product-family overview for CLI, VS Code, Desktop and Studio | Links to each product page and `/download` | — | `[SRC]` |
| `/product/cli` · [page.tsx](<../../app/(main)/product/cli/page.tsx>) | Public · indexable · sitemap | CLI product page: capabilities, workflow, models, install CTA | `/download#cli`, docs links, `/models` | — | `[SRC]` |
| `/product/desktop` · [page.tsx](<../../app/(main)/product/desktop/page.tsx>) | Public · indexable · sitemap | Desktop product page: bundled engine and workspace features; availability-gated download CTA | CTA → `/download#desktop` when catalog verified, else `/download`; docs, sibling products, Studio | Availability gate when catalog cannot be verified | `[SRC]`/`[BE]` |
| `/product/vscode` · [page.tsx](<../../app/(main)/product/vscode/page.tsx>) | Public · indexable · sitemap | VS Code extension product page: features and install routes | `vscode:extension/RayuCode.rayucode` URI, Marketplace link, docs, product links | — | `[SRC]` |
| `/download` · [page.tsx](<../../app/(main)/download/page.tsx>) | Public · indexable · sitemap | Install hub for CLI (v3/legacy), Desktop, VS Code and Studio | OS detection; copyable install command; guided terminal walkthrough; deep links `#cli`/`#desktop`/`#vscode`/`#studio` plus legacy aliases; installer script, GitHub Releases, Marketplace/VS Code URI and Studio links | Client-driven; site cannot install anything; external hosts/installers not guaranteed | `[SRC]`/`[BE]` |

### 2.2 Model catalog, detail and pricing (3)

| Route · source | Access / status | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/models` · [page.tsx](<../../app/(main)/models/page.tsx>) | Public · indexable · sitemap · personalization when signed in | Public hosted-model catalog with rates, context and capabilities; signed-in All / My models / Restricted views | Search, pricing/API examples, detail links; `/me/entitlements` for entitlement tabs | Catalog failure → unavailable state; cached and revalidated every 300 s | `[SRC]`/`[BE]` |
| `/models/[modelCode]` · [page.tsx](<../../app/(main)/models/[modelCode]/page.tsx>) | Public · dynamic · indexed for live catalog models | Model detail: rates, context, capabilities, API example, JSON-LD | Copy model id/commands; rate table; docs/catalog links | Unknown id → branded model 404; `dynamicParams=true`; concrete ids remote-driven | `[SRC]`/`[BE]` |
| `/plans` · [page.tsx](<../../app/(main)/plans/page.tsx>) | Public · indexable · sitemap · checkout requires Rayu session | Pricing: server-rendered public plans plus signed-in refresh and private plans; interval tabs, comparison, promo deep links, in-page checkout | `?plan=&interval=` one-shot intent survives sign-in; `?promo=`; KHQR/card via `/payments/khqr`; promo preview/claim `/payments/promo/claim`; poll `/payments/:id/status`; team CTA → `/dashboard/team/new` | Guest → sign-in prompt then resume; ISR last-good in production; payment/API errors | `[SRC]`/`[BE]` |

### 2.3 Docs and changelog (3)

| Route · source | Access / status | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/docs` · [page.tsx](<../../app/(main)/docs/page.tsx>) | Public · indexable · sitemap · bare frame | Documentation home: quickstart, guide chapters, interactive flows, sidebar nav, docs search, copy controls | Content from live docs snapshot (GitHub tarball, env-overridable) with bundled mirror fallback; `/api/docs-search`; chapter/flow links | Live → mirror fallback; error boundary if both unavailable | `[SRC]`/`[BE]` |
| `/docs/[slug]` · [page.tsx](<../../app/(main)/docs/[slug]/page.tsx>) | Public · dynamic · indexed for known slugs · bare frame | Dynamic article: markdown, EN + optional Khmer, headings/TOC, pager, copy page | Search; copy page; prev/next; Khmer translation where present | Unknown slug → docs-scoped 404; `revalidate=300`; mirror fallback | `[SRC]`/`[BE]` |
| `/changelog` · [page.tsx](<../../app/(main)/changelog/page.tsx>) | Public · indexable · sitemap | Release notes parsed from the docs source with Khmer map and GitHub fallback notice | Open changelog on GitHub | `revalidate=300`; error boundary; throws outside build when unavailable | `[SRC]`/`[BE]` |

### 2.4 Content, support, brand and preview (8)

| Route · source | Access / status | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/faq` · [page.tsx](<../../app/(main)/faq/page.tsx>) | Public · indexable · sitemap | FAQ from live public facts plus Khmer entries; FAQ JSON-LD | Expand answers; docs and Telegram support links | Public-facts 5 s timeout / last-good ISR behavior | `[SRC]`/`[BE]` |
| `/about` · [page.tsx](<../../app/(main)/about/page.tsx>) | Public · indexable · sitemap | Vision, mission, values, road moments, community feedback | Community/testimonial section | Testimonial fallback when live data missing | `[SRC]`/`[BE]` |
| `/social` · [page.tsx](<../../app/(main)/social/page.tsx>) | Public · indexable · sitemap | Social channel directory grouped into release alerts and community | Outbound Telegram, X, TikTok, LinkedIn, Facebook links | — | `[SRC]` |
| `/chatbot` · [page.tsx](<../../app/(main)/chatbot/page.tsx>) | Public · noindex · robots-disallowed · not sitemap | Full-page "Ask Rayu" support chat sharing thread state with the floating widget | `POST /api/support-chat` streaming NDJSON, docs-grounded, origin-checked, rate-limited; docs link | Not configured → `not_configured`/error; quotas | `[SRC]`/`[BE]` |
| `/brand` · [page.tsx](<../../app/(main)/brand/page.tsx>) | Public review room · sitemap-listed | Brand guide room: proposed mark, cast, type, product evidence, licensing handoff | Navigation to mascot/typography; asset examples | Review room, not a product journey | `[SRC]` |
| `/brand/mascot` · [page.tsx](<../../app/(main)/brand/mascot/page.tsx>) | Public review room · sitemap-listed | Mascot room: arctic fox / Blue Wolf cast, reference shelf, placement rules | Brand room navigation; reference viewing | Review room only | `[SRC]` |
| `/brand/typography` · [page.tsx](<../../app/(main)/brand/typography/page.tsx>) | Public review room · sitemap-listed | Typography specimen: editable proof sheet for Rayu Custom Color / Rayu Khmer, focus lens | Live proof editing and specimen controls | Review room only | `[SRC]` |
| `/concept` · [page.tsx](<../../app/(main)/concept/page.tsx>) | Internal preview · noindex · not sitemap | Expanded Blue Aurora concept preview: hero, subscription spotlight, road moments, community feedback | Reads plans/testimonials | Internal preview; must never be indexed; may be retired by owner | `[SRC]`/`[BE]` |

### 2.5 Legal (3)

| Route · source | Access / status | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/privacy` · [page.tsx](<../../app/(main)/privacy/page.tsx>) | Public · indexable · sitemap | Privacy policy effective 13 Nov 2026, client-rendered EN/KM with section TOC | Language toggle; TOC jump links | — | `[SRC]` |
| `/terms` · [page.tsx](<../../app/(main)/terms/page.tsx>) | Public · indexable · sitemap | Payment terms from local `lib/terms`, EN/KM with TOC | Language toggle; TOC jump links | — | `[SRC]` |
| `/refund-policy` · [page.tsx](<../../app/(main)/refund-policy/page.tsx>) | Public · indexable · sitemap | Refund and cancellation policy effective 13 Nov 2026, EN/KM with TOC | Language toggle; TOC jump links | — | `[SRC]` |

### 2.6 Authentication and sign-in bridges (5)

| Route · source | Access / status | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/sign-in` · [page.tsx](<../../app/(main)/sign-in/page.tsx>) | Public auth · tier 2 · robots-disallowed · bare frame | Google OAuth sign-in with optional `?ref` referral preview and safe `?next`; exchanges Google id token for Rayu session | Continue with Google; referral notice; switch to sign-up; redirect to `next` or `/dashboard`; `POST /auth/oauth/google` | OAuth/exchange error surface; unsafe `next` rejected; noindex | `[SRC]`/`[BE]` |
| `/sign-up` · [page.tsx](<../../app/(main)/sign-up/page.tsx>) | Public auth · tier 2 · robots-disallowed · bare frame | Google OAuth sign-up with optional referral code (debounced preview, persisted across OAuth); same session exchange | Referral field; Continue with Google; link to sign-in | noindex; exchange error surface | `[SRC]`/`[BE]` |
| `/cli-login` · [page.tsx](<../../app/(main)/cli-login/page.tsx>) | Public auth bridge · tier 2 · robots-disallowed · bare frame | Device sign-in hand-back for `cli`/`vscode`/`desktop` loopback clients | `?port&state[&client]`; Google sign-in; `/{client}/exchange`; redirect one-time code to `http://127.0.0.1:<port>/callback` | Invalid params/expired state → retry/re-auth; no unvalidated redirect | `[SRC]`/`[BE]` |
| `/vscode-login` · [page.tsx](<../../app/(main)/vscode-login/page.tsx>) | Public auth bridge · tier 2 · robots-disallowed · bare frame | VS Code device login hand-back | Validate params; `/vscode/exchange`; open hardcoded `vscode://rayu-dev.rayucode/auth`; manual-open fallback button | Invalid params; no query-controlled redirect target | `[SRC]`/`[BE]` |
| `/studio-login` · [page.tsx](<../../app/(main)/studio-login/page.tsx>) | Public auth bridge · tier 2 · not sitemap | Studio OAuth bridge: validates `state` and allow-listed `redirect_uri`, requires NextAuth session, exchanges for one-time code | `POST /api/studio-login` → backend `/studio/exchange` → redirect allow-listed Studio URI with only a code | Reject invalid state/disallowed URI; must not be indexed | `[SRC]`/`[BE]` |

### 2.7 Page-template redirect aliases (3 of 31)

| Route · source | Access / status | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/billing` · [page.tsx](<../../app/(main)/billing/page.tsx>) | Public path → console · server redirect alias | Redirect alias to `/dashboard/plan`, query string preserved (e.g. `?plan=`) | Server `redirect()` only | — | `[SRC]`/`[HIST]` |
| `/billing/invoices/[id]` · [page.tsx](<../../app/(main)/billing/invoices/[id]/page.tsx>) | Public path → console · dynamic · server redirect alias | Redirect alias to `/dashboard/invoices/:id`, id URL-encoded | Server `redirect()` only | — | `[SRC]`/`[HIST]` |
| `/credits` · [page.tsx](<../../app/(main)/credits/page.tsx>) | Public path → console · server redirect alias | Redirect alias to `/dashboard/credits` | Server `redirect()` only | — | `[SRC]`/`[HIST]` |

## 3. `(app)` — signed-in console (16 templates)

All rows: Rayu session client gate, noindex, `force-dynamic`, console cache tier; backend enforces ownership. In `[DEMO]` mode the console is a read-only partial showcase — only listed GET fixtures respond and writes are unsupported.

### 3.1 Overview, usage and billing (5)

| Route · source | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- |
| `/dashboard` · [page.tsx](<../../app/(app)/dashboard/page.tsx>) | Console overview: plan, credit meter, extra credits, quick actions, recent credit history, pacing switch | `/me/entitlements`, `/billing/overview`, gateway `/v1/credits`, `/usage/v2/summary`, `/me/credit-history`, `/me/referrals`; jump to usage/credits/plan/referrals/API keys; toggle pacing; claim referral | Gate states; per-panel error/empty states; demo read-only | `[SRC]`/`[BE]` |
| `/dashboard/usage` · [page.tsx](<../../app/(app)/dashboard/usage/page.tsx>) | Usage dashboard for CLI, Studio and API-key spend | Requests, model routing, credit spend; filters/charts | API/empty states; demo fixture `/usage/v2/summary` | `[SRC]`/`[BE]` |
| `/dashboard/credits` · [page.tsx](<../../app/(app)/dashboard/credits/page.tsx>) | Pay-as-you-go credits: balance, ledger, PAYG history, top-up | Quote `/payments/topup/quote`; top up `/payments/topup-khqr` or `payWithCard`; poll `/payments/:id/status`; review ledger/history | Payment/API states; demo writes unsupported | `[SRC]`/`[BE]` |
| `/dashboard/plan` · [page.tsx](<../../app/(app)/dashboard/plan/page.tsx>) | Plan, checkout and billing overview | Load `/plans`, `/payments/mine`, `/me/entitlements`; upgrade/change/cancel/reactivate; KHQR/card; promo claim; invoices/PDF; billing overview mutations; poll status | Payment/API error states; demo writes unsupported | `[SRC]`/`[BE]` |
| `/dashboard/invoices/[id]` · [page.tsx](<../../app/(app)/dashboard/invoices/[id]/page.tsx>) | Customer invoice detail and PDF download | Numeric id validated; view invoice document; download PDF; back to `/dashboard/plan` | Invalid id → error; API 404 → error; ownership API-enforced | `[SRC]`/`[BE]` |

### 3.2 Access, referrals, settings and legacy models (5)

| Route · source | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- |
| `/dashboard/api-keys` · [page.tsx](<../../app/(app)/dashboard/api-keys/page.tsx>) | API key manager for apps/CI using Rayu-hosted models | Create/revoke keys via `/me/api-keys`; open `/docs/15-api-keys`; team feature notice | API errors; demo writes unsupported | `[SRC]`/`[BE]` |
| `/dashboard/apps` · [page.tsx](<../../app/(app)/dashboard/apps/page.tsx>) | Signed-in apps per device (CLI, VS Code, Desktop) | `GET /me/sessions`; revoke one via `DELETE /me/sessions/:id` with confirm dialog | Confirm dialog; API errors; demo list may show fixture | `[SRC]`/`[BE]` |
| `/dashboard/settings` · [page.tsx](<../../app/(app)/dashboard/settings/page.tsx>) | Display-only account view: profile, current plan, session location | Read profile/plan; confirmed sign-out via `useConfirmSignOut` | **No profile editing** — no PATCH endpoint in source (`[ABSENT]`); sign-out confirmation | `[SRC]`/`[ABSENT]` |
| `/dashboard/referrals` · [page.tsx](<../../app/(app)/dashboard/referrals/page.tsx>) | Referral code/link, invited users, stats, assigned promo codes and share links | `GET /me/referrals`; copy/share code, link and promo links | API/empty states; demo fixture exists | `[SRC]`/`[BE]` |
| `/dashboard/models` · [page.tsx](<../../app/(app)/dashboard/models/page.tsx>) | Legacy models route alias | Client `router.replace('/models')` once token exists; manual "Continue to models" link | Brief shell while resolving token, then redirect | `[SRC]`/`[HIST]` |

### 3.3 Restricted model access (1)

| Route · source | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- |
| `/dashboard/models/request/[modelCode]` · [page.tsx](<../../app/(app)/dashboard/models/request/[modelCode]/page.tsx>) | Restricted model access flow | `GET /me/model-access/:code`; accept policy; upload ID card; submit/cancel request (`/request`, `/cancel-request`); plan unlock hints | Access status/error states from API; demo writes unsupported | `[SRC]`/`[BE]` |

### 3.4 Teams (5)

| Route · source | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- |
| `/dashboard/team` · [page.tsx](<../../app/(app)/dashboard/team/page.tsx>) | "Your team" landing: memberships (0 or 1), create-team CTA and benefits | `GET /organizations/mine`; open team or `/dashboard/team/new` | Empty membership state (0 teams); API error | `[SRC]`/`[BE]` |
| `/dashboard/team/new` · [page.tsx](<../../app/(app)/dashboard/team/new/page.tsx>) | Create team: free owner-funded or paid team plan (`?plan=`) | Slug/SSO domain validation; create via `/organizations`, or pay `/payments/team-plan` (KHQR/card) then claim/seed; returns team | Validation, payment and API error states; demo writes unsupported | `[SRC]`/`[BE]` |
| `/dashboard/team/[slug]` · [page.tsx](<../../app/(app)/dashboard/team/[slug]/page.tsx>) | Team management | Load org/team; members, credit allocation, top-ups, team plan/billing transfer, invite/join links; admin-only controls when viewer role is `admin` | API error state; non-admin sees member view; backend authorizes | `[SRC]`/`[BE]` |
| `/dashboard/team/[slug]/invite/[token]` · [page.tsx](<../../app/(app)/dashboard/team/[slug]/invite/[token]/page.tsx>) | Accept email invite | Auto-accept `POST /organizations/invites/:token/accept`; unauthenticated visitors go through Google first; redirect to team page | Token auth plus backend signed-in email match; failed state with backend message | `[SRC]`/`[BE]` |
| `/dashboard/team/[slug]/join/[token]` · [page.tsx](<../../app/(app)/dashboard/team/[slug]/join/[token]/page.tsx>) | Request to join via shared link (does not grant a seat) | Preview `GET /organizations/join/:token`; send request; withdraw/cancel; wait for admin approval | Invalid-link error; existing-member state; backend approval required | `[SRC]`/`[BE]` |

## 4. `admin` — staff console (32 templates)

All rows except `/admin/sign-in`: admin host + admin localStorage session validated against `/me`, `AdminProvider`/`AdminShell`, route permission guard, noindex, backend enforces. Permission IDs listed per row; unpermitted routes must not expose data or navigation.

### 4.1 Admin sign-in and observability (7)

| Route · source | Permission | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/admin/sign-in` · [page.tsx](<../../app/admin/sign-in/page.tsx>) | None (public on admin domain) | Admin login: email/password, Telegram 2FA challenge, first-login 2FA setup wizard (deep link/QR + pairing code) | `POST /admin-login`, `/admin-login/verify`, `/admin-login/2fa/confirm-setup`, `/admin-login/2fa/setup-status`; stores admin session in localStorage | Invalid credentials/2FA errors; noindex | `[SRC]`/`[BE]` |
| `/admin` · [page.tsx](<../../app/admin/(protected)/page.tsx>) | `overview.view` | Overview: analytics/stats cards, signup/active/revenue charts, recent users | `GET /admin/analytics`, `/admin/stats`, `/admin/users?pageSize=7`; chart tabs | Redirects to first permitted section when `overview.view` absent | `[SRC]`/`[BE]` |
| `/admin/analytics` · [page.tsx](<../../app/admin/(protected)/analytics/page.tsx>) | `analytics.view` | Analytics and telemetry overview with 7/30/90-day range | `GET /admin/analytics?days=`; range switch; refresh | API error state | `[SRC]`/`[BE]` |
| `/admin/model-analytics` · [page.tsx](<../../app/admin/(protected)/model-analytics/page.tsx>) | `model_analytics.view` | Model & cost analytics: overview, daily cost, forecast/stock, users & credits, spend/cache, provider budgets, pricing check | Tabbed dashboards; reads `/admin/plans`; date/cohort filters | API/empty states | `[SRC]`/`[BE]` |
| `/admin/audit` · [page.tsx](<../../app/admin/(protected)/audit/page.tsx>) | `audit.view` | Audit trail with action-group, actor and date filters plus pagination | `GET /admin/audit?...`; filter/paginate | API error state | `[SRC]`/`[BE]` |
| `/admin/login-logs` · [page.tsx](<../../app/admin/(protected)/login-logs/page.tsx>) | `admin_login_logs.view` | Admin login log browser with stats, filters and pagination | `GET /admin/access/login-logs?...` | API error state | `[SRC]`/`[BE]` |
| `/admin/feedback` · [page.tsx](<../../app/admin/(protected)/feedback/page.tsx>) | `feedback.view` | User feedback list by type with pagination | `GET /admin/feedback?page=&pageSize=20...`; filter | API/empty states | `[SRC]`/`[BE]` |

### 4.2 Users, teams and access control (5)

| Route · source | Permission | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/admin/users` · [page.tsx](<../../app/admin/(protected)/users/page.tsx>) | `users.view`; export `users.export`; delete `users.delete` | Users list: search, filters, pagination, status actions, bulk status, CSV export, delete | `GET /admin/users?...`, `/bulk-status`, `/export.csv` | Confirm dialogs; API errors | `[SRC]`/`[BE]` |
| `/admin/users/[id]` · [page.tsx](<../../app/admin/(protected)/users/[id]/page.tsx>) | `users.view` plus tab/edit permissions (`credits.manage`, `organizations.manage`, `model_access_requests.review`, `audit.view`, plans) | User detail tabs: billing, credits, payments, activity, audit, model access, organizations, plan override | `/admin/users/:id/{access,activity,billing,credits,payments}`; plan/credit reads and overrides | Loading/error state; per-tab permissions | `[SRC]`/`[BE]` |
| `/admin/organizations` · [page.tsx](<../../app/admin/(protected)/organizations/page.tsx>) | `organizations.view` | Teams list: search, pagination, members/plan summary | `GET /admin/organizations?...`; open team detail | API/empty states | `[SRC]`/`[BE]` |
| `/admin/organizations/[id]` · [page.tsx](<../../app/admin/(protected)/organizations/[id]/page.tsx>) | `organizations.view`; manage `organizations.manage`; credits `credits.manage`; plans `plans.view` | Team detail: members, invites, plan override, credits, lifecycle actions | `/admin/organizations/:id`, `/plan`, POST `/:id/:action`; plan override picker | Loading/error state; backend authorizes | `[SRC]`/`[BE]` |
| `/admin/access-control` · [page.tsx](<../../app/admin/(protected)/access-control/page.tsx>) | `admin_staff.manage` | Staff access control: roles/permissions, admin staff, active sessions, promote/demote, transfer superadmin | `/admin/access/{permissions,roles,sessions,staff}`; promote; transfer-superadmin | Confirmation dialogs; API errors | `[SRC]`/`[BE]` |

### 4.3 Plans, billing, invoices and payments (8)

| Route · source | Permission | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/admin/plans` · [page.tsx](<../../app/admin/(protected)/plans/page.tsx>) | `plans.view`; edit `plans.edit` | Unified plan & credit console: create/clone/reorder/retire plans, billing cycles, inheritance, model access, credit projection/settings | `/admin/plans` CRUD, `/admin/credit-settings`, `/admin/credit-projection`, `/plans/preview`, `/plans/reorder`; plan preview | Confirmation/API errors | `[SRC]`/`[BE]` |
| `/admin/billing` · [page.tsx](<../../app/admin/(protected)/billing/page.tsx>) | `billing.view`; actions check `credits.manage`, `billing.authority.manage` | Billing operations: engine limits, reconciliation report, stuck payment events, manual adjustment | `/admin/billing/{limits,reconciliation,payment-events/stuck,adjust}` | Action permission gates; API errors | `[SRC]`/`[BE]` |
| `/admin/payments` · [page.tsx](<../../app/admin/(protected)/payments/page.tsx>) | `payments.view`; refunds `refunds.manage` | Payments list, receipts, refund dialog | `GET /admin/payments?page=&pageSize=20`; `/receipt`; refund flow | Refund permission; API errors | `[SRC]`/`[BE]` |
| `/admin/invoices` · [page.tsx](<../../app/admin/(protected)/invoices/page.tsx>) | `invoices.view` | Invoices list with status/kind filters, pagination, receipt links | `GET /admin/invoices?...`; `/admin/invoices/:id/receipt` | API/empty states | `[SRC]`/`[BE]` |
| `/admin/invoices/[id]` · [page.tsx](<../../app/admin/(protected)/invoices/[id]/page.tsx>) | `invoices.view` | Admin invoice detail with buyer/seller blocks and receipt | `GET /admin/invoices/:id`; receipt | Loading / 404 / error frame | `[SRC]`/`[BE]` |
| `/admin/invoice-settings` · [page.tsx](<../../app/admin/(protected)/invoice-settings/page.tsx>) | `invoices.view`; edit `plans.edit` | Seller invoice identity fields editor (7 fields) | `GET`/`PATCH /admin/invoice-settings` | Save/API errors | `[SRC]`/`[BE]` |
| `/admin/promo-codes` · [page.tsx](<../../app/admin/(protected)/promo-codes/page.tsx>) | `promo.view`; edit `promo.edit`; plan reads `plans.view` | Promo codes list, create/edit, pause/resume, delete | `/admin/promo-codes` CRUD; reads `/admin/plans` | Confirmations/API errors | `[SRC]`/`[BE]` |
| `/admin/referrals` · [page.tsx](<../../app/admin/(protected)/referrals/page.tsx>) | `referrals.view`; edit `referrals.edit` | Referral program settings (rewards, plan rewards) and referral activity list | `GET/PATCH /admin/referrals/settings`; `GET /admin/referrals?limit=50` | API errors | `[SRC]`/`[BE]` |

### 4.4 Providers, models, media and access requests (7)

| Route · source | Permission | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/admin/providers` · [page.tsx](<../../app/admin/(protected)/providers/page.tsx>) | `providers.view`; edits `providers.edit`; related `media.*`/`models.*` | Provider catalog/config: keys, health, model lists, provider tests | `GET/PATCH /admin/providers/:name`; reads `/admin/models`, `/admin/audio-models`, plans/credits | API error states | `[SRC]`/`[BE]` |
| `/admin/models` · [page.tsx](<../../app/admin/(protected)/models/page.tsx>) | `models.view`; edits `models.edit` | All hosted models across providers: edit/delete/reorder, routes, credit settings | `/admin/models`, `/admin/providers`, `/admin/credit-settings`; model route validation | Confirmation/API errors | `[SRC]`/`[BE]` |
| `/admin/model-order` · [page.tsx](<../../app/admin/(protected)/model-order/page.tsx>) | `models.view`; edit `models.edit` | Reorder hosted models and view subagent-tier badges | `GET /admin/models`, `/admin/providers`; `POST /admin/models/reorder` | API errors | `[SRC]`/`[BE]` |
| `/admin/model-policies` · [page.tsx](<../../app/admin/(protected)/model-policies/page.tsx>) | `model_policies.view`; manage `model_policies.manage` | Model policy documents: risk levels, versions, CRUD | `/admin/model-policies` CRUD; delete confirmation | Delete confirmation; API errors | `[SRC]`/`[BE]` |
| `/admin/model-access-requests` · [page.tsx](<../../app/admin/(protected)/model-access-requests/page.tsx>) | `model_access_requests.view`; review `.review`; identity-doc read/purge permissions | Review restricted-model access requests, identity documents, approve/reject with expiry | `GET /admin/model-access-requests?...`; `:id/id-card`, `:id/approve`, `:id/reject` | Doc permission gates; API errors | `[SRC]`/`[BE]` |
| `/admin/media` · [page.tsx](<../../app/admin/(protected)/media/page.tsx>) | `media.view`; edits `media.edit` | Image/video/OCR media catalogs and pricing (per-image/per-second credits and upstream cost) | CRUD `/admin/{image-models,video-models,ocr-models}`; reads providers/plans | Confirmations/API errors | `[SRC]`/`[BE]` |
| `/admin/audio` · [page.tsx](<../../app/admin/(protected)/audio/page.tsx>) | `media.view`; edits `media.edit` | TTS/STT model catalog management and provider tests | `/admin/audio-models` CRUD; `/admin/providers`, `/admin/plans`; test requests | Confirmations/API errors | `[SRC]`/`[BE]` |

### 4.5 Marketing, Studio and admin redirect aliases (5)

| Route · source | Permission | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/admin/testimonials` · [page.tsx](<../../app/admin/(protected)/testimonials/page.tsx>) | `testimonials.view`; edit `testimonials.edit` | Landing testimonials CRUD: quote, author, rating, order, active | `GET/POST/PATCH/DELETE /admin/testimonials` | API errors | `[SRC]`/`[BE]` |
| `/admin/pop-messages` · [page.tsx](<../../app/admin/(protected)/pop-messages/page.tsx>) | `pop_messages.view`; edit `pop_messages.edit` | Admin-authored pop announcements: audience/product targeting, CRUD, recipients | `GET/POST/PATCH/DELETE /admin/pop-messages`; pagination and preview | API errors | `[SRC]`/`[BE]` |
| `/admin/studio` · [page.tsx](<../../app/admin/(protected)/studio/page.tsx>) | `studio.view` | Studio management via shared `StudioManagement`: overview, connections, projects, deployments, providers | `/admin/studio/:area`, `/admin/studio/providers/:kind`; tab views; remove actions | Remove confirmations; API errors | `[SRC]`/`[BE]` |
| `/admin/credit-settings` · [page.tsx](<../../app/admin/(protected)/credit-settings/page.tsx>) | `plans.view` | Redirect alias to `/admin/plans` (credit settings merged) | Server `redirect()` only | — | `[SRC]`/`[HIST]` |
| `/admin/team-plans` · [page.tsx](<../../app/admin/(protected)/team-plans/page.tsx>) | `plans.view` | Redirect alias to `/admin/plans` (team tiers unified into plan ladder) | Server `redirect()` only | — | `[SRC]`/`[HIST]` |

## 5. `miniapp` — Telegram webview (1 template)

| Route · source | Access / status | Functional responsibility | Data & interactions | States / errors | Class |
| --- | --- | --- | --- | --- | --- |
| `/miniapp` · [page.tsx](<../../app/miniapp/page.tsx>) | Telegram launch credential (`x-telegram-init-data`), backend verifies · noindex · `force-dynamic` · not sitemap · frame allowed | Read-only device and open `rayu-cli` session list: online state, session title/cwd, "Driving this chat", stale-snapshot message | `GET /miniapp/overview`; retry on error; no destructive actions (bot is action channel) | Outside Telegram → explanation; load error → retry; ready; host light/dark mirrored | `[SRC]`/`[BE]` |

## 6. Aliases, redirects and non-template routes

### 6.1 Config redirects — 24 permanent (308) in `next.config.mjs`

| Group | Sources → destination | Count | Class |
| --- | --- | --- | --- |
| Docs renames | `/docs/14-api-keys` → `/docs/15-api-keys`; `/docs/credits-and-limits` → `/docs/19-credits-and-limits`; `/docs/how-token-credit-charge` → `/docs/20-how-token-credit-charge` | 3 | `[SRC]`/`[HIST]` |
| Docs retirements → `/docs` | `/docs/12-specialist-swarm`, `/docs/12-image-generation`, `/docs/13-binaries`, `/docs/15-telegram-bot`, `/docs/08-mcp`, `/docs/09-diagnostics-privacy`, `/docs/11-knowledge-graph`, `/docs/12-orchestrator`, `/docs/13-image-generation`, `/docs/14-binaries`, `/docs/16-telegram-bot`, `/docs/deploy-coolify` | 12 | `[SRC]`/`[HIST]` |
| Docs alias | `/docs/cli` → `/docs/06-cli-reference` | 1 | `[SRC]`/`[HIST]` |
| Legacy public routes | `/pricing` → `/plans`; `/account` → `/dashboard`; `/product/swarm` → `/docs/28-subagents-and-orchestrator` | 3 | `[SRC]`/`[HIST]` |
| Installer typo aliases | `/install-rayu-lagacy.sh` → `/install-rayu-legacy.sh`; `/install-rayu-lagacy.ps1` → `/install-rayu-legacy.ps1` | 2 | `[SRC]`/`[HIST]` |
| Desktop installer aliases | `/desktop.sh` → `/install-desktop.sh`; `/desktop.ps1` → `/install-desktop.ps1`; `/install-desktop` → `/desktop` | 3 | `[SRC]`/`[HIST]` |

### 6.2 Page-template aliases (already counted in the 80)

| Template | Behavior |
| --- | --- |
| `/billing` | Server redirect to `/dashboard/plan`, query preserved |
| `/billing/invoices/[id]` | Server redirect to `/dashboard/invoices/:id`, id URL-encoded |
| `/credits` | Server redirect to `/dashboard/credits` |
| `/dashboard/models` | Client `router.replace('/models')` after token resolves |
| `/admin/credit-settings` | Server redirect to `/admin/plans` |
| `/admin/team-plans` | Server redirect to `/admin/plans` |

### 6.3 Proxy-level routes and host behavior (`proxy.ts`)

| Rule | Required behavior | Class |
| --- | --- | --- |
| Studio redirect | `/studio` and `/studio/*` → 308 to `https://studio.rayucode.com`, path and query preserved | `[SRC]` |
| Admin host | `admin.*` host rewrites non-`/admin` paths into `/admin/*`, preserves cookies/headers, adds `X-Robots-Tag: noindex, nofollow`; NextAuth bypassed | `[SRC]` |
| Public host admin | `/admin*` outside local dev rewrites to `/404` with `no-store`; local dev permits `/admin` | `[SRC]` |
| Host source | Uses `Host` header only, never `X-Forwarded-Host` | `[SRC]` |
| Request guards | Bodies over 64 KB → `413`; `allowWebsiteRequest` denied → `429` | `[SRC]` |
| Tier-1 public paths | Bypass NextAuth so no session cookies are set and HTML stays CDN-cacheable; identity resolved client-side | `[SRC]` |
| Isolated demo | `/dashboard*`, `/api/dev-mock*`, `/api/docs-search` bypass NextAuth; `/sign-in`, `/sign-up`, `/cli-login`, `/vscode-login`, `/studio-login` redirect to `/dashboard`; `/api/auth/session` returns `null`; other `/api/*` → 404; fails closed in production | `[DEMO]` |
| NextAuth fallback | Everything else passes through `auth()`, with `/sign-in` as sign-in page | `[SRC]` |

### 6.4 Non-page route handlers and metadata routes

| Route | Functional responsibility | Class |
| --- | --- | --- |
| `/api/auth/[...nextauth]` | NextAuth `GET`/`POST` (Node runtime) | `[SRC]`/`[BE]` |
| `/api/dev-mock/[...path]` | `GET` only; synthetic demo fixtures; 404 unless dev/isolation guard passes; no write handlers exist | `[DEMO]` |
| `/api/docs-revalidate` | `POST` bearer-authenticated cache clear + revalidate `/docs`, `/changelog`, `/sitemap.xml`, `/`; `503` unset secret, `401` unauthorized | `[SRC]` |
| `/api/docs-search` | `GET` docs search index (`?lang=km`); EN live-only `503 docs_unavailable`; KM may use bundled mirror | `[SRC]`/`[BE]` |
| `/api/studio-login` | `POST` Studio OAuth bridge: NextAuth session → backend `/studio/exchange` → allow-listed redirect with one-time code | `[SRC]`/`[BE]` |
| `/api/support-chat` | `POST` anonymous docs-grounded support chat, streaming NDJSON, origin check, quotas, server-held gateway key | `[SRC]`/`[BE]` |
| `/api/version` | `GET` latest changelog version with `v3.0.0` fallback | `[SRC]`/`[BE]` |
| `/install`, `/desktop` | `GET` shell installer text (`public/install.sh`, `public/install-desktop.sh`) | `[SRC]` |
| `/healthz` | `GET` `{status:"ok",service:"rayu-web"}` with `no-store` | `[SRC]` |
| `/robots.txt`, `/sitemap.xml` | Robots rules (allow `/`, disallow auth/admin/console/billing/credits/miniapp/chatbot/api; sitemap URL); sitemap lists public canonical pages + docs slugs + model ids only | `[SRC]` |
| `/llms.txt`, `/llms-full.txt` | Plain-text facts/docs summaries for AI assistants | `[SRC]`/`[BE]` |
| Static installers & installer redirects | `public/install.ps1`, `install-desktop.ps1`, `install-rayu-legacy.sh`, `install-rayu-legacy.ps1`; legacy/typo aliases redirect per §6.1 | `[SRC]` |

## 7. Coverage and verification

- **Template coverage:** all 80 `app/**/page.tsx` templates appear exactly once in §2–§5: `(main)` 31 (6 home/product/install + 3 models/plans + 3 docs/changelog + 8 content/support/brand/preview + 3 legal + 5 auth + 3 redirect aliases), `(app)` 16 (5 overview/usage/billing + 5 access/referrals/settings/legacy + 1 restricted model + 5 teams), `admin` 32 (7 sign-in/observability + 5 users/teams/access + 8 plans/billing/invoices/payments + 7 providers/models/media/access-requests + 5 marketing/studio/aliases), `miniapp` 1.
- **Redirect coverage:** 24 config redirects, 6 page-template aliases, proxy-level Studio/admin-host rules and all non-page route handlers are listed in §6.
- **Dynamic templates (11):** `[id]`, `[slug]`, `[modelCode]`, `[token]`, `[slug]` patterns as listed in §1; concrete values are runtime-driven and not enumerable from this repository.
- **Machine-checked:** a Python cross-check (run at authoring time) compares the 80 route/source pairs in §2–§5 against `find app -name page.tsx` output and against the inventory in [04-PAGE-INVENTORY.md](../audits/04-PAGE-INVENTORY.md), and verifies relative Markdown links. The source of truth for route existence remains `app/**/page.tsx`; the check is a documentation guard, not a runtime test.
- **Evidence limit:** none of these pages was rendered, navigated or API-tested in this task; status and state claims are static source observations. Demo behavior is partial and read-only; backend guarantees are unverified.
- **Presentation freedom:** every brief may be re-composed visually; only access, responsibilities, data contracts, destinations and required states are preservation requirements (see [FUNCTIONAL-REQUIREMENTS.md §8](./FUNCTIONAL-REQUIREMENTS.md#8-design-freedom-and-non-requirements)).
