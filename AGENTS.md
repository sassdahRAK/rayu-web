<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

> Read first: [agent.md](../../agent.md) — mandatory brand rule for every page.

# RAYU Product Relationship Map

This section explains how the `rayu-web` website and the separate
`rayu-studio` application relate to `rayu-backend`, `rayu-gateway-rust`,
`rayu-cli`, and the VS Code extension. Read this before changing anything
cross-service, especially the Web Bridge (the "Studio can remote-control a
CLI/VS Code session" feature).

## The six pieces

```
┌────────────┐        ┌──────────────────┐       ┌───────────────────────┐
│  rayu-cli   │──────▶ │ rayu-gateway-rust │──────▶ upstream AI providers
│ (terminal)  │        │  (Rust, Axum)     │
└─────┬──────┘        └────────┬─────────┘
      │                          │ reads/writes
      │ outbound Socket.IO       ▼
      │ ("/web-bridge")   ┌────────────────┐
      │                    │   Postgres     │◀── shared by backend + gateway
      ▼                    └────────┬───────┘
┌─────────────┐                     ▲
│ rayu-backend │◀────────────────────┘
│ (NestJS)     │  reads/writes
└─────┬───────┘
      │ Socket.IO relay ("web-bridge")   REST (accounts/billing/proxy)
      ▼                                          ▲
┌──────────────────────────┐                     │
│        rayu-web           │─────────────────────┘
│       main · admin        │
└──────────────────────────┘
            ▲
            │ standalone React + Remix UI/server routes
┌───────────┴───────────┐
│      rayu-studio      │
│ browser app + Electron│
└───────────────────────┘
      ▲
      │ same outbound Socket.IO protocol, separate implementation
┌─────┴───────┐
│ VS Code ext. │  (built from rayu-cli's src/, packaged as .vsix)
└─────────────┘
```

- **`rayu-cli`** — the terminal AI coding agent product.
- **VS Code extension** — built from the *same* `rayu-cli/rayu/src/` as the
  CLI (`bun run build:vscode`), not a separate codebase. See `rayu-cli`'s own
  `AGENTS.md`/`RAYU.md` for detail; it is mentioned here only for how it
  participates in the Web Bridge below.
- **`rayu-gateway-rust`** — the Rust proxy that Rayu-hosted-plan AI traffic
  (from the CLI, the extension, or Studio's chat) actually flows through.
- **`rayu-backend`** — accounts, billing, admin, and the Socket.IO relay that
  makes remote-control possible (see below). Shares one Postgres database
  with `rayu-gateway-rust`.
- **`rayu-web`** — this repo: the public website (`(main)`, `admin`) and the
  server-side Google OAuth bridge used by standalone Studio.
- **`rayu-studio`** — separate React + Remix app and Electron desktop package.
  Its server routes own Studio's UI APIs; it is deployed at
  `studio.rayucode.com`.

None of the six calls another over anything but HTTP/WebSocket to a public
API — there is no shared in-process code between `rayu-web` and `rayu-cli`.
`rayu-web` never holds an AI-provider or third-party (GitHub/GitLab/Supabase)
credential itself; those calls are proxied through `rayu-backend` or
`rayu-gateway-rust`.

## Studio remote-control of a CLI / VS Code session — how it actually works

This is a **distinct feature from Claude Code's own upstream "remote control"**
(the code under `rayu-cli/rayu/src/bridge/`, which connects a session to
Anthropic's claude.ai and is inherited derivative code — see
`ORIGIN_MANIFEST.md`). Do not confuse the two; they share the word "bridge"
but nothing else. The feature described here is Rayu's own, called the
**Web Bridge**.

**The command, on the CLI/extension side, is `/web-bridge`**
(`rayu-cli/rayu/src/commands/web-bridge.ts`). It is a command, not a config
setting or startup flag, on purpose: connecting hands a browser tab the
ability to run tools on that machine, so it is an explicit, per-session,
out-loud decision, and the connection dies with the session.

```
/web-bridge            connect this session (prompts you to /login first if needed)
/web-bridge status     show connection state
/web-bridge off         disconnect
```

Mechanics, precisely:

1. Running `/web-bridge` opens an **outbound** Socket.IO connection from the
   CLI process to `rayu-backend` (`rayu-cli/rayu/src/webBridge/client/`).
   Outbound is the whole design: a developer machine sits behind NAT, so it
   cannot be dialed into — the CLI dials out, and `rayu-backend` then holds a
   socket it can push prompts down. No port forwarding, no tunnel, no extra
   config beyond being signed in to Rayu (`/login`).
2. `rayu-backend`'s `WebBridgeCliGateway` (`src/web-bridge/`) accepts that
   socket, authenticates it, and registers the session by `(user, machineId)`
   — this is what makes the session show up in Studio's picker.
3. Opening `/remote` in Rayu Studio (`rayu-studio/app/routes/remote.tsx`,
   `rayu-studio/app/components/remote/*`) opens a **second**, separate Socket.IO
   connection — this one browser → `rayu-backend`, via
   `WebBridgeBrowserGateway` — authenticated with the user's Rayu session, not
   the CLI's. The browser lists that user's connected machines and attaches
   to one (`attachSession`).
4. From then on `rayu-backend` is purely a relay between the two sockets:
   browser → CLI commands (`sendPrompt`, `toolDecision`, `planDecision`,
   `questionAnswer`, `interrupt`) and CLI → browser events (streamed text/
   thinking deltas, tool-call requests, plan/question prompts, turn end).
   Nothing is persisted beyond a short in-memory/Redis buffer for reconnects
   (`web-bridge.history.ts`); there is no REST fetch of "session content" —
   it is a live relay, not a stored transcript API.
5. **The VS Code extension is a second, independent implementation of the
   identical wire protocol**, not a reuse of the CLI's socket. Both connect
   as the same kind of worker and are keyed the same way, so from the
   browser's side "attach to this machine" cannot tell whether it landed on
   a terminal REPL or an extension host — see the header comments in
   `rayu-cli/rayu/src/webBridge/webBridgeSession.ts` ("The rayucode extension
   is the other worker and speaks the identical protocol, so a browser tab
   cannot tell them apart") and `rayu-cli/rayu/src/vscode/host/panel/
   sessionHandle.ts` (mirrors the same handle shape on purpose). Concretely:
   a user can run `/web-bridge` in a terminal session OR have it active from
   the VS Code extension, and either one is drivable from the exact same
   `/remote` page in standalone Studio with no code path in Studio caring
   which one it is talking to.

This is a different mechanism from the AI chat inside Studio itself
(`rayu-studio/app/components/chat/` and its Remix generation routes): that is
Studio's own agent driving a WebContainer, with no CLI process involved. The
Web Bridge is specifically for attaching to and remote-controlling an
*already-running* `rayu-cli` or VS Code session on a user's own machine.
