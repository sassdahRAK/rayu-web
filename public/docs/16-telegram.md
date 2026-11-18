# 16. Telegram bot

Drive your Rayu sessions from Telegram: send prompts from your phone, watch the
answer stream back live, and approve tool executions without touching your
computer. The same link works for the terminal CLI and the
[RayuCode VS Code extension](./17-vscode-extension.md) — they share one engine
and one Telegram link.

> **Plan access:** the Telegram bot is included on paid plans (Basic and up).
> See [Subscription plans](./18-subscription-plans.md) → "Feature access by plan".

## What you can do from the chat

- **Send prompts** — plain text becomes a new turn in the attached session.
- **Watch responses stream** — the reply appears as one message that updates
  live, then finishes with a summary of the tools used.
- **Approve or deny tools** — file writes and shell commands arrive as cards
  with inline buttons, mirroring the permission prompt on your machine.
- **Answer questions and approve plans** — interactive question cards and plan
  approval work the same way as in the terminal.
- **Send photos** — images are delivered to the session as visual context.
- **Stop a turn** — tap the ⛔ Stop button on a running reply, or send
  `/interrupt`.

## Connect from the CLI

Run `/telegram-bot` in any session and choose how to connect:

### Option 1 — Rayu shared bot (recommended)

No bot to create. Rayu runs the bot for you:

1. Sign in first (`/login`) — the shared bot is managed by your Rayu account.
2. Run `/telegram-bot` and pick the shared bot (the default).
3. Scan the QR code with your phone, or open the deep link it shows.
4. Telegram opens the bot with a pairing code — press **Start** (it sends
   `/start <code>`).
5. The terminal confirms the link. Send any message to drive the session.

### Option 2 — your own bot (BYO)

Peer-to-peer: messages go straight between your bot and your machine, with no
middleman.

1. In Telegram, message **@BotFather**, send `/newbot`, and copy the token.
2. Run `/telegram-bot`, press **b** to choose your own bot, and paste the token.
   Rayu verifies it with Telegram before saving.
3. Open the `https://t.me/<your-bot>?start=…` link shown (or scan its QR).
4. Press **Start** in Telegram. The terminal confirms the link.

Pairing codes are **single-use, valid for 10 minutes, and work only in private
chats** — a group cannot pair with your machine.

## Connect from the VS Code extension

1. Open the RayuCode panel → **Settings** → **Integrations** → **Telegram**.
2. Choose **Rayu shared bot** (requires a signed-in Rayu account) and click
   **Generate QR**, or choose **Your own bot token** and paste it.
3. Scan the QR / open the deep link and press **Start** in Telegram.
4. The card flips to connected and the conversation on screen attaches to the
   chat. A turn already running is never interrupted — the attach happens after
   it finishes.

The BYO token is write-only: it is verified, saved to your local config, and
never shown again in the panel.

## Commands you can send from Telegram

These commands are built into the bridge and always work from the chat:

| Command | Does |
|---|---|
| `/interrupt` | Stop the running turn immediately (like pressing Esc). Aliases: `/cancel`, `/esc`, `/abort`. |
| `/sessions` | Open the session picker — a card listing every open session with a tap-to-switch button. |
| `/switch` | Open the same session picker. `/switch <n>` still switches directly by number. |
| `/status` | Show which session Telegram is currently driving. |
| `/model` | Open the model picker — a card listing models ten at a time; tap one to switch. `/model <name>` still sets it directly. |
| `/connect` | Connect a provider and select a model, step by step. |
| `/provider` | List configured providers. |
| `/disconnect` | Unlink this chat from your machine (also `/stop`). |

Any other [slash command](./07-slash-commands.md) that can run without the
terminal UI is forwarded to the attached session. Commands that render
interactive terminal UI (pickers, dialogs), commands that declare they need an
interactive session, and the sensitive `/logout` are refused on purpose —
along with `/telegram-remote-uninstall`, which must stay terminal-only.

## Multiple sessions

One chat drives **exactly one session at a time**. With several sessions open
(terminals, editor conversations), send `/sessions` (or `/switch`) to open the
**session picker**:

- A single card lists every open session with its name, folder, and status
  (⚙️ busy, ⏳ waiting, 💤 idle). The session you are currently driving is marked
  ➡️ **attached**.
- **Tap a session's button to switch** — the chat immediately starts driving it,
  and the card is replaced by a confirmation. No need to type a number.
- **🔄 Refresh** re-reads the list in place (sessions opened or closed since you
  looked); **✖️ Close** dismisses the card.
- Sessions with no local IPC listener are listed but have no button — they can't
  be driven from Telegram (they're still usable at their own terminal).

Prefer typing? `/switch <n>` still works, using the numbers shown by the picker.
With only one session open, it is attached automatically. The session you attach
to is remembered: reopening it reconnects the chat without pairing again.

The link is **machine-wide and shared between the CLI and the editor** — a link
made in either surface works in both. Only one process polls Telegram at a time;
the others stay reachable through the picker.

## Changing the model

Send `/model` (no argument) to open the **model picker**:

- A card lists the available models **ten at a time**, one button per model. The
  model you're currently using is marked ✅.
- **Tap a model to switch** — the choice is saved and applied to the session the
  chat is driving, and the card is replaced by a confirmation.
- **Next ➡️ / ⬅️ Prev** walk through the rest of the catalog; **✖️ Close**
  dismisses the card. The header shows which range you're viewing (e.g.
  "11–20 of 42").

