# 25. Memory & project instructions

Rayu reads standing instructions at the start of every session, before you type
anything. They are how you stop repeating yourself: "we use Bun, not npm", "a
single test runs with `bun test <file>`", "migrations need a database on 5434".

There are two systems:

- **Memory files** — `RAYU.md` and friends. You write them; Rayu reads them in
  full at startup and treats them as overriding instructions.
- **Auto-memory** — a per-project folder of notes Rayu keeps about you as you
  work. Rayu writes it; you review it with `/remember`.

Related settings live in [Configuration](./05-configuration.md); this page is
about the files and the workflow around them.

## What RAYU.md does

A memory file is ordinary markdown, loaded once per session. Rayu treats its
content as overriding instructions, so keep it for things it would get wrong:

- Non-obvious build, lint, and test commands (especially single-test commands).
- Architecture that requires reading several files to understand.
- Repo etiquette: branch names, PR conventions, required env vars.
- Short, specific style rules that differ from language defaults.

Leave out what Rayu can discover: file listings, standard commands, generic
advice. A long memory file costs tokens every turn and gets less attention.

## The file hierarchy

Files load from lowest to highest priority. Files closer to your working
directory load later and win; inside one directory, Rayu reads `RAYU.md` first,
then `AGENTS.md`, `AGENT.md`, and Claude Code's `CLAUDE.md` for compatibility.

| Tier | Where | Who it is for |
|------|-------|---------------|
| Managed | `/etc/rayu/RAYU.md` plus `/etc/rayu/.rayu/rules/*.md` (macOS: `/Library/Application Support/Rayu/`; Windows: `C:\Program Files\Rayu\`) | Organization-wide policy |
| User | `~/.rayu/RAYU.md`, `~/.rayu/AGENTS.md`, `~/.rayu/rules/*.md` | Your private instructions across all projects |
| Project | `RAYU.md`, `AGENTS.md`, `AGENT.md`, `CLAUDE.md` at a directory root and in `.rayu/`, `.agents/`, or `claude/`, plus `.rayu/rules/*.md` and `.agents/rules/*.md` | Team-shared, checked into the repo |
| Local | `RAYU.local.md` in any project directory | Your private notes for this repo |

Project and local files are discovered by walking from the filesystem root down
to your current directory, so a `RAYU.md` in a parent folder applies too.
Managed and user files are loaded once, not per directory.

Put team conventions in a checked-in `RAYU.md` or `.rayu/rules/`; keep personal
details in `RAYU.local.md`. A monorepo can give each package its own `RAYU.md`,
which applies when Rayu works inside that package. If a file grows past about
40,000 characters, Rayu flags it as a performance problem — split it.

You can skip specific files with `claudeMdExcludes` in settings: a list of
globs or absolute paths, matched against the user, project, and local tiers.

## Start with /init

Run `/init` in a repo you have not set up. Rayu scans manifests, the README,
CI config, formatters, and existing AI-tool config such as `.cursor/rules` or
`.github/copilot-instructions.md`, then writes a short project `RAYU.md`: the
commands it cannot guess, the gotchas, the conventions that differ.

`/init` never clobbers existing work. If `RAYU.md` is missing it creates the
file with a `# RAYU.md` heading first; if one exists, it reads it and proposes
improvements instead of overwriting. Review the result, delete anything
obvious, and split long sections into `.rayu/rules/` files (next section).

## Edit files with /memory

`/memory` opens a picker of the memory files Rayu knows about and opens the one
you choose in `$VISUAL`, then `$EDITOR`, then the first available of `code`,
`vi`, `nano` (Notepad on Windows). The picker also lists the project `RAYU.md`
(creating it on first use) and the auto-memory folder, with auto-memory toggles.

Set your editor once in your shell profile, e.g. `export EDITOR="code --wait"`.
The command tells you which variable it used.

## Rules files and @imports

When a `RAYU.md` gets long, split it into focused files under `.rayu/rules/`:
`code-style.md`, `testing.md`, `security.md`. Every `.md` in that folder loads
automatically alongside `RAYU.md`.

A rule can also opt into path scoping with `paths` frontmatter. Rayu applies it
only to matching files, so a rule can say "this applies to TypeScript under
`src/`" without burdening the rest of the session:

```markdown
---
paths:
  - "src/**/*.ts"
  - "packages/*/src/**"
---

Use `type`, not `interface`, for object shapes. Prefer named exports.
```

Any memory file can pull in another file with an `@` include:

```markdown
See @./docs/testing.md for the full test matrix.
Shared personal notes live at @~/.rayu/work-notes.md.
```

| Form | Resolves to |
|------|-------------|
| `@path/to/file` | Relative to the file containing the include |
| `@./path` | Same, explicitly relative |
| `@~/path` | Your home directory |
| `@/abs/path` | An absolute path |

Includes work in body text, not inside code spans or fenced code. Rayu resolves
them up to five levels deep and ignores files that do not exist. Binary
extensions (images, PDFs) are skipped; text, code, config, and markdown files
are allowed.

If a project file includes something **outside the project**, Rayu asks for
approval the first time and remembers the answer — a repository cannot silently
pull in arbitrary files from your home directory through `RAYU.md`.

## Personal notes in RAYU.local.md

`RAYU.local.md` is the private tier. It loads after the project files, so it can
override them, and applies only to the directory tree it sits in. Use it for
your role and familiarity ("I'm new here; explain the data model"), sandbox
URLs, test accounts, and workflow quirks. Add it to `.gitignore` — `/init` can
create the file, but it will not edit your ignore rules for you.

## Auto-memory

Auto-memory is the low-effort layer: Rayu saves durable notes as it works —
preferences, corrections and feedback, project context, and references — so a
later session starts knowing them.

- **Where:** `~/.rayu/projects/<project>/memory/`, keyed by the repository's
  canonical git root, with `MEMORY.md` as the entrypoint. Worktrees of the same
  repo share one folder.
- **Shape:** `MEMORY.md` is an index, capped at roughly 200 lines and 25 KB; Rayu
  truncates anything longer rather than loading it whole.
- **Review:** `/remember` reviews the notes and proposes which ones should be
  promoted into `RAYU.md` or `RAYU.local.md`. It shows every proposal before
  changing anything.
- **Control:** toggle auto-memory in `/memory`, or set `autoMemoryEnabled` to
  `false` in settings. `autoMemoryDirectory` relocates the folder; `--bare`
  turns auto-memory (and memory-file discovery) off for a run.

Auto-memory is separate from the instruction hierarchy: it is loaded as notes
about you, not as checked-in policy, and `claudeMdExcludes` does not affect it.

Prefer one concrete line to a paragraph of principles, and promote a repeated
auto-memory note into `RAYU.md` once it is stable — `/remember` exists to do
exactly that. Re-read the files after `/init` and after big refactors; stale
instructions are worse than none.

## See also

- [Configuration](./05-configuration.md) — memory-related settings and the file hierarchy for settings
- [Slash commands](./07-slash-commands.md) — `/init`, `/memory`, `/remember`, and the rest
- [Skills & plugins](./26-skills-and-plugins.md) — on-demand procedures instead of always-on instructions
- [Hooks](./29-hooks.md) — commands that must run deterministically, not just be remembered
- [Sessions & checkpoints](./24-sessions-and-checkpoints.md) — where transcripts and per-project state live
