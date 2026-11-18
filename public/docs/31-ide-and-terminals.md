# 31. IDE & terminals

Rayu can connect to the editor you already have open. That connection is what
lets the agent see your open files and selections, share diagnostics, and offer
its diff views inside the editor. It is separate from the Rayucode panel: the
panel is its own chat surface, while IDE integration is a link between a
*terminal* Rayu session and the editor.

## What IDE integration gives you

- The editor's open file and current selection as context.
- Diagnostics and problems surfaced by the editor's language server.
- A live connection the agent can use for editor-side features instead of
  guessing from files on disk.

You do not need it to use Rayu — the CLI works standalone — but it makes a
terminal session aware of what you are looking at.

## Connect with /ide

Run `/ide` inside a Rayu session to see the editors Rayu can find and pick one.
The command shows available IDEs, any running editors whose workspace does not
match the current directory, and the current connection status. Selecting an IDE
connects this session to it.

| Command | Does |
|---|---|
| `/ide` | Show detected IDEs and connect to the one you choose. |
| `/ide open` | Open the current project (or worktree) in a selected IDE. For the VS Code family Rayu launches the editor; for JetBrains IDEs it tells you how to open it manually. |
| `rayu --ide` | Connect automatically at startup, but only when exactly one valid IDE is found. |

If Rayu cannot find your editor, make sure the Rayucode extension (or the
JetBrains plugin) is installed and the IDE is running. Only one Rayu session can
be connected to VS Code at a time.

> **Note:** When you start Rayu from an editor's integrated terminal, it is
> already attached to that editor, so `/ide` is mostly for terminals opened
> elsewhere. The command hides this advice when you are in a supported terminal.

## Supported IDEs

Rayu detects editors in two families:

| Family | Editors |
|---|---|
| VS Code family | Visual Studio Code, Cursor, Windsurf |
| JetBrains | IntelliJ IDEA, PyCharm, WebStorm, PhpStorm, RubyMine, CLion, GoLand, Rider, DataGrip, AppCode, DataSpell, Aqua, Gateway, Fleet, Android Studio |

Each needs its editor extension or plugin installed and running. For JetBrains,
install the Rayu plugin and restart the IDE so it writes its lockfile.

## How detection works

An editor extension advertises its running window by writing a lockfile to
`~/.rayu/ide/<port>.lock`. Rayu reads those files (plus `~/.claude/ide` for
interop with an installed Claude Code editor extension), matches the lockfile's
workspace folders against your current directory, and connects to the matching
port. Rayucode's own lockfiles are preferred when several editors are running.
Stale lockfiles are cleaned up as part of detection.

Because the contract is the lockfile, no manual port or URL configuration is
needed.

## Auto-connect and auto-install

Two settings in `/config` control the startup behaviour:

| Setting | Default | Effect |
|---|---|---|
| **Auto-connect to IDE (external terminal)** | off | Connect automatically at startup when exactly one valid IDE is available — the same behaviour as `--ide`, for terminals opened outside the editor. |
| **Auto-install IDE extension** | off | When Rayu runs inside a supported VS Code-family terminal and the Rayucode extension is missing, install it for you. JetBrains plugins are not auto-installed. |

Both are off by default, so nothing is installed or connected without your say-so.

## Shift+Enter with /terminal-setup

By default, `\` followed by Enter inserts a newline. To make **Shift+Enter** do
it, run `/terminal-setup`. What it does depends on the terminal:

| Terminal | What `/terminal-setup` installs |
|---|---|
| Apple Terminal (macOS) | Option-as-Meta plus a Shift+Return key map and a visual bell. |
| VS Code / Cursor / Windsurf | A `keybindings.json` entry that sends `ESC CR` to the terminal while it has focus. |
| Alacritty | A key binding in `alacritty.toml`. |
| Zed | A binding in `~/.config/zed/keymap.json`. |
| iTerm2, WezTerm, Ghostty, Kitty | Nothing needed — these support the kitty/CSI-u keyboard protocol natively, and the command is hidden. Warp also supports Shift+Enter natively. |

In any other terminal, `/terminal-setup` reports that it cannot configure the
shortcut and reminds you that `\`+Enter works everywhere. If you are inside
tmux or screen, run the setup directly in the terminal first; the binding then
persists when you return to the multiplexer.

Over Remote-SSH the VS Code family binding must be installed on your **local**
machine, not the remote server. In that case `/terminal-setup` prints the exact
entry to add by hand under *Preferences: Open Keyboard Shortcuts (JSON)*:

```json
[
  {
    "key": "shift+enter",
    "command": "workbench.action.terminal.sendSequence",
    "args": { "text": "\u001b\r" },
    "when": "terminalFocus"
  }
]
```

The file must be a JSON array. If it already has entries, add this object to it.

## Rayu in an integrated terminal

Running `rayu` in the VS Code, Cursor, Windsurf, or JetBrains integrated terminal
is the simplest setup: the editor is already detected, so IDE-aware features are
available without `/ide`. The terminal keeps its normal keyboard handling, which
is why `/terminal-setup` (above) matters for multi-line prompts.

For the terminal's own keybindings — cancelling a turn, image paste, history
search, and the rest — see [Keyboard & input](./22-keyboard-and-input.md).

## Attach a terminal session from VS Code

If you would rather watch the conversation in the editor, the Rayucode panel can
mirror a CLI session running in the same workspace: use the attach control in the
composer and pick the session. Prompts and approvals flow both ways and the
terminal keeps working. That flow, and the panel itself, are documented in
[VS Code extension](./17-vscode-extension.md).

## See also

- [VS Code extension](./17-vscode-extension.md) — the Rayucode panel, attach, and
  editor integration
- [Keyboard & input](./22-keyboard-and-input.md) — Shift+Enter, paste, and the
  full terminal shortcut set
- [Permissions & plan mode](./23-permissions-and-plan-mode.md) — approvals in the
  terminal
- [Troubleshooting](./10-troubleshooting.md) — when an editor is not detected
