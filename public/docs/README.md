# Rayu Documentation

> **Browse online:** https://rayucode.com/docs

Rayu is a terminal AI coding agent **and** a VS Code extension (Rayucode) built on the same engine.
Sign in with a Rayu account for hosted models on a plan (`/login`, plans at
[rayucode.com/plans](https://rayucode.com/plans)) — or bring your own API key for any provider:
Anthropic, OpenAI, NVIDIA, DeepSeek, Kimi, Gemini, Bedrock, Azure, Copilot, OpenRouter, local
Ollama, and more.

> Educational/research. Not affiliated with or endorsed.

## Documentation map

| #  | Document | What's inside |
|----|----------|---------------|
| 1  | [Installation](./01-installation.md) | Install script, npm (`@rayu-dev/rayu-cli`), updating, uninstalling |
| 2  | [Quickstart](./02-quickstart.md) | Sign in, pick a hosted model, first task — plus the bring-your-own-key path |
| 3  | [Providers](./03-providers.md) | Rayu-hosted vs BYOK; every provider preset, `/connect`, where keys are stored |
| 4  | [Models](./04-models.md) | `/model` picker, hosted catalog, provider-qualified ids, subagent & media models |
| 5  | [Configuration](./05-configuration.md) | Settings hierarchy, `~/.rayu`, environment variables, `RAYU.md` / `AGENTS.md` |
| 6  | [CLI Reference](./06-cli-reference.md) | Flags, headless print mode, subcommands, background sessions |
| 7  | [Slash Commands](./07-slash-commands.md) | Every in-session command, grouped by category |
| 8  | [MCP](./08-mcp.md) | Model Context Protocol server management |
| 9  | [Diagnostics & Privacy](./09-diagnostics-privacy.md) | `rayu doctor`, the diagnostics log, telemetry and network posture |
| 10 | [Troubleshooting](./10-troubleshooting.md) | Common errors and fixes, including sign-in and VS Code extension issues |
| 11 | [Codebase Knowledge Graph](./11-knowledge-graph.md) | Local codebase indexing and tracing via the `/graphify` skill |
| 12 | [Orchestrator](./12-orchestrator.md) | Delegation mode: planner / Explore / general-purpose background workers |
| 13 | [Image & Video Generation](./13-image-generation.md) | `GenerateImage` / `GenerateVideo` tools, `/generate-image`, `/image-editor`, `/image-video` |
| 14 | [Building binaries](./14-binaries.md) | Cross-platform standalone executables and packages |
| 15 | [API Keys & Env Vars](./15-api-keys.md) | `RAYU_API_KEY`, provider key variables, base-URL overrides |
| 16 | [Telegram Bot](./16-telegram-bot.md) | Drive a CLI or VS Code session remotely from Telegram |
| 17 | [VS Code Extension](./17-vscode-extension.md) | Rayucode: install, sign-in, panel tour, limitations |
| 18 | [Subscription Plans](./18-subscription-plans.md) | Free / Basic / Pro / Plus / Max: credits, gated features, hosted-model access |
| 19 | [Credits & Limits](./19-credits-and-limits.md) | Pacing windows, concurrency, daily turns, shortfall handling |
| 20 | [How Token Credits Are Charged](./20-how-token-credit-charge.md) | The per-1M credit formula, precision, reserve → settle lifecycle |
| —  | [Deploying on Coolify](./deploy-coolify.md) | Operator runbook: env vars, domains, migrations, provider-key cutover, backups |

## 30-second tour

Install (nothing else required — not Node, not npm, not `sudo`):

```bash
curl -fsSL https://rayucode.com/install | bash     # macOS / Linux
```

```powershell
irm https://rayucode.com/install.ps1 | iex         # Windows
```

(Or `npm install -g @rayu-dev/rayu-cli`.)

Then:

```bash
rayu           # start an interactive session
```

- `/login` — sign in with your Rayu account for hosted models on a plan
- `/model` — pick a model (hosted catalog, or any connected provider)
- Type your first prompt

Headless with your own key — any OpenAI-compatible endpoint, NVIDIA shown:

```bash
RAYU_OPENAI_COMPATIBLE=1 \
RAYU_OPENAI_BASE_URL=https://integrate.api.nvidia.com/v1 \
RAYU_OPENAI_API_KEY=nvapi-xxxxx \
rayu --print --model meta/llama-3.3-70b-instruct "summarize this repo"
```

From source instead:

```bash
cd rayu && export PATH="$HOME/.bun/bin:$PATH"
bun install && bun run build        # the CLI, then: node dist/rayu.js
bun run build:vscode                # the Rayucode VS Code extension (.vsix)
```

## Key concepts

- **Provider** — an API endpoint + key. Either **hosted** (your Rayu account serves the model
  catalog through the Rayu gateway) or **BYOK** (your own key for Anthropic, OpenAI-compatible,
  Google, cloud, or aggregator endpoints). See [Providers](./03-providers.md).
- **Rayu account** — plans, credits and limits. See
  [Subscription plans](./18-subscription-plans.md),
  [Credits & limits](./19-credits-and-limits.md), and
  [How token credits are charged](./20-how-token-credit-charge.md).
- **Config home** — `~/.rayu` by default. See [Configuration](./05-configuration.md).
- **`RAYU.md`** — project instructions loaded into every session in that directory (alongside
  `AGENTS.md`). See [Configuration](./05-configuration.md).
- **Diagnostics** — runtime bugs/issues/vulnerabilities are logged to
  `~/.rayu/diagnostics.jsonl`. See [Diagnostics](./09-diagnostics-privacy.md).
