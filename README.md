# rayu-web

> Read first: [agent.md](../../agent.md) — mandatory brand rule for every page.

Next.js + NextAuth. This repo serves Rayu's public website, account dashboard,
and internal admin console. Rayu Studio is a separate Remix application at
`studio.rayucode.com`.

```
app/
├─ (main)   general users   — marketing, auth, dashboard, billing, docs
└─ admin    staff only      — provider/model/plan/org administration
```

The main site and admin console call `rayu-backend` and `rayu-gateway-rust`
through the root `lib/config.ts` (`apiUrl()`, `gatewayUrl()`). This repo also
hosts the Google OAuth bridge used by Studio. The Google client secret stays
server-side; the bridge sends the verified Google ID token directly to the
backend and redirects Studio with only a short-lived, one-time code.

## General website — `app/(main)` and `app/admin`

The conventional web app: marketing pages, auth (`sign-in`/`sign-up`, plus
`/cli-login` and `/vscode-login` device-code handoff for pairing the CLI and
the VS Code extension to an account), a user dashboard, billing/credits/plans,
docs, and a changelog.

- **Dashboard** (`(main)/dashboard`) — the main account surface: usage charts
  and ledger breakdown by model, API key management (`ApiKeysManager`), team
  pool usage, and topup/payment entry points (Stripe card checkout, Bakong
  KHQR for Cambodia via `KhqrCard`). Reads live credit/usage data from
  `rayu-gateway-rust` (`gatewayUrl()`) and account/plan/payment data from
  `rayu-backend` (`apiUrl()`).
- **Billing / Credits / Plans** — plan comparison, topup flows, promo code
  redemption; all against `rayu-backend`'s plans/payments/promo endpoints.
- **Admin** (`app/admin`, gated under `(protected)`) — internal staff console
  for provider config, model catalog and display order, plan/org
  administration, credit-rate settings, promo codes, payments, referrals,
  audit log, and feedback review. This is the UI on top of `rayu-backend`'s
  admin endpoints and `providers`/`models`/`plans` tables — the same rows
  `rayu-gateway-rust` reads at request time, so a change made here is live
  for the gateway on its next config refresh, no redeploy.

## Standalone Rayu Studio

The IDE is maintained in the separate `rayu-studio` repository and deployed at
`https://studio.rayucode.com`. It owns the Remix UI/server routes and Electron
desktop package. This website retains only the Google OAuth bridge at
`/studio-login`; it issues a short-lived one-time code and never redirects
Google or Rayu tokens. The old `/studio/...` links redirect to the matching
standalone route. Studio's server APIs and the backend Web Bridge remain in
`rayu-backend` because they serve the standalone app.

Configure `STUDIO_ALLOWED_REDIRECT_URIS` on rayu-web with exact callback URIs
(`https://studio.rayucode.com/auth/callback`, `rayustudio://auth`, and local
development callbacks). Keep `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
here, with the matching Google client ID configured in rayu-backend.
For Docker deployments, set `NEXTAUTH_SECRET`, `NEXTAUTH_URL`,
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and
`STUDIO_ALLOWED_REDIRECT_URIS` on the **running container**. They are not
Docker build arguments; only `NEXT_PUBLIC_*` URLs are frozen into the browser
bundle at build time. Build that bundle with the production API and gateway
URLs, not localhost values.

## How it fits with the other services

- `rayu-web` never talks to an AI provider directly and holds no provider
  credentials — every model call and every third-party (GitHub/GitLab/
  Supabase) call is proxied through `rayu-backend` or `rayu-gateway-rust`.
- `rayu-backend` is the accounts/billing/admin API and serves Studio's
  authenticated proxy layer (`studio-*` controllers), OAuth handoff codes, and
  the `web-bridge` live-attach relay.
- `rayu-gateway-rust` is where Studio's and the dashboard's *live model
  traffic and credit numbers* actually come from — the general site reads
  usage/credit state from it the same way `rayu-cli` does when a user is on
  the Rayu-hosted plan.
