# 24. Sessions & checkpoints

A session is one conversation plus the edits it made, saved as you go. This page
covers where sessions live, how to continue them, how to branch or rewind, and
how to work in a git worktree.

## Where sessions live

Every session is appended to a transcript of JSON lines under
`~/.rayu/projects/<project>/<session-id>.jsonl`, where `<project>` is derived
from the working directory. Subagent transcripts sit under
`<session-id>/subagents/`, and plan files under `~/.rayu/plans/`. Setting
`RAYU_CONFIG_DIR` moves the whole tree.

- Transcripts are kept for `cleanupPeriodDays` (default 30 days; `0` disables
  saving).
- `--no-session-persistence` with `-p` saves nothing.
- Sessions are per project: `rayu` in the same directory sees the same history;
  another directory has its own.

## Continue & resume

| How | What it does |
|-----|--------------|
| `rayu -c` | Continue the most recent session in this directory. |
| `rayu -r` | Open the session picker. |
| `rayu -r <id\|term>` | Resume by session id or search term. |
| `/resume [id or term]` | Same, from inside a session (alias `/continue`). |
| `--from-pr [pr\|term]` | Resume the session linked to a PR (number or URL). |
| `-n, --name <name>` | Name a new session up front. |
| `--session-id <uuid>` | Use a specific id (must not already exist). |
| `--fork-session` | Create a new id when resuming instead of reusing the old one. |

The picker searches titles and conversation text. For scripts, `rayu -c -p
"…"` resumes the last session and prints the answer.

## Rename & branch

`/rename [name]` sets the title shown in `/resume` and in the terminal title.
`/branch [name]` (alias `/fork`) copies the conversation at the current point
into a new session and leaves the original intact — useful for trying two
approaches from the same context.

## Checkpoints & rewind

Rayu saves checkpoints of its edits as it works. `/rewind` (alias
`/checkpoint`) opens the message selector:

1. Choose the message you want to return to.
2. Choose what to restore: **Restore code and conversation**, **Restore
   conversation**, or **Restore code**.

Restoring the code rewinds the files Rayu changed after that message; restoring
the conversation removes the later turns so you can ask again with different
context. Choosing both is the usual way to back out of a turn that went wrong.

## Review pending edits

Every edit is shown as a diff when it happens, and Rayu keeps a record of it so
you can keep or undo it later.

| Command | What it does |
|---------|--------------|
| `/diff` | Uncommitted changes and per-turn diffs. |
| `/review_detail [file]` | Detailed diff of one pending Rayu change. |
| `/keep [file]` | Keep pending Rayu file changes. |
| `/undo [file\|all]` | Undo pending Rayu changes (`all` undoes everything). |
| `/files` | List the files currently in context. |

These commands work on the edits Rayu made. Use git for the rest of the working
tree and for the final commit.

## Export & copy

- `/export [filename]` writes the conversation to a file, or to the clipboard
  when you leave the filename out.
- `/copy [N]` copies Rayu's last response, or the Nth-latest.

Both are handy for pasting a review into a PR or a chat without retyping it.

## Git worktrees

`rayu -w [name]` starts the session in a fresh git worktree, created from your
repository, so the work happens on its own branch without touching your main
checkout. The name may also be a PR reference — `#123` or a GitHub PR URL — to
base the worktree on that pull request.

- `--tmux` creates a tmux session for the worktree. It requires `-w`, is not
  available on Windows, and uses iTerm2 native panes when it can;
  `--tmux=classic` forces plain tmux.
- `worktree.symlinkDirectories` and `worktree.sparsePaths` in settings keep big
  directories such as `node_modules` out of the copy.
- `/resume` finds sessions across worktrees of the same repository.

## See also

- [Keyboard & input](./22-keyboard-and-input.md)
- [Permissions & plan mode](./23-permissions-and-plan-mode.md)
- [Configuration](./05-configuration.md)
- [CLI reference](./06-cli-reference.md)