Models come from every configured provider, with the Rayu-hosted models first.
Prefer typing, or need a model that isn't listed? `/model <name>` sets it
directly, and `/model <name> <provider>` picks the provider explicitly.

## Using different Rayu accounts in the CLI and the editor

The Telegram connection belongs to the **computer**, not to one Rayu account.
The CLI and the editor can be signed into **different Rayu accounts** and still
share a single Telegram link: connect in either surface and the other shows
**connected** too, and `/switch` can hand the chat to any session on the machine.

A hosted link is paired to one Rayu account on the server, so Rayu records which
account **owns** the link:

- The owning account's running process is the one that listens for messages and
  drives the chat.
- A surface signed into a *different* account still shows the link and can route
  the chat to its sessions with `/switch`, but it never takes over or clears a
  link it doesn't own — so one surface can't disconnect the other.

If the link's local record is ever lost, the live connection **restores it
automatically** from the server, so the editor keeps showing connected while the
owning surface is running.

> After updating the CLI or the extension, **restart the CLI and reload the VS
> Code window** (`Developer: Reload Window`) so the new code is actually running,
> then run `/telegram-bot` once to reconnect. Installing an update alone does not
> restart sessions that are already open.

## Connection status and recovery

A link record and a live connection are two different things, and the editor's
Telegram card tells them apart:

| Card says | Meaning |
|---|---|
| **Telegram is connected** | A running session is listening; messages are answered. |
| **Telegram is linked — not listening** | The link exists, but no running session is polling — messages would not be answered. |

If you see **"not listening"**:

- Click **Drive this conversation** to attach the conversation on screen. Its
  engine restarts (after any running turn ends) and starts listening.
- Or simply open the conversation the chat was last attached to — it reconnects
  automatically.
- If that session is gone for good, the next editor conversation you open
  **picks the link up automatically**, so the chat recovers without re-pairing.

In the terminal, `/telegram-bot` shows the same link state, and reopening the
remembered session reconnects it.

## Disconnecting

Any of these unlinks the chat:

- Send `/disconnect` (or `/stop`) **from the linked Telegram chat**.
- Run `/disconnect-telegram` in the CLI.
- Click **Disconnect Telegram** in the editor's Integrations card.

Disconnecting clears the link and the reconnect memory — reopening old sessions
will not quietly re-establish it. Pair again with `/telegram-bot` (or the
editor card) to reconnect.

## Security and privacy

- **Only your linked private chat can drive the machine.** Every other chat is
  ignored; links made from groups are refused and revoked.
- **The pairing code is the only gate**: single-use, 10-minute expiry, limited
  wrong guesses, constant-time comparison.
- **The bot has the same power as your terminal session** — it can run tools,
  edit files, and execute commands under your permission mode. Treat the linked
  chat like your keyboard: keep your Telegram account secured (two-step
  verification recommended).
- **Hosted mode** relays messages through Rayu's backend (that is how the shared
  bot works). **BYO mode** talks to Telegram directly — nothing passes through
  Rayu's servers.
- **Remote uninstall is off by default.** `/uninstall` from Telegram only works
  if you explicitly enable `/telegram-remote-uninstall` at the machine, and even
  then it requires naming the device and a confirmation code.
- Bot tokens and link config are stored locally with owner-only permissions
  (`~/.rayu/telegram.json`, mode `0600`).

## Troubleshooting

| Symptom | Try |
|---|---|
| Messages sent from Telegram get no answer | Check the card: "linked — not listening" means no session is polling — click **Drive this conversation** or reopen the attached session. See [Troubleshooting](./10-troubleshooting.md) → "Telegram". |
| "Pairing code expired" | Codes live 10 minutes. Generate a new QR / start the pairing again. |
| Bot says "Invalid or expired token" | The code was already used, expired, or mistyped. Start a fresh pairing. |
| Shared bot says "sign in first" | Hosted mode needs a signed-in Rayu account: `/login` (CLI) or Sign In (editor). |
| Chat drives the wrong session | Send `/sessions` and tap the right session in the picker (or `/switch <n>`). |
| Linked the wrong bot / bot changed | Disconnect and pair again; Rayu detects a changed bot and asks you to re-pair. |
| Editor shows "not connected" right after an update, though the CLI is connected | The update isn't running yet: reload the VS Code window and restart the CLI, then run `/telegram-bot` once to reconnect (see "Using different Rayu accounts" above). |

More on the [Troubleshooting](./10-troubleshooting.md) page.

## See also

- [VS Code extension](./17-vscode-extension.md) — the editor surface that shares this link
- [Slash commands](./07-slash-commands.md) — what the agent understands, in the chat or the composer
- [Subscription plans](./18-subscription-plans.md) — which plans include the Telegram bot
- [Configuration](./05-configuration.md) — where local settings live
