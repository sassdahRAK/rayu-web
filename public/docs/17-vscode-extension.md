# VS Code Extension (Rayucode)

Rayucode is the Rayu AI coding agent inside Visual Studio Code. It runs the same
engine, tools, MCP servers, and slash commands as the Rayu CLI, packaged as a VS
Code extension with its own sidebar, editor tabs, and review UI. The engine is
shared; the sign-in is not — see below.

## One engine, separate sign-ins

Rayucode runs the same agent as the terminal, but it keeps its **own account and
provider-key profile** in VS Code's extension storage. Signing in to the terminal
CLI does not sign in to the editor, and a provider key connected in one surface is
not available in the other. Each profile has its own credential lifecycle.

What both surfaces genuinely share, through `~/.rayu`:

- session history and transcripts — the editor's sessions list is the same history
  as the CLI's `/resume`
- `~/.rayu/config.json` and `~/.rayu/settings.json` (models, permissions, and other
  settings carry the "shared with the CLI" badge in Settings → General)
- skills, rules, and project instructions such as `RAYU.md`
- IDE discovery lockfiles (see [IDE & terminals](./31-ide-and-terminals.md))

> **Note:** If the terminal is signed in but the editor asks you to sign in, sign
> in again in the editor. That is expected: the two surfaces do not share logins.

## Install

