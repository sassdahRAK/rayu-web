# 10. Troubleshooting

First stop for any runtime problem: run `/doctor` (or `rayu doctor` from the
shell). It checks your installation, settings, and connectivity and reports
what it finds.

## Installation problems

### `rayu: command not found` right after installing

The `PATH` change the installer made only applies to **new** shells. Open a new
terminal, or apply it to the current one:

```bash
export PATH="$HOME/.rayu/bin:$PATH"
```

On Windows, reopen PowerShell (the user `PATH` is read at process start).

### The installer says another `rayu` is earlier on my PATH

An older `npm install -g` copy is shadowing the new install, so `rayu` keeps
launching the old one. Remove it:

```bash
npm uninstall -g @rayu-dev/rayu-cli
which -a rayu        # confirm only ~/.rayu/bin/rayu remains
```

### `npm install -g` fails (EACCES, node-gyp, sharp, prebuild)

Use the installer instead — it needs no npm, no global prefix write access and
compiles nothing:

```bash
curl -fsSL https://rayucode.com/install | bash
```

If you must use npm, point it at a prefix you own rather than using `sudo`:

```bash
npm config set prefix ~/.npm-global
export PATH="$HOME/.npm-global/bin:$PATH"
npm install -g @rayu-dev/rayu-cli
```

### `checksum mismatch`

The download was corrupted or tampered with, and **nothing was installed**.
Retry; if it keeps happening on the same file, report it with the printed
expected/actual hashes.

### Alpine / musl, or no prebuilt runtime for my platform

The installer detects musl and uses a musl Node build. If none exists for your
architecture, install Node yourself and re-run:

```bash
apk add nodejs        # Alpine
curl -fsSL https://rayucode.com/install | bash
```

### Start over

```bash
curl -fsSL https://rayucode.com/install | bash -s -- --uninstall
rm -rf ~/.rayu        # also drops settings and credentials
curl -fsSL https://rayucode.com/install | bash
```

## API & provider errors

### API Error: 404

**Cause:** the selected model isn't a chat model on that endpoint, or the model
id is wrong. Specialized models (code completion, embedding, vision-only
variants) can return 404 on a chat endpoint.

**Fix:** switch to an instruction/chat model with `/model` (e.g.
`meta/llama-3.3-70b-instruct`, `deepseek-chat`). You can also start with a
known-good model for one run:

```bash
rayu --model meta/llama-3.3-70b-instruct
```

### API Error: 401 / 403 (bring-your-own-key provider)

**Cause:** missing, invalid, or expired API key for the active provider — or a
model the provider does not grant your key access to.

**Fix:** re-enter the key with `/connect`, then pick the model again with
`/model`. `/status` shows which provider is active, so check it when a key you
set doesn't seem to be reaching the endpoint.

### 401 on Rayu-hosted models

**Cause:** your Rayu sign-in is stale or expired, or your plan no longer
includes the model.

**Fix:** run `/login` and complete the browser sign-in again. If you use a Rayu
API key instead of an account sign-in, verify or regenerate that key on the
dashboard's API-keys page.

### "Not logged in · Run /login"

**Cause:** nothing is configured for the active path — no Rayu account sign-in
and no provider key.

**Fix:** run `/login` (Rayu account, hosted models on a plan), or `/connect`
to enter a provider API key. `/status` shows which provider and key source are
actually active.

### API Error: 429

**Cause:** provider rate limit / quota. Not a Rayu bug — the request reached the
provider.

**Fix:** wait and retry, slow down requests, or switch provider/model. On
hosted plans a 429 means a plan pacing window (weekly / 5-hour) is full —
see [Credits & Limits](./19-credits-and-limits.md).

### "API Error: Connection error."

**Cause:** the provider endpoint is unreachable — wrong base URL, no network,
DNS failure, or a local server that isn't running.

**Fix:** check your network, then review the provider's base URL under
**Provider setup** (or re-run `/connect`). For a local OpenAI-compatible server,
confirm it is running and that the URL ends with the right path (usually `/v1`).

## Model behaviour

### Wrong context window

**Cause:** the number shown comes from the model's advertised context window,
and some entries report a different limit than the model actually supports.

**Fix:** choose the matching model entry with `/model`; if the gauge is already
near the limit, run `/compact` or start a new session so the conversation stays
inside the real window.

### `/model` or `/connect` doesn't open

**Cause:** when typing a slash command, sending the whole string at once can be
treated as pasted text.

**Fix:** type the command normally (key by key) and press Enter. Ensure you're at
the prompt (past the trust dialog) first.

### The model over-calls tools / loops on simple prompts

**Cause:** weaker non-Claude models receive the full tool suite + system prompt
and may call tools eagerly. In non-interactive `--print` mode without
`--permission-mode bypassPermissions`, denied tools can cause retries.

**Fix:** for `--print` tool use, add `--permission-mode bypassPermissions` (sandbox
only). Interactively, you'll get permission prompts you can decline. Prefer
stronger instruct models for agentic tasks.

### A reasoning model replies with empty/blank output

**Cause:** reasoning models (`deepseek-reasoner`, Qwen/`gpt-oss`, o-series) spend
output tokens on hidden reasoning first. With a small `max_tokens` they can hit
the limit before producing the visible answer (`finish_reason: length`).

