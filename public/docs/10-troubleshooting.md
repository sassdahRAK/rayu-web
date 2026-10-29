# 10. Troubleshooting

First stop for any runtime problem: run `/doctor` (or `rayu doctor` from the
shell) and check the diagnostics log.

```bash
cat ~/.rayu/diagnostics.jsonl | jq .
RAYU_DIAGNOSTICS=1 rayu --print "hi"     # echo diagnostics to stderr
```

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

### Behind a proxy, or on an internal mirror

```bash
export HTTPS_PROXY=http://proxy.internal:3128
export RAYU_NPM_REGISTRY=https://npm.internal/repository/npm-proxy
curl -fsSL https://rayucode.com/install | bash
```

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
id is wrong. Base/code/embedding/OCR models (`codegemma`, `*-embedding`,
`*-ocr`, `starcoder`, `deplot`) return 404 on `/v1/chat/completions`.

**Fix:** switch to an instruction/chat model with `/model` (e.g.
`meta/llama-3.3-70b-instruct`, `deepseek-chat`). You can also clear a bad saved
choice:

```bash
# edit ~/.rayu/settings.json and set "model" to a chat model, or:
rayu --model meta/llama-3.3-70b-instruct
```

### API Error: 401 / 403 (bring-your-own-key provider)

**Cause:** missing/invalid API key for the active provider.

**Fix:** re-enter the key with `/connect`, or set the right env var
(`RAYU_OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `NVIDIA_API_KEY` …). Confirm the
active provider in `~/.rayu/providers.json` (`activeProvider`).

### 401 on Rayu-hosted models

**Cause:** your sign-in is stale or expired — hosted requests are authenticated
with the **account JWT** that `/login` stores (`~/.rayu/rayu-auth.json`), not
with an API key. Revoked keys or plan changes have the same effect.

**Fix:** re-run `/login` and complete the browser sign-in again. If you use a
rayucode.com **API key** instead of an account login (the `RAYU_API_KEY`
provider, signed up at rayucode.com), regenerate/verify that key in your
dashboard.

### "Not logged in · Run /login"

**Cause:** nothing is configured for the active path — no Rayu account sign-in
and no provider key.

**Fix:** run `/login` (Rayu account, hosted models on a plan), or `/connect`
to enter a provider API key. `/status` shows which provider and key source are
actually active — check it when a key you set doesn't seem to be reaching the
endpoint.

### API Error: 429

**Cause:** provider rate limit / quota. Not a Rayu bug — the request reached the
provider.

**Fix:** wait and retry, slow down requests, or switch provider/model. On
hosted plans a 429 means a plan pacing window (weekly / 5-hour) is full —
see [Credits & Limits](./19-credits-and-limits.md).

### "API Error: Connection error."

**Cause:** the base URL is unreachable (wrong URL, offline, DNS failure, or a
local server isn't running).

**Fix:** verify the provider's `baseURL` in `providers.json`; for `local`,
confirm the server is up and the URL ends with the right path (usually `/v1`).

## Model behaviour

### Wrong context window (e.g. shows 200k for a 1M model)

**Cause:** the model's context isn't in the known table and isn't configured.

**Fix:** set it — see [Models › Context windows](./04-models.md):

```bash
RAYU_CONTEXT_TOKENS=1000000 rayu
```

or add `modelContextWindows` to the provider in `providers.json`. A
`rayu_context.unknown_model` diagnostic is logged for unknown models.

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

## Building from source

### Build fails: "Could not resolve '@anthropic-ai/sdk'" (or similar)

**Cause:** incomplete/partial dependency install.

**Fix:**

```bash
rm -rf node_modules && bun install && bun run build
```

### `tsc` reports many errors but the build/run works

**Expected.** The forked source has many pre-existing type errors (implicit-any,
missing `.d.ts` for externalized optional deps). The source of truth is
`bun run build` + `bun test`, which are green; the Rayu-authored modules are
type-clean.

## VS Code extension (Rayucode)

### The panel stays empty / tells me to trust the workspace

**Cause:** the extension refuses to run in untrusted workspaces
(`capabilities.untrustedWorkspaces.supported = false`). The engine executes
commands, so VS Code's workspace trust is a hard gate.

**Fix:** click **Trust Workspace** on the prompt (or run
*Workspaces: Trust Workspace* from the Command Palette). The panel loads once
the folder is trusted.

### Sign-in never completes (the browser opens but nothing happens)

**Cause:** sign-in starts a **local loopback listener**
(`http://127.0.0.1:<port>`) and hands your browser that URL. When VS Code runs
remotely (Remote-SSH, WSL, containers) the listener lives on the **remote**
machine, and the local browser cannot reach it.

**Fix:**
- Remote-SSH: OAuth sign-in is **not supported** there. In the remote terminal
  run `/connect` and configure an API key instead — Rayucode picks up the
  shared credentials automatically.
- WSL/containers on your own machine: VS Code usually forwards the port for
  you (`asExternalUri`); if the page never completes, confirm the forwarded
  port under *Ports* in the panel, or open the printed URL from the machine
  the server runs on.

### The editor reloads or the panel dies during long sessions

**Cause:** the extension runs the engine as a child process, and a runaway
heap can take it down. By default each engine child gets a computed RAM cap
(50% of physical RAM spread over the live sessions, 512 MB–4 GB), so the
child OOMs alone and the next prompt auto-respawns with `--resume`.

**Fix:** if you hit "engine stopped unexpectedly" repeatedly on big sessions,
raise the child heap: set `RAYU_ENGINE_MAX_OLD_SPACE_MB` (a plain integer of
megabytes, e.g. `3072`) in your VS Code terminal environment
(`terminal.integrated.env.*`) or the shell VS Code was launched from.

## Upstream features not wired in this fork

Computer Use, Claude-in-Chrome, claude.ai login (Anthropic **account** OAuth —
the `/login` that works here signs in to your **Rayu** account), and the
claude.ai bridge / remote-control / teleport flow are inherited code without a
functioning backend. For remote access use [Web Bridge](./07-slash-commands.md)
(`/web-bridge`) or the [Telegram bot](./16-telegram-bot.md) instead; for models
use `/login` (hosted) or `/connect` (your own keys).

---

Still stuck? Capture the diagnostics entry and the on-screen error:

```bash
RAYU_DIAGNOSTICS=1 rayu --print --model <your-model> "hi" 2>&1 | tail -40
tail -5 ~/.rayu/diagnostics.jsonl
```
