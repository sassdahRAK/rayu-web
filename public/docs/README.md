# Rayu Documentation

> **Browse online:** https://rayucode.com/docs

Rayu is a terminal AI coding agent **and** a VS Code extension (RayuCode) built on the same
engine. Sign in with a Rayu account to use hosted models on a plan, or bring your own API key
for Anthropic, OpenAI, Google, or any OpenAI-compatible provider.

## Install

Nothing else is required — not Node, not npm, not `sudo`:

```bash
curl -fsSL https://rayucode.com/install | bash     # macOS / Linux
```

```powershell
irm https://rayucode.com/install.ps1 | iex         # Windows PowerShell
```

Or install the RayuCode extension from the VS Code Marketplace (`RayuCode.rayucode`). See
[Installation](./01-installation.md) for npm/Bun alternatives, updating and uninstalling.

## First session

```bash
rayu
```

- `/login` — sign in with your Rayu account for hosted models on a plan
- `/model` — pick a model, or connect your own provider with `/connect`
- Type your first prompt

See [Quickstart](./02-quickstart.md) for the full walkthrough, and
[VS Code extension](./17-vscode-extension.md) to use the same engine inside your editor.

## Documentation

### Get started

- [Installation](./01-installation.md)
- [Quickstart](./02-quickstart.md)
- [VS Code extension](./17-vscode-extension.md)
- [Telegram bot](./16-telegram.md)

### Guides

- [Keyboard & input](./22-keyboard-and-input.md)
- [Permissions & plan mode](./23-permissions-and-plan-mode.md)
- [Sessions & checkpoints](./24-sessions-and-checkpoints.md)
- [Memory & project instructions](./25-memory-and-project-instructions.md)
- [Skills & plugins](./26-skills-and-plugins.md)
- [MCP servers](./27-mcp.md)
- [Subagents & orchestrator](./28-subagents-and-orchestrator.md)
- [Hooks](./29-hooks.md)
- [Headless & CI](./30-headless-and-ci.md)
- [IDE & terminals](./31-ide-and-terminals.md)
- [Image & video generation](./32-media-generation.md)

### Models and providers

- [Models](./04-models.md)
- [Providers](./03-providers.md)
- [API keys](./15-api-keys.md)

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
