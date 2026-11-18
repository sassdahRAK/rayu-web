# 26. Skills & plugins

Skills are reusable procedures that Rayu loads only when needed. Instead of
putting a long workflow in `RAYU.md` and paying for it every turn, you write it
once as a skill and invoke it with `/skill-name`.

Plugins package skills with commands, agents, hooks, and MCP servers so a team
can share them. This page covers both.

## What a skill is

A skill is a folder containing `SKILL.md`. Only its frontmatter — `name` and
`description` — is read at startup; the body is loaded when the skill is
invoked. That is the whole point: many skills cost almost nothing until used.

Invoke a skill with `/name`. The model can invoke it too when the request
matches the description, unless `disable-model-invocation: true` is set; run
`/skills` to list what is available.

## Bundled skills

These ship with Rayu and need no install:

| Skill | What it does |
|-------|--------------|
| `/simplify` | Reviews changed code for reuse, quality, and efficiency, then fixes what it finds. |
| `/remember` | Reviews auto-memory and proposes promotions into `RAYU.md` or `RAYU.local.md`. |
| `/update-config` | Edits `settings.json` safely — permissions, environment variables, hooks. |
| `/batch <instruction>` | Plans a sweeping mechanical change and runs it across 5–30 isolated worktree agents. User-invoked only. |
| `/debug [issue]` | Turns on debug logging for the session and helps diagnose a problem. User-invoked only. |

Eleven `rayu-*` reference skills ship too — `rayu-frontend-design`,
`rayu-design-system`, `rayu-web-testing`, `rayu-api-design`,
`rayu-mcp-builder`, `rayu-doc-export`, and the visual-art guides. Run `/skills`
for the full list.

## Install a skill

`/install-skill` copies a skill into your user skills directory and activates it
without a restart:

```bash
/install-skill owner/repo
/install-skill https://example.com/path/SKILL.md
/install-skill ./my-skills/reviewer --overwrite
```

The source can be a GitHub repo (`owner/repo`, optionally with a subdirectory),
a direct `SKILL.md` URL, or a local path. A repo may contain one skill at its
root or a `skills/` collection; `/install-skill` installs each. The result lands
in `~/.rayu/skills/<name>/`, and `--overwrite` replaces an existing skill of the
same name. The model can run the same install through its `InstallSkill` tool.

## Write your own skill

Create a directory named after the skill and put a `SKILL.md` inside it. Rayu
only supports the directory form in a skills directory — a loose `.md` file is
ignored there.

| Scope | Location |
|-------|----------|
| User | `~/.rayu/skills/<name>/SKILL.md` |
| Project | `.rayu/skills/<name>/SKILL.md`, walking up to the git root (`.agents/skills/` also works) |
| External | `~/.agents/skills/`, `~/.claude/skills/`, `extraSkillDirs`, or `RAYU_EXTRA_SKILL_DIRS` |
| Managed | `<managed-config-dir>/.rayu/skills/` |

Project skills discovered in subdirectories become available as Rayu works in
those directories; gitignored skill folders (for example in `node_modules`) are
skipped.

A minimal skill:

```yaml
---
name: release-check
description: Run the release checklist before tagging a version.
argument-hint: "[version]"
---

Check that the changelog has an entry for $ARGUMENTS, run the full test
suite, and confirm `package.json` matches the tag.
```

Useful frontmatter fields:

| Field | Meaning |
|-------|---------|
| `name`, `description` | Shown in `/skills` and used for model invocation. If omitted, `description` falls back to the first body line. |
| `when_to_use` | Extra matching hint for the model. |
| `argument-hint` | Placeholder shown after the command name. |
| `arguments` | Named arguments, so `$version` maps to the first argument. |
| `allowed-tools` | Tools the skill may use without a separate prompt. |
| `model` | Model for the skill; `inherit` uses the session model. |
| `disable-model-invocation` | Set `true` to make the skill user-invoked only. |
| `user-invocable` | Set `false` to hide it from `/` while still allowing the model. |
| `context: fork` | Run the skill in a forked context; `agent` names the agent to use. |
| `paths` | Activate the skill only for matching files (gitignore-style globs). |
| `effort`, `shell`, `hooks`, `version` | Pin effort level, choose the shell for `!` commands, attach hooks, or version the skill. |

Inside the body, `$ARGUMENTS` is the full argument string, `$ARGUMENTS[0]`
(or `$0`) is the first argument, and names declared in `arguments` can be used
directly. `${RAYU_SKILL_DIR}` expands to the skill's own directory so bundled
scripts can be referenced; `${RAYU_SESSION_ID}` expands to the session ID.

## Custom slash commands

The older commands format still works and is useful for short prompts. Put a
markdown file in `.rayu/commands/` (project) or `~/.rayu/commands/` (user):

- `<name>.md` becomes `/<name>`.
- A directory containing `SKILL.md` becomes `/<dirname>`.
- Subdirectories create namespaced names such as `/git:review`.

Commands accept the same frontmatter and the same `$ARGUMENTS` substitution.
Prefer `.rayu/skills/` for anything with supporting files; a loose command file
cannot carry assets.

## Plugins and marketplaces

A plugin bundles skills, commands, agents, hooks, and MCP servers. A marketplace
is a git repo, URL, or local path that lists plugins.

```bash
/plugin install <plugin>@<marketplace>
/plugin marketplace add owner/repo
/plugin marketplace list
/plugin manage
```

`/plugin` (aliases `/plugins` and `/marketplace`) opens the interactive manager;
the subcommands above work directly. Install scopes are `user` (default),
`project`, and `local`; marketplaces take the same `--scope`. After changing
plugins mid-session, run `/reload-plugins` to activate changes without a restart.

The same operations exist in the terminal:

```bash
rayu plugin list --json
rayu plugin install <plugin> --scope user
rayu plugin marketplace add <owner/repo|url|path> --scope user
rayu plugin validate <path>
```

Plugins with MCP servers contribute them to the same list you see in `/mcp`,
namespaced under the plugin. Plugin trust policy, allowed marketplaces, and
disabling plugins are covered by [Configuration](./05-configuration.md).

Do not confuse `/plugin` with `/rayu-plugin`: the latter installs **Rayu into**
Claude Code or Codex as an MCP server so those agents can call Rayu's tools —
see [MCP servers](./27-mcp.md).

## See also

- [Slash commands](./07-slash-commands.md) — every command, including skill invocation
- [Memory & project instructions](./25-memory-and-project-instructions.md) — always-on instructions vs. on-demand skills
- [MCP servers](./27-mcp.md) — connecting tool servers, including Rayu as a server
- [Hooks](./29-hooks.md) — deterministic automation that runs without being invoked
- [Subagents & orchestrator](./28-subagents-and-orchestrator.md) — agent definitions plugins can bundle
