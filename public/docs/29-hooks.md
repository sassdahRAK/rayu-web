# 29. Hooks

Hooks run **your own commands** at fixed points in a Rayu session — before a
tool call, after an edit, when a turn ends. Use them for rules the model should
not have to remember: block a dangerous command, format every edited file, ping
you when approval is needed. You never invoke a hook; Rayu does.

## Where they live

Hooks are a `"hooks"` key in any `settings.json`:

| File | Scope |
|------|-------|
| `~/.rayu/settings.json` | You, in every project |
| `.rayu/settings.json` | The project, checked in for the team |
| `.rayu/settings.local.json` | The project, personal and gitignored |

Hooks from all scopes merge and run. In an interactive session **every hook
needs an accepted workspace-trust dialog first**, because any of them can run
arbitrary code. If Rayu skips your hooks, check trust first.

## Anatomy of a hook

An event maps to matchers; a matcher maps to hook actions:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.rayu/hooks/guard-bash.sh", "timeout": 10 }
        ]
      }
    ]
  }
}
```

The **event** is the lifecycle point. The optional **matcher** is a tool name
(`Bash`), `A|B` alternatives, or a regex; omit it to match everything the event
fires for. The **action** is normally `"type": "command"` running a shell
command with the event JSON on stdin; `prompt` (model check), `agent` (agentic
verifier), and `http` (POST the JSON) also exist. Action fields include
`timeout` (seconds), `statusMessage`, `once`, `async`, `asyncRewake` (background,
but wake the model on exit 2), and `shell` (`bash` or `powershell`). A command
hook can set `if` with permission-rule syntax — `"Bash(git *)"`.

## Events

The common subset, and what the matcher matches:

| Event | Fires | Matcher matches |
|-------|-------|-----------------|
| `PreToolUse` | Before a tool call | `tool_name` |
| `PostToolUse` | After a tool succeeds | `tool_name` |
| `UserPromptSubmit` | You submit a prompt | none |
| `Notification` | A notice is shown | `notification_type` |
| `SessionStart` | Session opens or resumes | `source` |
| `SessionEnd` | Session exits | `reason` |
| `Stop` | Rayu is about to end its turn | none |
| `SubagentStop` | A subagent concludes | `agent_type` |
| `PreCompact` / `PostCompact` | Around context compaction | `trigger` |
| `PermissionRequest` | A permission dialog opens | `tool_name` |

## Hook input

A command hook receives one JSON object on **stdin**: `session_id`,
`transcript_path`, `cwd`, `permission_mode`, `hook_event_name`, plus event
fields. `PreToolUse` adds `tool_name`, `tool_input`, and `tool_use_id`;
`PostToolUse` also adds `tool_response`; `UserPromptSubmit` adds `prompt`;
`Stop` adds `stop_hook_active`. Command hooks get `$CLAUDE_PROJECT_DIR`, the
repository root.

## Hook output

The exit code decides what happens next:

| Exit | Meaning |
|------|---------|
| `0` | Success; stdout is passed to Rayu where the event uses it |
| `2` | Blocking; stderr goes to the model. Blocks the tool call, erases the prompt, continues the turn, cancels compaction, or refuses a completion |
| other | Non-blocking error; stderr is shown to you, work continues |

A hook can print JSON instead. The object must start at the first byte of
stdout; anything else is plain text:

```json
{
  "hookSpecificOutput": {
    "hookEventName": "PreToolUse",
    "permissionDecision": "deny",
    "permissionDecisionReason": "Use the project's make lint target."
  }
}
```

Top-level fields are `decision` (`approve` or `block`), `reason`, `continue`,
`stopReason`, and `systemMessage`. In `hookSpecificOutput`, `PreToolUse` accepts
`permissionDecision` (`allow`, `deny`, `ask`), `permissionDecisionReason`,
`updatedInput`, and `additionalContext`; other events use `additionalContext`.
`SessionStart` can also set `initialUserMessage`, and `PermissionRequest` replies
with `hookSpecificOutput.decision.behavior: "allow"` or `"deny"`.

## Examples

**Block dangerous shell commands.** Point the config above at this script and
make it executable:

```bash
#!/usr/bin/env bash
# .rayu/hooks/guard-bash.sh
input=$(cat)
cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // ""')
if printf '%s' "$cmd" | grep -Eq 'rm -[a-z]*r[a-z]*f|git push .*--force|git reset --hard'; then
  echo "Blocked destructive command: $cmd" >&2
  exit 2
fi
exit 0
```

Exit 2 refuses the call and tells the model why, so it can pick a safer command.

**Format every edited file.** `PostToolUse` carries the file path:

```json
{
  "hooks": {
    "PostToolUse": [{ "matcher": "Edit|Write", "hooks": [
      { "type": "command", "command": "jq -r '.tool_input.file_path' | xargs -r npx prettier --write" }
    ]}]
  }
}
```

**Notify when approval is needed.** Use a `Notification` event with matcher
`permission_prompt` and `notify-send Rayu 'Waiting for approval'` (or `osascript`).

## /hooks and disabling

`/hooks` is a read-only browser: pick an event, then a matcher, then a hook to
see its command. Edit the settings file to change one. `"disableAllHooks": true`
turns user and project hooks off; managed hooks still run unless managed
settings disables them. `"allowManagedHooksOnly": true` ignores every other hook.

## Security

Hooks run arbitrary commands with **your** environment — credentials, network,
files. Review a project's `.rayu/settings.json` before trusting the workspace.
Never put secrets in a hook command; interpolate only `allowedEnvVars` in `http`.

## See also

- [Permissions & plan mode](./23-permissions-and-plan-mode.md) — rules, not code
- [Configuration](./05-configuration.md) — where settings files live and merge
- [Subagents & orchestrator](./28-subagents-and-orchestrator.md) — agent
  definitions can carry their own hooks
- [Troubleshooting](./10-troubleshooting.md) — when a hook does not run
