# 27. MCP servers

The Model Context Protocol (MCP) connects Rayu to external tool servers: an
issue tracker, a database, a design tool, a browser. Each server publishes
tools, resources, and prompts.

## What MCP adds

- **Tools** — callable functions such as `mcp__github__create_issue`, loaded on
  demand: Rayu fetches the schema with `ToolSearch` before calling.
- **Resources** — documents the model reads with `ListMcpResources` and
  `ReadMcpResource`.
- **Prompts and skills** — server prompt templates become commands named
  `mcp__<server>__<prompt>`; published skills are named `<server>:<skill>`.

Server names are normalized in tool names — `my.db` exposes `mcp__my_db__*`.

## Add a stdio server

A stdio server is a local process Rayu starts and talks to over stdin/stdout:

```bash
rayu mcp add filesystem -- npx -y @modelcontextprotocol/server-filesystem ./docs
```

Everything after `--` belongs to the server, so Rayu's flags cannot collide with
its arguments. Without `--transport` the server is stdio; the scope defaults to
`local`, private to you in this project.

| Option | Meaning |
|--------|---------|
| `-s, --scope <scope>` | `local` (default), `user`, or `project` |
| `-t, --transport <t>` | `stdio` (default), `sse`, or `http` |
| `-e, --env <KEY=value...>` | Environment variables for a stdio server |
| `-H, --header <"Name: value">` | HTTP headers for HTTP/SSE servers |

Pre-registered OAuth clients can pass `--client-id`, `--client-name`,
`--client-secret`, and `--callback-port`; `rayu mcp add-json <name> '<json>'`
adds a server from a raw JSON object.

## Add an HTTP or SSE server

Remote servers take a URL and an explicit transport:

```bash
rayu mcp add --transport http sentry https://mcp.sentry.dev/mcp
rayu mcp add --transport sse linear https://mcp.linear.app/sse \
  -H "Authorization: Bearer $LINEAR_TOKEN"
```

If the server uses OAuth, add it first, then open `/mcp`, select the server, and
choose **Authenticate**. Rayu opens a browser and caches the tokens; use
**Re-authenticate** when they expire.

## Scopes: where servers are stored

Rayu has three writable scopes plus an organization-managed one:

| Scope | Where it is stored | Visibility |
|-------|--------------------|------------|
| `local` (default) | `~/.rayu/config.json`, under `projects["<project root>"].mcpServers` | You, in this project |
| `user` | `~/.rayu/config.json`, top-level `mcpServers` | You, in every project |
| `project` | `.mcp.json` at the project root | Anyone who checks out the repo, after approval |
| `enterprise` | A managed config file from your organization | Everyone it reaches; when present, it controls MCP exclusively |

The project key is the canonical git root, so worktrees share `local` servers.
`RAYU_CONFIG_DIR` relocates `~/.rayu`, including `config.json`.

**Claude Code compatibility:** Rayu also reads MCP servers from Claude Code's
`~/.claude.json` (top-level `mcpServers` and `projects[<cwd>].mcpServers`) and
from `.claude/settings.json`. It reads **only** those `mcpServers` objects —
never auth, models, or other Claude settings — as a lowest-priority fallback.
A Rayu-defined server of the same name wins.

## Project `.mcp.json` and approval

A checked-in `.mcp.json` shares servers with the team. Rayu reads it from the
current directory and its ancestors, with the nearest file winning:

```json
{
  "mcpServers": {
    "github": {
      "type": "http",
      "url": "https://api.githubcopilot.com/mcp/",
      "headers": { "Authorization": "Bearer ${GITHUB_TOKEN}" }
    }
  }
}
```

`${VAR}` and `${VAR:-default}` expand from your environment, so secrets stay
out of the repo.

Because the file can start local processes, Rayu asks you to approve or reject
its servers on first use. Choices are saved in settings as
`enabledMcpjsonServers` and `disabledMcpjsonServers`; `enableAllProjectMcpServers:
true` approves all. To start over, run `rayu mcp reset-project-choices`.

In `-p`/SDK runs there is no dialog: project servers are approved when project
settings are enabled — use `-p` only in directories you trust.

## Manage servers

```bash
rayu mcp list            # configured servers and a health check
rayu mcp get filesystem  # one server's details and scope
rayu mcp remove filesystem
```

`list` and `get` health-check servers, which **spawns** stdio servers from
`.mcp.json`; run them only in trusted directories. `remove` auto-detects scope.

## In-session /mcp

`/mcp` opens the server manager — status, capabilities, authentication, and
project-server approval — and accepts arguments:

| Command | Effect |
|---------|--------|
| `/mcp enable [server]` | Enable one server, or every disabled server |
| `/mcp disable [server]` | Disable one server, or every enabled server |
| `/mcp reconnect <server>` | Reconnect after changing a config or token |

Enable/disable toggles are remembered per project in Rayu's config, so a noisy
server can stay off in one repo without affecting the others.

## Ad-hoc configs and CI

Pass servers for one run with `--mcp-config`, which accepts file paths or inline
JSON, space-separated:

```bash
rayu --mcp-config ./ci-mcp.json -p "run the release check"
```

`--strict-mcp-config` ignores every source except `--mcp-config`, making a CI
run reproducible. It cannot be combined with an enterprise MCP config, which
already has exclusive control.

## Rayu as an MCP server

The direction reverses too: `rayu mcp serve` starts Rayu as an MCP server on
stdio (`-d, --debug` for diagnostics). To wire it into Claude Code or Codex:

```bash
/rayu-plugin install claude-code
/rayu-plugin install codex --project
/rayu-plugin status
```

`/rayu-plugin` takes `install`, `uninstall`, or `status` (the default), an
optional host (`claude-code`, `codex`, `all`), `--project` to write project
config instead of user config, and `--no-skills` to skip Rayu's skill files.

## See also

- [CLI reference](./06-cli-reference.md) — every `rayu mcp` subcommand and flag
- [Skills & plugins](./26-skills-and-plugins.md) — plugins can bundle MCP servers
- [Headless & CI](./30-headless-and-ci.md) — `--mcp-config` in scripted runs
