# 7. Slash Commands

Slash commands run **inside an interactive session** (terminal or the Rayucode
VS Code panel). Type `/` to open the command menu, start typing to filter,
press Enter to run.

> **The live list is authoritative.** The set of commands you see depends on
> your build, your provider, and your plan — type `/help` in a session to list
> exactly what is available right now. This page documents every command the
> standard Rayu build ships; see [Configuration](./05-configuration.md)
> for why some commands only appear in specific builds.

Arguments in `[brackets]` are optional; `<>` means required.

---

## Session & context

| Command | Description |
|---------|-------------|
| `/help` | Show help and available commands. |
| `/context` | Visualize current context usage as a colored grid. |
| `/compact [instructions]` | Clear conversation history but keep a summary in context; optional instructions steer the summarization. |
| `/clear` (aliases `reset`, `new`) | Clear conversation history and free up context. |
| `/resume [id or search term]` (alias `continue`) | Resume a previous conversation. |
| `/rename [name]` | Rename the current conversation. |
| `/tag` | Toggle a searchable tag on the current session. |
| `/branch [name]` (alias `fork`) | Create a branch of the current conversation at this point. |
| `/rewind` (alias `checkpoint`) | Restore the code and/or conversation to a previous point. |
| `/keep [file]` | Keep pending Rayu file changes. |
| `/undo [file\|all]` | Undo pending Rayu file changes (`all` undoes everything). |
| `/diff` | View uncommitted changes and per-turn diffs. |
| `/files` | List all files currently in context. |
| `/export [filename]` | Export the current conversation to a file or clipboard. |
| `/copy [N]` | Copy Rayu's last response to clipboard (or the Nth-latest). |
| `/btw <question>` | Ask a quick side question without interrupting the main conversation. |
| `/exit` (alias `quit`) | Exit the session. |

---

## Model & providers

| Command | Description |
|---------|-------------|
| `/connect` | Connect an LLM provider: pick provider, enter API key, choose a model. See [Providers](./03-providers.md). |
| `/model [model]` | Set the AI model for the session (searchable picker across connected providers). See [Models](./04-models.md). |
| `/effort [low\|medium\|high\|max\|auto]` | Set effort level for model usage. |
| `/subagent_models [AGENT] [default\|show]` (aliases `model_subagent`, `subagent_model`) | Set models for all subagents or one named agent. |
| `/webfetch_model [default\|show]` | Set the model the WebFetch tool uses. |
| `/model_image_generation` | Set the image generation/editing model. |
| `/model_video_generation` | Set the video generation model. |
| `/advisor [<model>\|off]` | Configure the server-side advisor model (available only when the advisor is enabled for your provider). |

---

## Modes & orchestration

| Command | Description |
|---------|-------------|
| `/plan [open\|description]` | Enable plan mode or view the current session plan. |
| `/orchestrator [task]` | Enter Orchestrator mode: delegate implementation to parallel background subagents; `/normal` exits. See [Orchestrator](./12-orchestrator.md). |
| `/normal` | Exit Orchestrator mode (return to normal mode). |
| `/agent [list\|discover\|start\|adopt\|send\|attach …]` | Orchestrate external agent CLIs (Codex, Claude Code, OpenCode): discover, start, adopt, assign work, attach. |
| `/ultraplan [task]` | Deep multi-agent planning: explore in parallel, weigh approaches, produce a step-by-step plan for approval — runs locally on your provider. |
| `/ultrareview [PR]` | Deep bug-hunt on your branch: parallel review subagents find and verify bugs — runs locally on your provider. |
| `/review` | Review a pull request. |
| `/security-review` | Security review of the pending changes on the current branch. |
| `/pr-comments` | Get comments from a GitHub pull request. |
| `/tasks` (alias `bashes`) | List and manage background tasks. |
| `/agents` | Manage agent configurations. |

---

## Media generation

Requires the paid feature flags for image/video generation (see
[Subscription plans](./18-subscription-plans.md)); the model source is set with
`/model_image_generation` and `/model_video_generation`.

| Command | Description |
|---------|-------------|
| `/generate-image [prompt]` | Generate an image from a text prompt (Rayu-hosted, NVIDIA, or Vertex Imagen). |
| `/image-editor [prompt]` | Edit an existing image with a text prompt (NVIDIA / Vertex Imagen). |
| `/image-video [prompt]` | Generate a video from a text prompt (Rayu-hosted, fal.ai, NVIDIA, or Vertex Veo). |

See [Image & video generation](./13-image-generation.md).

---

## Billing & account

