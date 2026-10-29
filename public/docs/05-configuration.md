# 5. Configuration

Rayu is configured from four places, roughly in order of "how you touch them":

1. **`/config`** — the in-session settings panel (easiest).
2. **Settings files** — JSON files that merge in a fixed hierarchy (below).
3. **Memory files** — `RAYU.md` / `AGENTS.md` instructions the model reads.
4. **Environment variables** — endpoints, opt-outs, provider API keys
   (full table in [API keys & credentials](./15-api-keys.md)).

## Config home directory

All user state lives in a single **config home**:

1. **`RAYU_CONFIG_DIR`** — explicit override (isolated/throwaway config).
2. **`~/.rayu`** — the default.

```bash
RAYU_CONFIG_DIR=/tmp/rayu-test rayu   # run with a scratch config
```

`~/.rayu` holds (among others):

| Path | Purpose | Notes |
|------|---------|-------|
| `settings.json` | Your user settings | see below |
| `config.json` | App state Rayu manages for you (UI prefs, MCP server toggles, subagent model selections) | normally edited only via commands like `/mcp`, `/subagent_models` |
| `providers.json` | Connected providers and their API keys | mode `0600` — secrets, see [Providers](./03-providers.md) |
| `rayu-auth.json` | Rayu account token (after `/login`) | mode `0600` |
| `rayu-entitlements.json` | Cached plan entitlements | mode `0600` |
| `telegram.json` | Telegram bot link | mode `0600` |
| `plans/` | Session plan files | `plansDirectory` to relocate |
| `projects/` | Per-project session transcripts | retention: `cleanupPeriodDays` (default 30) |
| `skills/`, `agents/` | User skills and agent definitions | |
| `diagnostics.jsonl` | Recorded diagnostics | see [Privacy](./09-diagnostics-privacy.md) |

## Settings file hierarchy

Settings are JSON files merged in this order — **later sources override
earlier ones per key** (permission rule and allowlist arrays merge instead of
replacing). The highest tier is what enterprise administrators use to pin
policy.

| # | File | Scope | Notes |
|---|------|-------|-------|
| 1 | `~/.rayu/settings.json` | User (all projects) | created by `/config` |
| 2 | `.rayu/settings.json` | Project (checked in) | team-shared; applies once you trust the folder |
| 3 | `.rayu/settings.local.json` | Project-local (personal) | your overrides for this repo; add to `.gitignore` |
| 4 | `managed-settings.json` (+ `managed-settings.d/*.json`) | Managed / enterprise | **highest precedence**; admin-owned |