**Fix:** allow more output budget (the on-screen thinking confirms it's working).
OpenAI `o1`/`o3`/`o4`/`gpt-5` token/temperature params are handled automatically.

### Images aren't recognized

**Cause:** the selected model isn't a vision model — only vision models can read
images (pasted or returned by tools).

**Fix:** switch to a vision model with `/model`, e.g.
`meta/llama-3.2-11b-vision-instruct` (NVIDIA) or
`Qwen/Qwen3-VL-30B-A3B-Instruct-FP8` (Doubleword).

## MCP servers

### An MCP server won't start, or its tools don't appear

**Cause:** the server command failed to launch (bad path, missing runtime,
crashed on startup), or a project-scoped server declared in `.mcp.json` has not
been approved yet.

**Fix:** run `/mcp` to see each server's status, then enable it with
`/mcp enable <server>`. Run the configured command by hand to see its error
output. If `.mcp.json` changed and the approval choices are stale, run
`rayu mcp reset-project-choices`. Tools are exposed as `mcp__<server>__<tool>`.

See [MCP servers](./27-mcp.md) for setup, scopes and approval details.

## VS Code extension (RayuCode)

### The panel stays empty / tells me to trust the workspace

**Cause:** the extension runs commands and edits files, so VS Code's workspace
trust is a hard gate; the panel stays disabled in Restricted Mode.

**Fix:** click **Trust Workspace** on the prompt (or run
*Workspaces: Trust Workspace* from the Command Palette). The panel loads once
the folder is trusted.

### Sign-in never completes (the browser opens but nothing happens)

**Cause:** the browser sign-in callback can't reach the machine running the
extension. This commonly happens when VS Code runs remotely (Remote-SSH, WSL,
containers).

**Fix:**
- Remote-SSH: account sign-in is **not supported** there. In the remote terminal
  run `/connect` and configure an API key instead.
- WSL/containers on your own machine: confirm the forwarded port under *Ports*
  in the panel. If the page still never completes, switch to `/connect` with an
  API key.

### The editor reloads or the panel dies during long sessions

**Cause:** a very large conversation can exhaust the memory the background
engine is allowed to use.

**Fix:** run `/compact` or start a new session to shrink the context. The
extension restarts the engine automatically after an unexpected stop, so a
reload usually recovers the session.

## IDE connection

### `/ide` in the terminal doesn't connect

**Cause:** no running editor with the Rayu extension was detected, or the
terminal can't reach it. Only one Rayu instance can be connected to VS Code at
a time.

**Fix:** open the project folder in VS Code, Cursor, Windsurf, or a JetBrains
IDE with the Rayu extension installed, then run `/ide` (or start Rayu with
`--ide` to auto-connect). If a second Rayu session already holds the connection,
disconnect that one first.

See [IDE & terminals](./31-ide-and-terminals.md) for detection and
`/terminal-setup` details.

---

## Telegram

### I send messages from Telegram but nothing happens

**Cause:** a link record exists, but no running session is listening for it.
This happens when the session the chat was attached to has closed and nothing
else has picked the link up. The editor's Telegram card shows this as
**"Telegram is linked — not listening"** (as opposed to "Telegram is connected").

**Fix:**
- In the editor, open **Settings → Integrations → Telegram** and click
  **Drive this conversation** to attach the conversation on screen.
- Or reopen the session the chat was last attached to — it reconnects
  automatically. If that session is gone, the next editor conversation you open
  picks the link up on its own.
- In the terminal, run `/telegram-bot` to see the link state, or send
  `/sessions` + `/switch <n>` from the chat once a session is listening.

See [Telegram bot](./16-telegram.md) for the full connection and recovery flow.

### The pairing code expired / "Invalid or expired token"

**Cause:** pairing codes are single-use and live for 10 minutes. An old QR, a
reused code, or a typo all fail this way.

**Fix:** start a fresh pairing — `/telegram-bot` in the CLI, or **Generate QR**
in the editor's Telegram card — and press **Start** in Telegram right away.

### The shared bot says "sign in first"

**Cause:** the Rayu shared bot is managed by your Rayu account, so hosted mode
needs a signed-in session.

**Fix:** run `/login` (CLI) or use **Sign In** in the editor, then pair again.
Alternatively use your own @BotFather bot, which needs no Rayu sign-in.

### Telegram drives the wrong session

**Cause:** one chat drives exactly one session; with several open, the attached
one may not be the session you are looking at.

**Fix:** send `/sessions` from the chat to open the session picker, then tap the
right session (or use `/switch <n>`). `/status` shows which session is currently
attached.

### The editor shows "not connected" right after updating, but the CLI is connected

**Cause:** installing an update replaces the extension files, but it does **not**
restart the sessions already running — the open editor engines and any running
CLI keep using the old code until they restart. The Telegram connection is also
machine-wide and shared across Rayu accounts, so a stale process can leave the
shared link record out of sync.

**Fix, in order:**
1. Reload the VS Code window — Command Palette → **Developer: Reload Window** —
   so the editor starts engines from the new build.
2. Restart the CLI (stop and relaunch it; a `bun run` dev CLI picks up changes on
   restart).
3. Run `/telegram-bot` once in the CLI to reconnect. If the link already exists on
   the server this is instant, and it re-syncs the shared record so the editor
   shows connected too.

See [Telegram bot](./16-telegram.md) for how the machine-wide link works across
different Rayu accounts.

---

Still stuck? Run `/doctor` and report the on-screen error, the command you ran,
and what you expected to happen: `/feedback` sends it to the team.