Requirements: a current version of VS Code (the extension supports 1.85 and
newer) and a workspace folder you have trusted (see [Limitations](#limitations)).

The extension is published as **`RayuCode.rayucode`**. Any of these works:

| Route | How |
|---|---|
| One-click | [rayucode.com/download](https://rayucode.com/download) → "Install" on the VS Code Extension card. Uses the `vscode:extension/RayuCode.rayucode` protocol link, which opens your local VS Code with the install prompt ready. |
| Marketplace search | Open the Extensions view (`Ctrl+Shift+X` / `Cmd+Shift+X`), search **Rayucode**, publisher `RayuCode`. |
| Command line | `code --install-extension RayuCode.rayucode` |
| Platform VSIX | Download `rayucode-<version>-<platform>.vsix`. It carries a compiled engine at `bin/rayucode-engine` and a bundled `rg`, so it starts instantly and needs no Node.js. Recommended where a build exists for your platform. |
| Universal VSIX | Download `rayucode-<version>.vsix`. It runs `engine.mjs` on the Node.js that ships inside VS Code; use it only when no platform build exists for your platform. |

To install a VSIX by hand, run `code --install-extension <file>.vsix`, or use
**Extensions → … → Install from VSIX…**.

After install, a **monochrome Rayucode icon** appears in the Activity Bar (the
vertical icon strip on the side). VS Code tints that icon itself to match the
active theme, including high contrast, so it changes colour with your theme
rather than being fixed to one.

## First session

1. Click the Rayucode icon in the Activity Bar.
2. Sign in, or connect a provider key (see [Signing in](#signing-in)).
3. Click **New Session** — the `+` in the sidebar title bar, or the
   `Rayucode: New Session` command.
4. Type your task and press Enter.

The **first conversation lives in the sidebar**. Press `+` again and the next
conversation opens as an **editor tab**, while the sidebar conversation stays
where it is. Several tabs can run side by side, and switching tabs never
interrupts a turn in flight. Any tab can be moved back into the sidebar (VS Code
calls this adopting): adopting closes the tab but keeps the engine running, so
the conversation simply changes where it is shown.

### Sessions hub

The sidebar is the sessions hub:

- **Open now** lists live conversations above the history. Switch to one or close
  it — closing stops its engine.
- **History** groups stored sessions by calendar boundaries: **Today**,
  **Yesterday**, **Previous 7 Days**, **Previous 30 Days**, and **Older**. A
  search box filters by title.
- Resuming a history row opens it in an editor tab and asks the engine to continue
  that session (`--resume`).

Because history comes from the CLI's own session lister, the editor and the
terminal see the same sessions, titles, and order. Sessions started in another
git worktree of the same repository are included too.

## Signing in

A turn needs *either* a signed-in Rayu account *or* a connected provider key.

### Path 1 — Rayu account (hosted models)

Use the sidebar prompt or the `Rayucode: Sign In` command. Your browser opens the
Rayu sign-in page; approve there and the editor picks up the credential. Progress
appears in a notification and the wait is cancellable. The extension gives up
with a clear message after about six minutes. If the browser cannot open, a
**Copy sign-in link** action lets you paste the URL into a browser yourself.

With a Rayu account you get hosted models billed in credits — see
[Subscription plans](./18-subscription-plans.md). `Rayucode: Sign Out` forgets the
editor's credential; it does not affect the terminal CLI's separate session.

### Path 2 — bring your own API key

Run `/connect` in the session composer (or open **Provider setup** in the
sidebar) and follow the picker — the same flow as the CLI. Choose a provider,
paste your key, and the session runs against that provider directly. The key is
stored in the editor's own provider profile, not in chat history.

### Remote-SSH note

Account sign-in needs a browser to reach a callback on the machine running the
extension host. Over **Remote-SSH** the extension asks VS Code to forward the
callback port, which works in many setups but can still time out when the sign-in
site cannot reach the forwarded port. The reliable path on remote workspaces is
**API-key setup with `/connect` in the extension composer** — not in the remote
terminal, which is a separate profile. See
[Troubleshooting](./10-troubleshooting.md) for details.

## Panel tour

### Sidebar

The sidebar view, "Sessions", is the control hub:

- **Session list and history** — start, switch between, resume, and close
  conversations (see [Sessions hub](#sessions-hub)).
- **Background tasks** — long-running tool work and delegated agents with their
  progress.
- **Sign-in state** and provider setup.
- **Settings gear** in the title bar, next to `+` (see [Settings](#settings)).

### Composer

The composer at the bottom of every conversation supports:

- **Slash-command palette** — type `/` to get the command list, the same commands
  the CLI has.
- **`@` file mentions** — type `@` to reference workspace files and folders; the
  engine expands them into context.
- **Context gauge** — a small ring showing how full the context window is, sitting
  in the composer beside the other controls that shape your next message (not in
  the panel header). It turns amber at 75% and red at 90%, and marks a stale
  reading with `~`.
- **Attachments** — paste images or attach to a running CLI session (see below).

## Permission modes

A pill in the composer shows the current mode. Press **Shift+Tab** to cycle
through the modes, least to most permissive, then back to the start:

| Mode | What it allows |
|---|---|
| **Ask** (default) | Asks before running any tool that changes something. |
| **Auto-edit** | Applies file edits without asking; still asks before running commands. |
| **Plan** | Investigates and runs read-only tools without asking, then writes a plan. It refuses project-changing calls — file edits outside the plan file, and commands that change files, git state, or dependencies — and asks the model to put the change in the plan instead. |
| **Full Manage** | Runs all non-interactive tools without asking. |
| **Orchestrator** | Full access for delegated workers; the main agent only coordinates. |

When a plan is ready, an **approval card** renders it as markdown. For a plan
from this panel's own engine you get one approve button per mode — **Approve ·
Ask**, **Approve · Auto-edit**, and **Approve · Orchestrator** (the primary
choice) — plus **Keep planning** to deny and keep working. A plan mirrored from
an attached CLI session keeps a single **Approve plan** button, because that
session applies its own plan-exit rule.

Permission cards offer **Deny**, **Allow once**, and **Always allow**. Deny is
placed first and no button is pre-selected, so a stray Enter cannot approve a
command you have not read. Plan cards deliberately have no "Always allow".

### Review cards (keep / undo)

When the agent changes files, a review card appears in the transcript listing the
changed files. Open any file to see a **side-by-side diff** — the "before" side is
the exact snapshot Rayu recorded before editing (not git HEAD), so your own
uncommitted changes never show up as if Rayu made them.

- **Keep** / **Undo** work **per file** or in bulk. They run the agent's own
  `/keep` and `/undo` commands, including the protection that refuses to undo a
  file you have since edited by hand.
- Each session tab keeps its own review state, so two conversations editing the
  same file diff independently.

## Adding context from anywhere in the editor

| Action | Where |
|---|---|
| **Add to Rayu Context** | Right-click a file or folder in the Explorer, a selection in an editor, or an editor tab's title menu. Inserts an `@`-mention into the active conversation's composer. |
| **Add Terminal Selection to Prompt** | Right-click a selection in the integrated terminal. Copies the selection via the editor's copy command, quotes it into the composer, then **restores your previous clipboard**. With nothing selected it tells you instead of pasting stale text. |
| **Rayucode Context** pane | In the Explorer, drag files or folders onto this collapsed pane. It accepts a plain drag with no modifier. Hide it with `rayucode.contextDropView`. |
| Drag onto the chat | A plain drag from the Explorer cannot reach the chat webview — VS Code blanks the panel's pointer events during that drag. Hold **Shift** while dragging, or use the Rayucode Context pane or the context-menu command. |
| Paste an image | Paste from the clipboard into the composer (or drag an image file). PNG, JPEG, GIF, and WebP are supported; the model must be able to see images. |

## Keyboard shortcuts

| Shortcut | Does |
|---|---|
| `Enter` | Send the message (or queue it during a running turn). |
| `Shift+Enter` | Insert a newline. |
| `Ctrl+Enter` (`Cmd+Enter` on macOS) | Steer: interrupt the current turn and send this message now. |
| `Shift+Tab` | Cycle permission modes (see above). |
| `Ctrl+O` (`Cmd+O`) | Toggle detailed tool output: show every tool row's fields and output, or return to the one-line summaries. |

The extension contributes no global VS Code keybindings, so these apply only
while focus is in the Rayucode panel or composer.

## Attach to a terminal session

You do not have to choose between the terminal and the editor. The composer's
**attach** control lists Rayu CLI sessions running in the same workspace — the
same registry of running CLI sessions the terminal maintains, the per-session
files under `~/.rayu/sessions/`. Pick one to mirror it:

- streamed answers and thinking appear in the panel as they happen;
- prompts and permission requests are mirrored **both ways**, and approving in
  either surface dismisses the card in the other (each decision resolves exactly
  once);
- the terminal keeps working the whole time — the panel is a second window onto
  the same session, not a takeover.

Detach from the control when you are done; prompts you send from the panel are
queued into the attached session.

## Settings

Three settings live in VS Code's own settings UI (all machine-scoped where noted).
The rest of Rayu's configuration is edited in the Rayucode Settings tab so the
terminal CLI sees the same values.

| VS Code setting | Default | Meaning |
|---|---|---|
| `rayucode.engine.path` | empty | Run this engine instead of the bundled one: an absolute path to a `.mjs`/`.cjs`/`.js` script (run with the editor's Node) or a compiled engine executable. Machine-scoped; takes effect after a window reload. |
| `rayucode.engine.maxMemoryMB` | automatic | Most memory each engine (one per open conversation) may use, in MB, minimum 512. When an engine reaches it, it restarts and your next message continues the conversation. Machine-scoped. |
| `rayucode.contextDropView` | `true` | Show the **Rayucode Context** pane in the Explorer. |

The **Settings tab** is opened by the gear in the sidebar title bar, the
`Rayucode: Open Settings` command, or the Accounts menu. It has five sections:

| Section | What is there |
|---|---|
| **General** | Permission mode, language, output style, auto-compact, and prompt suggestions. Rows shared with the CLI carry a badge and write to the same files the terminal reads. |
| **Models** | The model list and which model the next turn uses. |
| **Account** | Profile, plan, credits, usage limits, this month's feature usage, and your devices. Signed-in only. |
| **Integrations** | Telegram, Studio Remote, and Rayu's GitHub Actions workflows (see [Remote features](#remote-features-from-the-extension)). |
| **About** | Which engine, ripgrep, platform, and memory limit this window is using. |

Additional places to manage the account:

- A **credits item in the status bar** when you are signed in; click it to open
  Settings → Account.
- A **Rayu entry in VS Code's Accounts menu** for sign-in and sign-out.

## Remote features from the extension

- **Web Bridge (Studio Remote)** — run `/web-bridge` in a session, or turn on
  Studio Remote under Settings → Integrations, to let Rayu Studio attach to the
  live session from a browser tab: streamed deltas, tool approvals, plan
  approvals, and prompts from your phone or another machine. The connection is
  outbound from the extension and dies with the session. Pairing with a QR code is
  available from the same card.
- **Telegram** — open **Settings → Integrations → Telegram** and connect the Rayu
  shared bot (scan a QR) or your own @BotFather bot (paste its token). Once linked,
  send prompts from Telegram, watch replies stream, and approve tools from your
  phone. The link is stored in `~/.rayu/telegram.json` and is shared with the
  terminal CLI. The card shows whether a session is actually listening: if it says
  **"Telegram is linked — not listening"**, click **Drive this conversation** to
  attach the conversation on screen. Full walkthrough:
  [Telegram bot](./16-telegram.md).

## Extension commands

Beyond in-session slash commands, the extension contributes these VS Code
commands. In the Command Palette the category prefix is **`Rayucode:`** (the
Marketplace ID remains `RayuCode.rayucode`).

| Command | Does |
|---|---|
| `Rayucode: New Session` | Start another conversation (also the `+` in the sidebar title bar). |
| `Rayucode: Open Settings` | Open the Settings tab, optionally at a named section. Also the gear in the sidebar title bar. |
| `Rayucode: Sign In` / `Rayucode: Sign Out` | Manage the editor's Rayu account credential. |
| `Rayucode: Add to Rayu Context` | Explorer / editor / tab context menu: insert an `@`-mention. |
| `Rayucode: Add Terminal Selection to Prompt` | Terminal context menu: copy the selection into the composer, restoring the clipboard afterwards. |
| `Rayucode: Send Feedback` | Report an issue or share feedback. |

## Limitations

- **Workspace trust is required.** The agent executes commands, edits files, and
  reads the workspace's `.env`, MCP servers, and plugins, so it is disabled in
  Restricted Mode. If Rayucode looks dead in a folder, VS Code is asking you to
  **trust the workspace** first — click "Trust" on the prompt, or run
  *Workspaces: Trust Workspace*.
- **There is no reduced-capability mode** for an untrusted folder; trust the
  workspace or use the terminal.
- **Remote-SSH account sign-in may fail** as described above; use `/connect` with
  an API key in the extension composer there.
- **The editor profile is separate from the terminal.** Signing in or connecting
  a key in one surface does not change the other.

## Troubleshooting

Quick pointers:

| Symptom | Try |
|---|---|
| Panel says "trust required" / no sessions start | Trust the folder (see [Limitations](#limitations)). |
| Sign-in spins, then times out | Finish in the browser within a few minutes; the wait is about six minutes. On Remote-SSH use `/connect` with an API key instead. If the browser never opens, use the **Copy sign-in link** action. |
| Terminal works but the editor asks you to sign in | Sign in to the editor separately; the profiles are independent. |
| Hosted requests return 401 / "please sign in" | Re-run `Rayucode: Sign In`, or check your plan — hosted models need a Rayu account ([plans](./18-subscription-plans.md)). |
| Telegram messages get no answer | The card says "linked — not listening": click **Drive this conversation**, or reopen the session the chat was attached to ([Telegram](./16-telegram.md)). |
| Dropping a file on the chat does nothing | Hold **Shift**, or use the Rayucode Context pane / *Add to Rayu Context*. |

More on the [Troubleshooting](./10-troubleshooting.md) page.

## See also

- [Quickstart](./02-quickstart.md) — the same first session in the terminal
- [IDE & terminals](./31-ide-and-terminals.md) — `/ide`, `/terminal-setup`, and
  running Rayu in the integrated terminal
- [Keyboard & input](./22-keyboard-and-input.md) — the terminal's keybindings
- [Permissions & plan mode](./23-permissions-and-plan-mode.md) — how modes and
  approvals work in the CLI
- [Telegram bot](./16-telegram.md) — drive either surface from your phone
- [Subscription plans & what they include](./18-subscription-plans.md) — what
  your account covers in either surface
- [Providers](./03-providers.md) — hosted vs bring-your-own-key
- [Slash Commands](./07-slash-commands.md) — everything the agent understands in
  the composer
