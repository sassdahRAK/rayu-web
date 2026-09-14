# rayu-web

Next.js 15 + NextAuth. One app, three audiences, split by route group under
`app/`. It is the human-facing surface of the Rayu product: sign up, pay,
manage an account, administer the platform, or code in the browser.

```
app/
├─ (main)   general users   — marketing, auth, dashboard, billing, docs
├─ admin    staff only      — provider/model/plan/org administration
└─ studio   general users   — in-browser IDE (opt-in product surface)
```

Both `(main)` and `admin` call `rayu-backend` and `rayu-gateway-rust`
directly through the root `lib/config.ts` (`apiUrl()`, `gatewayUrl()`).
`studio/` is functionally a separate app mounted inside the same Next.js
project — it has its own client layer (`studio/lib/rayu/*Client.ts`) rather
than reusing the root one — because it is built to be extractable/embeddable
on its own later without dragging the rest of the site with it.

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

## Rayu Studio — `app/studio`

A small web-based IDE: the browser-based sibling of the CLI, for people who
want to prompt-and-code from a tab instead of a terminal. Lives under
`app/studio/` (routes: `chat`, `git`, `remote`, `webcontainer/preview`) with
its implementation in the sibling `studio/` directory (`components/`, `lib/`).

What it's built from:

- **WebContainer** (`@webcontainer/api`) — runs a real Node.js environment
  *inside the browser tab* (no server-side execution container), so `npm
  install` / dev servers / a live preview all happen client-side.
  `studio/lib/webcontainer/` and the `webcontainer/preview` route drive it.
- **Editor & terminal** — CodeMirror (with language packs for JS/TS, Python,
  C++, CSS, HTML, Markdown, Sass, Vue, WASM text) and xterm.js, wired up in
  `studio/components/editor` and `studio/components/workbench`.
- **AI chat** — `studio/lib/chat/` builds requests, translates Anthropic
  streaming events into the Vercel AI SDK's data-stream format
  (`anthropicToDataStream.ts`), and an `enhanced-message-parser.ts` +
  `action-runner.ts` in `studio/lib/runtime/` turn the model's response into
  actual file writes and shell commands inside the WebContainer. This is
  Studio's own lightweight agent loop — a different implementation from the
  `rayu-cli` engine, not a reuse of it.
- **Git & remote** — `studio/components/git` and `app/studio/git` for
  GitHub/GitLab (browse repos/branches, commit, push); `isomorphic-git` runs
  client-side, but the actual GitHub/GitLab/Supabase API calls are proxied
  through `rayu-backend`'s `studio-*` controllers so provider tokens never
  reach the browser. `app/studio/remote` and `studio/components/remote`
  cover attaching to a remote/headless target.
- **Live CLI attach** — `studio/lib/webBridge/` is the browser-side client
  for `rayu-backend`'s `web-bridge` Socket.IO relay: Studio can attach to a
  running `rayu-cli` terminal session and stream its output, forward
  tool-call/plan/question decisions, from the browser.
- **Deploy & settings** — `studio/components/deploy` and `@settings` cover
  publishing a project and per-workspace configuration (MCP servers, model
  choice, provider keys).

Studio's own client layer, `studio/lib/rayu/`:

| File | Talks to |
|---|---|
| `backendClient.ts`, `endpoints.ts`, `routes.ts` | `rayu-backend` REST endpoints |
| `gatewayClient.ts` | `rayu-gateway-rust` (model calls, live credit usage) |
| `session.ts`, `entitlements.ts` | resolving the logged-in user's plan/entitlements, shared across Studio's UI to gate features by plan |

## How it fits with the other services

- `rayu-web` never talks to an AI provider directly and holds no provider
  credentials — every model call and every third-party (GitHub/GitLab/
  Supabase) call is proxied through `rayu-backend` or `rayu-gateway-rust`.
- `rayu-backend` is the accounts/billing/admin API for both the general site
  and Studio, and the Studio-specific proxy layer (`studio-*` controllers)
  and the `web-bridge` live-attach relay.
- `rayu-gateway-rust` is where Studio's and the dashboard's *live model
  traffic and credit numbers* actually come from — the general site reads
  usage/credit state from it the same way `rayu-cli` does when a user is on
  the Rayu-hosted plan.