The managed directory is platform-standard and requires admin rights to
write: `/etc/rayu/` (Linux), `/Library/Application Support/Rayu/` (macOS),
`C:\Program Files\Rayu\` (Windows). Drop-in files in `managed-settings.d/`
merge alphabetically on top of `managed-settings.json`. Some organizations
also deliver remote managed settings from their device-management API.

Two escape hatches for the hierarchy: `rayu --settings <file-or-json>` layers
extra settings onto one run, and `rayu --setting-sources user,project,local`
restricts which files load at all.

## Key settings in `settings.json`

Every key is optional; unknown or invalid keys are ignored (and kept in the
file so you can fix them). The complete, validated list lives in the JSON
schema (`$schema` below points at it). Commonly used keys:

| Key | Type | Meaning |
|-----|------|---------|
| `model` | string | Default model for sessions. |
| `availableModels` | string[] | Allowlist of selectable models (managed settings, typically). |
| `permissions.allow` / `.deny` / `.ask` | rule[] | Tool permission rules, e.g. `"Bash(git:*)"`, `"Edit(~/.rayu/**)"`. |
| `permissions.defaultMode` | enum | Starting permission mode: `default`, `acceptEdits`, `plan`, `dontAsk`, `bypassPermissions`, `fullManage`, `orchestrator`. |
| `permissions.additionalDirectories` | string[] | Extra directories inside permission scope. |
| `hooks` | object | Commands/scripts to run before or after tool events (`/hooks` to inspect). |
| `env` | object | Environment variables to set inside Rayu sessions. |
| `statusLine` | object | Custom status line: `{ "type": "command", "command": "..." }` (`/statusline`). |
| `outputStyle` | string | Output style for responses (`/config` preferred). |
| `language` | string | Preferred response language, e.g. `"spanish"`. |
| `sandbox` | object | Bash sandboxing policy (`/sandbox`). |
| `worktree.symlinkDirectories` / `.sparsePaths` | string[] | Symlink big dirs (e.g. `node_modules`) into worktrees; sparse-checkout monorepos (`-w`). |
| `otelHeadersHelper` | string | Script that outputs OpenTelemetry headers. |
| `enabledPlugins` | object | Enabled plugins, keyed `plugin@marketplace`. |
| `apiKeyHelper` | string | Script that outputs an auth value. |
| `attribution` | object | Custom commit/PR attribution text. |
| `cleanupPeriodDays` | number | Transcript retention (default 30; `0` disables persistence). |
| `plansDirectory` | string | Where plan files are saved (default `~/.rayu/plans/`). |
| `effortLevel` | enum | Persisted effort: `low`, `medium`, `high`. |
| `alwaysThinkingEnabled` | boolean | Master switch for model thinking. |
| `agent` | string | Run the main thread as a named agent. |
| `autoMemoryEnabled` / `autoMemoryDirectory` | bool / string | Cross-session auto memory. |
| `claudeMdExcludes` | string[] | Glob/path patterns of memory files to skip loading. |
| `brandGlyph` / `spinnerStyle` | string | Brand mark glyph and spinner animation (`/brandmark`). |
| `respectGitignore` | boolean | Whether the `@` file picker honors `.gitignore` (default true). |

Example:

```json
{
  "$schema": "https://json.schemastore.org/rayu-settings.json",
  "model": "deepseek-v4-flash",
  "permissions": {
    "allow": ["Bash(git:*)", "Read(./docs/**)"],
    "deny": ["Read(./.env)", "Read(./secrets/**)"],
    "defaultMode": "acceptEdits"
  },
  "hooks": {},
  "cleanupPeriodDays": 90
}
```

## Provider config (`providers.json`)

Connected providers — API keys, base URLs, default/small/fast models, context
overrides, subagent/image/video model selections — are stored in
`~/.rayu/providers.json` with mode `0600`. You normally manage it through
`/connect`, `/model`, and `/subagent_models`; the full shape and security
story are in [Providers](./03-providers.md) and
[API keys & credentials](./15-api-keys.md).

## Memory files: `RAYU.md` & `AGENTS.md`

Memory files are standing instructions the model reads at startup. Rayu
collects them in this order (later = higher priority):

| Tier | Location | Use |
|------|----------|-----|
| Managed | `/etc/rayu/RAYU.md` (platform path) | Global instructions for every user on the machine |
| User | `~/.rayu/RAYU.md` | Your private instructions across all projects |
| Project | `RAYU.md`, `AGENTS.md`, `CLAUDE.md`, `.rayu/RAYU.md`, `.rayu/rules/*.md` — searched from the current directory up to the root | Checked-in team conventions |
| Local | `RAYU.local.md` | Your private per-project notes (keep it out of git) |

- When project `RAYU.md` and `AGENTS.md` conflict, `RAYU.md` takes precedence.
- Any memory file can pull in others with `@path` includes
  (`@./file`, `@~/file`, `@/abs/path`).
- `/init` generates a starter project `RAYU.md`; `/memory` opens the memory
  files for editing; `claudeMdExcludes` in settings skips specific files.
- `--bare` disables memory-file discovery entirely.

## Build variants (feature flags)

Some commands (e.g. proactive/assistant mode, swarm features, remote-control
bridges) are **compile-time** features: each release bundle is built with a
fixed flag list, and disabled commands are stripped from the binary rather
than hidden. The standard published Rayu build enables the self-contained
features only, so a handful of commands you see mentioned elsewhere simply
won't exist in your `rayu`. `/help` in your session shows the live truth, and
`rayu --version` plus [the docs](./07-slash-commands.md) cover the standard
build.

Plan-entitlement gating (paid features such as Telegram, orchestrator, image
and video generation) is a **separate, runtime** mechanism — see
[Subscription plans](./18-subscription-plans.md).

## Environment variables (quick list)

| Variable | Effect |
|----------|--------|
| `RAYU_CONFIG_DIR` | Override the config home (default `~/.rayu`). |
| `RAYU_AUTH_CONFIG_DIR` | Separate directory for credentials/providers only. |
| `USE_RAYU_OAUTH` | `false` opts out of Rayu account login (published builds default to login required). |
| `RAYU_API_URL` / `RAYU_GATEWAY_URL` / `RAYU_WEB_URL` / `RAYU_STUDIO_URL` | Override service endpoints (dev/self-host). |
| `RAYU_SIMPLE` | `1` = minimal mode (what `--bare` sets). |
| `RAYU_API_KEY` | Hosted API key (`rayu_sk_live_…`) — auto-imports the `rayu` provider. |
| `*_API_KEY` (per provider) | BYOK keys, auto-imported from env and a local `.env` — full table in [API keys](./15-api-keys.md). |

Next: [CLI Reference →](./06-cli-reference.md)