These need a signed-in Rayu account (hosted login is on by default in published
builds — see [API keys & credentials](./15-api-keys.md)).

| Command | Description |
|---------|-------------|
| `/login` | Sign in to your Rayu account. |
| `/logout` | Sign out of your Rayu account. |
| `/billing` | Show your current Rayu plan and upgrade on the web. |
| `/topup` (alias `buy-credits`) | Buy additional Rayu credits (pay-as-you-go). |
| `/usage` | Show your Rayu plan + hosted-model usage (credits & tokens). |
| `/stats` | Show your RAYU usage statistics and activity. |
| `/insights` | Generate a report analyzing your RAYU sessions. |

See [Subscription plans](./18-subscription-plans.md) and
[Credits & limits](./19-credits-and-limits.md).

---

## Remote & integration

| Command | Description |
|---------|-------------|
| `/telegram-bot` | Link a Telegram bot to drive this CLI remotely. |
| `/disconnect-telegram` | Unlink the Telegram bot from this CLI session. |
| `/telegram-remote-uninstall` | Allow or forbid `/uninstall` from Telegram removing RAYU from this machine. |
| `/web-bridge [pair\|status\|off]` | Connect this session to Rayu Studio (studio.rayucode.com/remote) with your account or a QR code. |
| `/session` (alias `remote`) | Show remote session URL and QR code (remote-mode sessions only). |
| `/ide [open]` | Manage IDE integrations and show status. |
| `/install-github-app` | Set up Rayu GitHub Actions for a repository. |

See [Telegram bot](./16-telegram-bot.md).

---

## Configuration & appearance

| Command | Description |
|---------|-------------|
| `/config` (alias `settings`) | Open the config panel. |
| `/permissions` (alias `allowed-tools`) | Manage allow & deny tool permission rules. |
| `/sandbox` | Toggle or configure bash sandboxing (`exclude "pattern"` to edit the exclusion list). |
| `/theme` | Change the terminal theme. |
| `/color <color\|default>` | Set the prompt bar color for this session. |
| `/brandmark` | Customize Rayu's brand mark glyph and loading-spinner style. |
| `/banner` | Toggle the startup mascot banner on or off. |
| `/mascot` | Select which mascot the startup banner shows. |
| `/vim` | Toggle between Vim and Normal editing modes. |
| `/keybindings` | Open or create your keybindings configuration file. |
| `/statusline` | Set up RAYU's status line UI. |
| `/terminal-setup` | Install Shift+Enter / Option+Enter key binding for newlines (hidden when your terminal supports it natively). |
| `/output-style` | Deprecated: use `/config` to change output style. |

---

## Memory & project

| Command | Description |
|---------|-------------|
| `/init` | Initialize a new RAYU.md file with codebase documentation. |
| `/memory` | Edit Rayu memory files. |
| `/add-dir <path>` | Add a new working directory. |
| `/review_detail [file]` | Show detailed pending Rayu file change diffs. |
| `/hooks` | View hook configurations for tool events. |

---

## Skills & plugins

| Command | Description |
|---------|-------------|
| `/skills` | List available skills. |
| `/install-skill <owner/repo \| url \| path> [--overwrite]` | Install a skill from a GitHub repo, a SKILL.md URL, or a local path. |
| `/plugin` (aliases `plugins`, `marketplace`) | Manage RAYU plugins. |
| `/reload-plugins` | Activate pending plugin changes in the current session. |
| `/mcp` | Manage MCP servers (see [MCP](./08-mcp.md); also a `rayu mcp` CLI subcommand). |
| `/rayu-plugin [install\|uninstall\|status] [claude-code\|codex\|all]` | Plug RAYU into Claude Code / Codex as an MCP server. |

---

## Diagnostics & misc

| Command | Description |
|---------|-------------|
| `/doctor` | Diagnose and verify your RAYU installation and settings. |
| `/status` | Show version, model, account, API connectivity, and tool statuses. |
| `/feedback [report]` (alias `bug`) | Send feedback about RayuCode (bug, idea, or other). |
| `/contact_me` | Contact the developer. |
| `/think-back` | Your 2025 RAYU Year in Review (event-gated; may not appear in your build). `/thinkback-play` replays the animation. |
| `/heapdump` | Dump the JS heap for debugging. |

---

## Not commands (anymore)

If you remember these from older docs or builds, they are gone:

- `/collaborator_model` — replaced by `/connect`, `/model`, and `/subagent_models`.
- `/collaborator_swarm` — renamed to `/orchestrator`.
- `/cost` — not registered; use `/usage` (hosted) or `/status`.

Next: [MCP →](./08-mcp.md)
