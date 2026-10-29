# VS Code Extension (Rayucode)

Rayucode is the Rayu AI coding agent inside Visual Studio Code. It is **not a
separate product with fewer features** — it is the second face of the same
tool you use in the terminal.

## One engine, two surfaces

The Rayu CLI and the Rayucode extension are built from one codebase. When you
open a Rayucode session, the extension starts the **full Rayu engine as a
separate background process** — the exact same engine the CLI runs in your
terminal.

That means everything you can do in the terminal works in the editor too:

- every built-in tool (file read/write/edit, bash, web search, LSP, …)
- every [slash command](./07-slash-commands.md) (`/model`, `/connect`,
  `/mcp`, `/web-bridge`, `/telegram-bot`, billing commands, …)
- every [MCP server](./08-mcp.md) you have configured
- every [provider](./03-providers.md) — Rayu-hosted models or your own keys
- Orchestrator mode, skills, and image/video generation

The extension is the UI: the chat lives in your editor tabs, and a sidebar
panel manages sessions, providers, and MCP servers. Anything the engine does,
both surfaces get it.

## Install

Requirements: **VS Code 1.85 or newer** and a workspace folder you have
trusted (see [Limitations](#limitations)).

The extension is published on the VS Code Marketplace as
**`RayuCode.rayucode`**. Any of these works:

| Route | How |
|---|---|
| One-click | [rayucode.com/download](https://rayucode.com/download) → "Install" on the VS Code Extension card. Uses the `vscode:extension/RayuCode.rayucode` protocol link, which opens your local VS Code with the install prompt ready. |
| Marketplace search | Open the Extensions view (`Ctrl+Shift+X` / `Cmd+Shift+X`), search **Rayucode**, publisher `RayuCode`. |
| Command line | `code --install-extension RayuCode.rayucode` |

After install, a green **Rayucode** icon appears in the Activity Bar (the
vertical icon strip on the side).

## First session

1. Click the Rayucode icon in the Activity Bar.
2. Sign in (see below) — or pick a model first and use a provider key.
3. Click **New Session** (the `+` in the panel header, or the
   `Rayucode: New Session` command).
4. Type your task and press Enter. The conversation opens as an **editor tab**,
   next to your code files.

## Signing in

Two things worth knowing up front:

- **Extension sign-in is separate from CLI login.** Rayucode keeps its own
  authentication profile (in VS Code's global storage), so signing in from the
  editor does not sign you in to the terminal — and vice versa. Each surface
  has its own session, model choice, and provider setup.
- Running a turn requires *either* a signed-in Rayu account *or* a connected
  provider key. The requirement is enforced identically to the CLI.

### Path 1 — Rayu account (hosted models)

Use the panel's sign-in prompt or the `Rayucode: Sign In` command. Your browser
opens the Rayu sign-in page; approve there and the editor picks up the
credential automatically. If the browser does not open, the extension offers a
**Copy sign-in link** button so you can paste the URL manually. The wait is
cancelable and gives up with a clear message after a few minutes.

With a Rayu account you get hosted models billed in credits — see
[Subscription plans](./18-subscription-plans.md). Use `Rayucode: Sign Out` (or
the panel) to forget the credential; this clears only the editor's profile.

### Path 2 — bring your own API key

Run `/connect` in the session composer (or open **Provider setup** in the
sidebar) and follow the picker — the same flow as the CLI. Choose a provider,
paste your key, and the session runs against that provider directly. Keys are
stored in the extension's provider profile, not in the chat history.

### Remote-SSH note

Account sign-in needs a browser on your machine to reach a callback on the
session's machine. Over **Remote-SSH** that round-trip can fail — the login
page may not reach the forwarded port, and you will see a sign-in timeout. The
reliable path on remote workspaces is **API-key setup with `/connect`** in the
remote terminal. See [Troubleshooting](./10-troubleshooting.md) for details.

## Panel tour

Since 2.2.17 the extension is organized around two ideas: the **conversation
goes in an editor tab**, and the **sidebar is the management hub** — it never
shows a second copy of the chat.

### Sidebar (Activity Bar → Rayucode)

The sidebar panel, "Sessions", is the control hub:

- **Session list** — start, switch between, and retire conversations. Each one
  opens as its own editor tab; several can run side by side, and switching tabs
  never interrupts a turn in flight.
- **Background tasks** — long-running tool work and delegated agents with their
  progress.
- **MCP servers** — connection status, reconnect, and configuration, without
  leaving the editor.
- **Provider setup** — connect providers and API keys (`/connect` flow).
- **Sign-in state** — who you are signed in as, with sign-in / sign-out.

### Sessions as editor tabs

Each conversation is a normal editor tab: open files in one pane, the agent in
another, arrange them however you like. The composer supports:

- **Slash-command palette** — type `/` to get the command list, the same
  commands the CLI has.
- **`@` file mentions** — type `@` to reference workspace files; the engine
  expands them into context, including directories.

### Permission modes

A pill in the composer header shows the current mode. Press **Shift+Tab** to
cycle through them (least to most permissive, then back to the start):

| Mode | What it allows |
|---|---|
| **Ask** (default) | Asks before running any tool that changes something. |
| **Auto-edit** | Applies file edits without asking; still asks before running commands. |
| **Plan** | Read and analyse only — no edits, no commands. The agent proposes a plan for your approval. |
| **Full Manage** | Runs all non-interactive tools without asking. |
| **Orchestrator** | Full access for delegated worker agents; the main agent only coordinates. |

### Review cards (keep / undo)

When the agent changes files, a review card appears in the transcript listing
the changed files. Open any file to see a **side-by-side diff** — the "before"
side is the exact snapshot Rayu recorded before editing (not git HEAD), so your
own uncommitted changes never show up as if Rayu made them.

- **Keep** / **Undo** work **per file** or in bulk. They run the engine's own
  `/keep` and `/undo` commands, including the protection that refuses to undo a
  file you have since edited by hand.
- Each session tab keeps its own review state, so two conversations editing the
  same file diff independently.

### Adding context from anywhere in the editor

| Action | Where |
|---|---|
| **Add to Rayu Context** | Right-click a file or folder in the Explorer, a selection in an editor, or an editor tab's title menu. Inserts an `@`-mention into the composer. |
| **Add Terminal Selection to Prompt** | Right-click a selection in the integrated terminal. |
| Drag and drop | Drop a file onto the session panel to attach it. |

The live context-window gauge in the panel header shows how full the
conversation is, so you know when to compact or start a new session.

## Remote features from the extension

- **Web Bridge** — run `/web-bridge` in a session (or use the pairing entry in
  the panel) to let [Rayu Studio](https://studio.rayucode.com) attach to the
  live session from a browser tab: streamed deltas, tool approvals, plan
  approvals, prompts from your phone or another machine. The extension speaks
  the identical protocol as the CLI, so Studio cannot tell them apart — a
  terminal session and an editor session show up as the same kind of worker.
- **Telegram** — connect a session to a Telegram bot from the panel's Telegram
  connection flow (the `/telegram-bot` command is available in the composer as
  well). See [Telegram Bot](./16-telegram-bot.md).

## Extension commands

Beyond in-session slash commands, the extension contributes these VS Code
commands (Command Palette, prefix `Rayucode:`):

| Command | Does |
|---|---|
| `New Session` | Start another conversation (also the `+` in the panel header). |
| `Sign In` / `Sign Out` | Manage the Rayu account credential for this editor profile. |
| `Add to Rayu Context` | Explorer / editor / tab context menu: insert an `@`-mention. |
| `Add Terminal Selection to Prompt` | Terminal context menu: copy the selection into the composer. |
| `Send Feedback` | Report an issue or share feedback. |

## Limitations

- **Workspace trust is required.** The agent executes commands, edits files,
  and loads the workspace's `.env`, MCP servers, and plugins, so it is disabled
  in Restricted Mode. If Rayucode looks dead in a folder, VS Code is asking you
  to **trust the workspace** first — click "Trust" on the prompt, or run
  *Workspaces: Trust Workspace*.
- **Untrusted workspaces are unsupported** by design (`untrustedWorkspaces:
  false` in the extension manifest) — there is no reduced-capability mode.
- **Remote-SSH account sign-in may fail** as described above; use `/connect`
  with an API key there.
- Older VS Code (< 1.85) cannot install it — the extension declares
  `^1.85.0` as its floor.

## Troubleshooting

Quick pointers:

| Symptom | Try |
|---|---|
| Panel says "trust required" / no sessions start | Trust the folder (see Limitations). |
| Sign-in spins, then times out | Sign in within a few minutes; on Remote-SSH use `/connect` instead. If the browser never opens, use the "Copy sign-in link" button. |
| Hosted requests return 401 / "please sign in" | Re-run Sign In, or check your plan with the panel's provider setup — hosted models need a Rayu account ([plans](./18-subscription-plans.md)). |
| MCP server not connecting | Sidebar → MCP servers → reconnect; check the server works in the CLI first ([MCP](./08-mcp.md)). |

More on the [Troubleshooting](./10-troubleshooting.md) page.

## See also

- [Quickstart](./02-quickstart.md) — the same first session in the terminal
- [Subscription plans & what they include](./18-subscription-plans.md) — what
  your account covers in either surface
- [Providers](./03-providers.md) — hosted vs bring-your-own-key
- [Slash Commands](./07-slash-commands.md) — everything the engine understands
  in the composer
