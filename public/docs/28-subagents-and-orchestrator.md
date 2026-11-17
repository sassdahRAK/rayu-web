# 28. Subagents & orchestrator

Rayu can spread work across several agents instead of doing everything in one
conversation. Use it to research in parallel, keep a focused agent on a narrow
job, or let a main agent coordinate a whole multi-file change.

The three ideas: **subagents** the main agent delegates to, **custom agents**
you define and reuse, and **Orchestrator mode**, a planner/coordinator role.

## Built-in subagents

| Agent | What it does | Writes files? |
|-------|--------------|---------------|
| `general-purpose` | Multi-step implementation in any domain — frontend, backend, tests, review, fixes | Yes |
| `Explore` | Read-only codebase search; returns findings with paths and line numbers | No |
| `planner` | Orchestrator-only: turns a goal into a decision-complete plan and worker packets | No |
| `verifier` | Orchestrator-only: runs the contract's checks and adversarial probes, then reports pass/fail | No project files |

The main agent decides when a subagent is worth the extra context. You can also
ask for one directly: "use the Explore agent to find where sessions are stored",
or "spawn two workers, one for the API and one for the UI". A subagent cannot
spawn further subagents, so parallel work stays one level deep.

While a long subagent runs, `Ctrl+B` moves the task to the background and
`/tasks` lists them; `Ctrl+T` toggles the todo list.

## Custom agents

`/agents` opens the manager: view configured agents, create a new one, edit, or
delete. Agents are markdown files with YAML frontmatter:

- `~/.rayu/agents/<name>.md` — personal, available in every project.
- `.rayu/agents/<name>.md` — project, checked in for the team.

The file body is the agent's system prompt. `name` and `description` are
required; the description is what the main agent reads when deciding to delegate.

```markdown
---
name: test-writer
description: Writes and repairs tests for changed modules. Use after a feature lands.
tools: Read, Grep, Glob, Edit, Write, Bash
model: inherit
---

You write and fix tests only. Match the repository's test framework and style.
Run the focused test file before reporting back.
```

Other frontmatter keys:

| Field | Purpose |
|-------|---------|
| `tools` / `disallowedTools` | Allowlist (comma-separated) and denylist; omit `tools` for all tools |
| `model` | Model id, or `inherit` for the main agent's model |
| `effort` | `low`, `medium`, `high`, `max`, or a number |
| `permissionMode` | Permission mode the subagent runs in |
| `maxTurns` | Turn cap for one run |
| `skills`, `initialPrompt`, `memory` | Preload skills, prepend first-turn text, enable persistent memory |
| `background`, `isolation`, `mcpServers`, `hooks` | Always run in background, isolate in a worktree, add MCP servers or scoped hooks |

For a one-off agent without a file, pass JSON with
`rayu --agents '{"reviewer": {"description": "Reviews diffs", "prompt": "You are a code reviewer"}}'`.
`--agent <name>` runs the whole session as that agent.

## Per-agent models

`/subagent_models` sets the model a subagent runs on, separately from the main
agent — and it may be on a different provider:

| Invocation | Effect |
|------------|--------|
| `/subagent_models` | Choose the model for all agents |
| `/subagent_models <agent>` | Override one agent |
| `/subagent_models show` / `<agent> show` | Show the current choice |
| `/subagent_models default` / `<agent> default` | Clear it |

Choices persist in `~/.rayu/providers.json`. With nothing selected, an agent
runs on the main agent's model; the first spawn may offer a picker.
`RAYU_GENERAL_AGENT_MODEL` and `RAYU_PLAN_AGENT_MODEL` are environment overrides.

> **Note:** on Rayu-plan accounts `/subagent_models` is a paid feature. With
> your own provider key it is available as configured.

## Orchestrator mode

`/orchestrator [task]` makes the main agent an **orchestrator**. It clarifies
the goal, publishes a contract (goal, packets, file ownership, shared
interfaces, checks), delegates implementation to parallel `general-purpose`
workers, and integrates and verifies the result. It does not edit files itself.

| Command | What it does |
|---------|--------------|
| `/orchestrator [task]` | Enter Orchestrator mode; the optional task seeds the run |
| `/normal` | Exit Orchestrator mode, back to the normal flow |
| `/orchestrator-status` | Show the run: packets, workers, checks |
| `/orchestrator-status contract` | Print the contract the workers received |
| `/orchestrator-status accept <id> [note]` | Keep a change flagged as a contract problem |
| `/orchestrator-status diff <id>` | Show the change recorded for a problem |

`/orchestrator` is included on **paid plans**. On Free it stays visible but
refuses to start and asks you to upgrade; `/normal` and `/orchestrator-status`
always work, and the status view is read-only and headless-safe.

Orchestrator works best in a git repository, where packets can run in isolated
worktrees and `/undo` can roll back; outside git, worktree packets are unavailable.

Tune the run in `settings.json`:

| Key (`orchestrator.*`) | Default | Effect |
|------------------------|---------|--------|
| `verificationGate` | `hard` | A run cannot report done while a required check fails (`soft` reports but does not hold) |
| `maxRepairRounds` | `3` | Repair attempts after a failed verification |
| `maxParallelWriters` | `4` | Implementation workers writing at once |
| `checkCommands` | none | Extra commands every run must pass |

## Deep planning & review

Two commands borrow the multi-agent pattern without entering Orchestrator mode.
Both run **locally on your provider**:

- `/ultraplan [task]` — parallel exploration agents weigh approaches and produce
  a step-by-step plan for approval. Planning only; it does not edit.
- `/ultrareview [PR]` — parallel review agents over your branch diff (or a PR
  number, via `gh`) verify candidate bugs and report a prioritized list. Read-only.

Both spawn several agents, so they cost more than a single pass. Save them for
high-stakes changes, not routine edits.

## External agent CLIs

`/agent` drives other coding agents — Codex, Claude Code, OpenCode, and ACP
agents — as real processes beside Rayu. They must already be installed and
authenticated by you; Rayu orchestrates them, it does not replace their login.

| Subcommand | Purpose |
|------------|---------|
| `list` | Agents connected now (bare `/agent` defaults here) |
| `discover` | What is installed or running, and what Rayu can adopt |
| `start <provider>` | Launch one — `--cwd <path>`, `--model <m>`, `--worktree`, `--exclusive` |
| `adopt <provider>` / `reconnect <id>` | Attach to one already running |
| `send <id> <text>` / `steer <id> <text>` | Give work, or inject into the running turn |
| `interrupt <id>` / `stop <id>` | Cancel a turn, or stop the agent (`--remove-worktree`) |
| `inspect <id>` / `attach <id>` | Capability matrix; live terminal (needs tmux) |
| `approvals`, `workspaces`, `conflicts`, `files`, `recover` | Approval queue, locations, overlapping edits, changed files, leftover agents |

`attach` is unavailable on Windows. Their work appears in `/tasks`; most
subcommands are scriptable, while TTY-only ones (`attach`, interactive
`approvals`) report that they cannot run headless.

## See also

- [Slash commands](./07-slash-commands.md) — the full command list
- [Permissions & plan mode](./23-permissions-and-plan-mode.md) — how subagent
  tool calls are approved
- [Sessions & checkpoints](./24-sessions-and-checkpoints.md) — worktrees and
  rewinding a coordinated change
- [Hooks](./29-hooks.md) — run commands at lifecycle points
- [Headless & CI](./30-headless-and-ci.md) — running `/agent` and print mode
  from scripts
