# 23. Permissions & plan mode

Every tool that can change your machine asks first, unless a mode or a rule
says it may not. This page covers prompts, the seven permission modes, plan
mode, rule files and the bash sandbox.

## How prompts work

When the model calls a tool that is not read-only — editing a file, running a
shell command, fetching a URL — Rayu shows a permission request. It names the
tool, shows the exact input (the diff, the command) and offers:

- **Yes** — run this once.
- **Yes, and don't ask again** — add an allow rule for this tool or command and
  run it.
- **No** — refuse; the model sees the denial and can try another way.

Use `y` or `Enter` to allow, `n` or `Esc` to deny, and `Ctrl+E` to toggle an
explanation of why Rayu is asking. Read-only tools — reading files, searching,
listing — run without a prompt. In the VS Code extension and from Telegram the
same prompts appear as cards with the same choices.

## Permission modes

Seven modes set the baseline. Most still apply deny rules, ask rules and safety
checks on top; Full Manage and Orchestrator skip them for the tools they run.

| Mode | What it does |
|------|--------------|
| `default` | Asks before any tool that changes files or runs commands. |
| `acceptEdits` | Accepts file edits; shell commands and other tools still ask. |
| `plan` | Runs read-only tools and commands without asking, but refuses changes to the project. |
| `dontAsk` | Never asks: anything that would prompt is denied instead. |
| `bypassPermissions` | Runs tools without asking, except deny rules, explicit ask rules and safety checks. |
| `fullManage` | Allows every tool without checks, except tools that need your input. |
| `orchestrator` | The main agent delegates; workers get full tool access. Paid plans. |

`dontAsk` and `bypassPermissions` look alike but are opposites when a prompt
would appear: `dontAsk` refuses, `bypassPermissions` allows. Use `dontAsk` for
unattended runs that must stay inside what you pre-approved, and
`bypassPermissions` only in a sandbox. `fullManage` is stronger still — it skips
even your deny rules, so keep it for isolated environments.

## Switching modes

`Shift+Tab` cycles:

default → Accept edits → Plan → Full Manage → Orchestrator → default

When bypass is available it slots in after Plan. Bypass is available when you
start in bypass, Full Manage or Orchestrator, or pass
`--allow-dangerously-skip-permissions` or `--dangerously-skip-permissions`. The
mode is shown in the prompt footer.

- `--permission-mode <mode>` starts a session in any mode, including `dontAsk`.
- `/plan …` enters plan mode; `/normal` leaves Orchestrator mode.
- `dontAsk` is not in the Tab cycle — choose it with the flag or with
  `permissions.defaultMode`.

## Plan mode

Plan mode is for deciding before doing. Rayu investigates: it reads, searches,
runs tests, builds and other read-only commands, and asks questions — all
without approval prompts. What it may not do is change the project:

- `Edit`, `Write` and notebook edits are refused, except writes to the session
  plan file.
- Shell commands that plainly change files or the repository are refused: `rm`,
  `mv`, `cp`, `mkdir`, `touch`, in-place `sed`/`perl`, output redirected into a
  file, `find -delete`, git commands that write (`add`, `commit`, `checkout`,
  `rebase`, …), and package installs that add or remove dependencies.

The refusal tells the model to put the change in the plan instead; subagents
started while planning inherit the restriction.

When the plan is ready, Rayu asks you to approve it. Approving exits plan mode
and begins the work; rejecting keeps you in plan mode to refine it. `/plan open`
shows the current plan file at any time.

> **Note:** Plan mode is not "no execution". Commands that change nothing —
> `git status`, `grep`, `npm test` — run freely.

## Allow & deny rules

Rules live in settings and apply wherever a mode still consults them. Write them
as `Tool` or `Tool(content)`:

| Rule | Meaning |
|------|---------|
| `Bash(git:*)` | Any command starting with `git`. |
| `Bash(npm run test:*)` | Any `npm run test…` command. |
| `Edit` | The edit tool, for any file. |
| `Read(~/**)` | Reads anywhere under your home directory. |
| `mcp__github__create_issue` | One MCP tool. |
| `Agent(Explore)` | The built-in Explore subagent. |

Put them under `permissions.allow`, `permissions.deny` or `permissions.ask` in
`~/.rayu/settings.json`, `.rayu/settings.json` (team) or
`.rayu/settings.local.json` (just you). Deny wins over allow; `ask` forces a
prompt even in a mode that would otherwise allow the tool.

```json
{
  "permissions": {
    "allow": ["Bash(git status:*)", "Bash(npm run test:*)"],
    "ask": ["Bash(git push:*)"],
    "deny": ["Bash(rm:*)"]
  }
}
```

`/permissions` (alias `/allowed-tools`) lists and edits the rules without
opening the file.

## Default mode & settings

Set the starting mode once in settings with `permissions.defaultMode` (any mode
name from the table, e.g. `"acceptEdits"`); `--permission-mode` overrides it for
one run. `permissions.additionalDirectories` widens the file scope, and
`permissions.disableBypassPermissionsMode: "disable"` removes bypass entirely —
useful in a managed repository.

## Bypass mode

`--dangerously-skip-permissions` starts in bypass;
`--allow-dangerously-skip-permissions` only makes bypass selectable, so you can
still Tab into it deliberately. The first time you enter bypass mode, Rayu shows
a one-time acknowledgment dialog you must accept before it proceeds; that
acceptance is remembered for later sessions.

Bypass does not ignore everything: explicit deny rules, content-specific ask
rules such as `Bash(npm publish:*)`, and safety checks on protected paths
(`.git/`, `.rayu/`, shell configs) still stop the call. Only use bypass in a
container or VM with no internet access.

## Bash sandbox

The sandbox runs shell commands with restricted filesystem and network access,
so ordinary commands can be approved automatically. `/sandbox` shows the current
state and opens the configuration; `/sandbox exclude "pattern"` edits the
exclusion list. Settings live under the top-level `sandbox` key:

```json
{
  "sandbox": {
    "enabled": true,
    "autoAllowBashIfSandboxed": true,
    "excludedCommands": ["git"],
    "network": { "allowedDomains": ["registry.npmjs.org"] }
  }
}
```

With `autoAllowBashIfSandboxed`, sandboxed commands skip the prompt; commands in
`excludedCommands` run outside the sandbox and are prompted normally. `/sandbox`
appears only on supported platforms.

## See also

- [Keyboard & input](./22-keyboard-and-input.md)
- [Sessions & checkpoints](./24-sessions-and-checkpoints.md)
- [Configuration](./05-configuration.md)
