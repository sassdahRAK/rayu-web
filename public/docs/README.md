# Rayu Documentation

> **Browse online:** https://rayucode.com/docs

RayuCode **v3** is a native terminal coding agent: one Rust binary named `rayu`
that runs the agent, the background server, and everything else. Sign in with a
Rayu account to use hosted models on a plan, or build with
`ENABLE_OTHER_PROVIDER=true` to bring your own provider keys.

## Install

Nothing else is required — not Node, not npm, not `sudo`:

```bash
curl -fsSL https://rayucode.com/install | bash     # macOS / Linux
```

```powershell
irm https://rayucode.com/install.ps1 | iex         # Windows PowerShell
```

The installer downloads one verified binary and puts it on your `PATH`. See
[Installation](./01-installation.md) for upgrade, uninstall, and the legacy Node
CLI.

## First session

```bash
rayu
```

- Sign in with your Rayu account when prompted
- Pick a model from the picker
- Type your first prompt

See [Quickstart](./02-quickstart.md) for the full walkthrough.

## One-shot and scripting

```bash
rayu run "summarize the changes in src/auth"
rayu run --json "reply with exactly: OK"
```

See [Headless & CI](./30-headless-and-ci.md).

## Documentation

### Get started

- [Installation](./01-installation.md)
- [Quickstart](./02-quickstart.md)
- [Models](./04-models.md)
- [VS Code extension](./17-vscode-extension.md)
- [Telegram bot](./16-telegram.md)

### Guides

- [Keyboard & input](./22-keyboard-and-input.md)
- [Permissions & safety](./23-permissions-and-plan-mode.md)
- [Sessions & checkpoints](./24-sessions-and-checkpoints.md)
- [Memory & project instructions](./25-memory-and-project-instructions.md)
- [Skills & plugins](./26-skills-and-plugins.md)
- [MCP servers](./27-mcp.md)
- [Subagents & swarm](./28-subagents-and-orchestrator.md)
- [Hooks](./29-hooks.md)
- [Headless & CI](./30-headless-and-ci.md)
- [IDEs & terminals](./31-ide-and-terminals.md)
- [Media generation](./32-media-generation.md)

### Models and providers

- [Providers](./03-providers.md)
- [API keys and the Rayu API](./15-api-keys.md)
- [Audio API (STT, TTS & Live Translation)](./33-audio-api.md)

### Plans and billing

- [Subscription plans](./18-subscription-plans.md)
- [Credits and limits](./19-credits-and-limits.md)
- [How tokens are charged](./20-how-token-credit-charge.md)
- [Policies](./21-policies.md)

### Reference

- [CLI reference](./06-cli-reference.md)
- [Slash commands](./07-slash-commands.md)
- [Configuration](./05-configuration.md)
- [Troubleshooting](./10-troubleshooting.md)
- [Changelog](./CHANGELOG.md)
