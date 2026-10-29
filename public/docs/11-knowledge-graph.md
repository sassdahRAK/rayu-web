# Codebase Knowledge Graph

Rayu can work with codebase knowledge graphs so you can build, query, and
maintain a navigable graph of your source tree — useful for understanding
complex architectures without burning context on whole-repo scans.

> **How the pieces fit.** This is **not** a built-in Rayu feature. The
> `/graphify` entry is an **external skill**: Rayu's skill loader discovers
> skills installed by other tools in standard directories — e.g.
> `~/.agents/skills/graphify` (agent-framework skills), `~/.claude/skills/`,
> or project-level `.rayu/skills/` / `.agents/skills/` — and the Rayu codebase
> itself keeps its copy under `.kiro/skills/graphify`. The graph output, in
> turn, is produced by the standalone [`graphify`](https://github.com/21st-dev/graphify)
> command-line tool, not by Rayu. Think of it as a developer/agent aid that
> plugs into Rayu, not part of the CLI.

If the skill is installed, its invocations look like slash commands inside a
session; the underlying `graphify` tool can also be run directly in your shell
(see section 3).

The graph lives at:
```
graphify-out/
  graph.json      ← the full graph data (written by the graphify tool)
  GRAPH_REPORT.md ← human-readable summary (communities, god nodes, surprising edges)
  graph.html      ← interactive 2D/3D visualization (open in a browser)
```

`graphify` extracts code structure deterministically via AST analysis and
combines it with semantic extraction (using LLMs or parallel subagents) for
documentation, papers, images, and videos.

> **Why this exists.** Navigating a large codebase (2,000+ TypeScript/JavaScript files in Rayu's case) is expensive in context window tokens. Running queries locally against `graph.json` using `/graphify query` or `/graphify explain` avoids costly whole-repo scans, saving time and API limits.

---

## 1 ── Quick Orientation

Open `graphify-out/GRAPH_REPORT.md` (relative to the directory you analyzed). The top sections give you high-level context immediately:

| Section | What it tells you |
|---|---|
| **God Nodes** | The most connected functions or modules (e.g., `logForDebugging`, `logError`, `logEvent`, `jsonStringify`, `getGlobalConfig`) representing key cross-cutting concerns. |
| **Communities** | Semantic clusters of files detected via modularity-based community detection (e.g., Agent & Session Management, CLI Command System, Tool Execution, MCP & Plugin System, Security & Permissions, UI Components, Context & State, Type Definitions, Error Handling). |
| **Surprising Connections** | Inferred relationships between symbols that aren't structurally linked but share high semantic similarity (e.g., `resolveHookPermissionDecision() → canUseTool()`). |
| **Hyperedges** | Shared multi-step workflows or groups of nodes that participate in a common flow (e.g., GitHub App Setup flow, Plugin command system, Caching, Transports). |

---

## 2 ── Using `graphify` inside Rayu

Rayu's skill loader discovers the `graphify` skill from external directories —
`~/.agents/skills/graphify` is the usual home for agent-framework skills, with
project-level `.rayu/skills/` / `.agents/skills/` and configurable extra
skill directories as alternatives. When the skill is active, you can query or
update the graph using natural language.

### 2.1 Ask a question about the codebase (BFS query)
```
/graphify query "How does the slash command /clear work — which handler, which UI component?"
```
This performs a Breadth-First Search (BFS) on the graph and traces: command registration → handler function → state mutation → UI update, returning specific file paths and symbols.

### 2.2 Shortest path between two concepts
```
/graphify path "src/commands/clear/conversation.ts" "src/state/AppStateStore.ts"
```
Returns the call-chain connecting the clear-conversation command to the app state store, including every intermediate symbol.

### 2.3 Explain a symbol
```
/graphify explain "getGlobalConfig"
```
Traces all callers, callees, file locations, and references for that function.

---

## 3 ── Maintenance and Rebuilding

### 3.1 Install the CLI
To run graphify manually in your shell, install the command-line tool via `pip` or `uv`:
```bash
# Recommended: Install via uv tool
uv tool install --upgrade graphifyy

# Or install via pip
pip install --upgrade graphifyy --break-system-packages
```

### 3.2 Rebuild the Graph
You can rebuild or update the graph from the root of your project:
```bash
# Full extraction (AST + semantic extraction)
graphify extract .

# Re-extract only modified files (fast, incremental)
graphify update . --no-cluster
graphify cluster-only .
```
- **`update . --no-cluster`**: Incremental file detection and AST re-extraction, writing a fresh `graph.json`.
- **`cluster-only .`**: Re-runs local community detection and updates the report (`GRAPH_REPORT.md`) and visualization (`graph.html`).

### 3.3 Semantic Extraction Configuration
By default, structural (AST) extraction is run for code. For markdown documents, PDFs, and images, graphify uses semantic extraction:
- Set `GEMINI_API_KEY` or `GOOGLE_API_KEY` to run fast semantic extraction via Gemini (`pip install 'graphifyy[gemini]'`).
- If no key is set, the graphify skill falls back to using parallel agent subagents inside your session to extract entities and relationships.

### 3.4 Exclude files
To ignore build outputs, test runner caches, or vendor directories, create a `.graphifyignore` file in the scan root (it supports the same syntax as `.gitignore`).

---

## 4 ── Visualizing Interactively

Open `graphify-out/graph.html` in any browser:
- Search-as-you-type across all symbols in the project.
- Click any node to highlight its structural and semantic connections.
- Interactive community color-coding to visually explore boundaries and subsystems.
