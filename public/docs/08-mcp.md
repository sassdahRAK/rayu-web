# 8. MCP (Model Context Protocol)

Rayu can connect to MCP servers to expose extra tools and resources to the
model. MCP works the same as in the upstream CLI.

## Managing servers from the shell

```bash
# stdio server (a local command)
rayu mcp add my-server -- my-command --flag arg1

# HTTP/SSE server
rayu mcp add --transport http sentry https://mcp.sentry.dev/mcp

# with headers / env
rayu mcp add --transport http corridor https://app.corridor.dev/api/mcp --header "Authorization: Bearer ..."
rayu mcp add -e API_KEY=xxx my-server -- npx my-mcp-server

# add a server from a raw JSON config (stdio or SSE)
rayu mcp add-json my-server '{"command": "npx", "args": ["my-mcp-server"]}'

# list (runs a health check)
rayu mcp list

# show one server
rayu mcp get my-server

# remove
rayu mcp remove my-server

# reset your approve/reject choices for project (.mcp.json) servers
rayu mcp reset-project-choices

# run Rayu itself as an MCP server (so other agents can use it as a tool)
rayu mcp serve
```

`add` options:

| Option | Meaning |
|--------|---------|
| `-s, --scope <scope>` | `local` (default), `user`, or `project` |
| `-t, --transport <t>` | `stdio` (default), `sse`, or `http` |
| `-e, --env <KEY=value>` | Environment variables for a stdio server |
| `-H, --header <h>` | Headers for HTTP/SSE servers |
| `--client-id <id>` | OAuth client ID for HTTP/SSE servers |
| `--client-secret` | Prompt for the OAuth client secret (or set `MCP_CLIENT_SECRET`) |
| `--client-name <name>` | Client name sent during OAuth dynamic registration |
| `--callback-port <port>` | Fixed OAuth callback port (for servers with pre-registered redirect URIs) |

HTTP/SSE servers that require login use OAuth: run `/mcp` in a session and
authenticate the server there, and Rayu handles the browser sign-in flow.

> `rayu mcp list` and `rayu mcp get` run health checks — they spawn stdio
> servers from `.mcp.json` directly, so only use them in directories you trust.

## Managing servers in-session: `/mcp`

```
/mcp                       open the server list / status UI
/mcp enable <name|all>     re-enable disabled servers
/mcp disable <name|all>    disable servers without deleting them
/mcp reconnect <name>      reconnect a server
```

Disabling a server is remembered per project (the `disabledMcpServers`
setting), so you can turn noisy servers off without removing their config.

## Where MCP config lives

- **user scope** and **local scope**: the global config file `~/.claude.json`
  (project-scoped entries). If `RAYU_CONFIG_DIR` / `CLAUDE_CONFIG_DIR` is set,
  the file lives inside that directory instead.
- **project scope**: a `.mcp.json` file in your repo, which can be committed
  so a whole team gets the same servers. Project servers ask for approval the
  first time they are seen.
- **ad hoc**: pass `--mcp-config <file>` at startup to load extra servers from
  a JSON file; add `--strict-mcp-config` to use *only* those servers.

## Using MCP tools

Once a server is connected (`✓ Connected` in `rayu mcp list`), its tools appear
to the model namespaced as `mcp__<server>__<tool>` and can be called during a
conversation. Resources are available via the built-in `ListMcpResources` /
`ReadMcpResource` tools.

When many servers add many tools at once, Rayu can defer some tool definitions
and let the model find them on demand with the built-in `ToolSearch` tool, so
extra servers cost less context.

## OpenAI-compatible providers + MCP

MCP works regardless of provider. Tool schemas are translated to the active
provider's format automatically (Anthropic tools for the Anthropic path; OpenAI
`function` tools for OpenAI-compatible providers), so MCP tools are usable with
NVIDIA/DeepSeek/etc. as well as Anthropic.

Next: [Diagnostics & Privacy →](./09-diagnostics-privacy.md)
