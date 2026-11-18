# 22. Keyboard & input

The prompt is a small editor with a few modes. This page covers sending,
canceling and shaping what you type, plus the prefixes that switch modes.

## Send & newlines

- **Enter** sends the prompt.
- **`\` then Enter** inserts a newline. This works in every terminal.
- **Shift+Enter** inserts a newline once Rayu can receive it: natively in
  terminals that report modified keys (iTerm2, WezTerm, Ghostty, Kitty, Warp),
  or after running `/terminal-setup` for Apple Terminal, VS Code's integrated
  terminal, Alacritty and Zed.
- **Option+Enter** (Meta+Enter) also inserts a newline where the terminal
  reports it.

> **Note:** The hint under the prompt shows the key that works in your
> terminal. In Apple Terminal without `/terminal-setup`, Shift+Enter is
> indistinguishable from Enter, so Rayu falls back to `\`+Enter.

## Cancel & clear

- **Esc** stops the turn that is running. The partial answer stays in the
  transcript.
- **Esc twice quickly** clears the input and keeps it in history. With an empty
  prompt and at least one message, it opens the message selector instead — the
  same view `/rewind` opens.
- **Ctrl+C** clears a non-empty prompt; press it twice quickly to exit Rayu.
- **Ctrl+D** exits from an empty prompt (twice, to confirm). With text in the
  prompt it deletes the character under the cursor, like readline.

Both exit shortcuts need the two presses within a moment of each other, so one
stray keypress never closes your session.

## Input prefixes

The first character of the prompt can switch modes. The hint line lists them.

| Prefix | Mode | What it does |
|--------|------|--------------|
| `!` | Bash | Run the rest as a shell command, without the model. |
| `/` | Commands | Run a slash command or skill. |
| `@` | Files | Type-ahead over files; pick one to attach its path. |

**Bash mode** keeps your shell habits: type-ahead comes from your shell history,
and the output is added to the conversation without an AI turn. Press Backspace
or Esc at the start of the line to return to normal prompt mode.

**File mentions** attach a path — and its contents when the model needs them —
so you can write `look at @src/auth.ts` without pasting code. When an IDE is
connected, type-ahead also offers line ranges.

**Slash commands** are listed in [Slash commands](./07-slash-commands.md).

## Images

Paste a screenshot straight into the prompt:

- **Ctrl+V** on macOS and Linux, **Alt+V** on Windows.
- PNG, JPEG, GIF and WebP are supported; large images are resized for you.
- Choose a vision-capable model — text-only models cannot read the image.

An image pasted while you answer a permission prompt becomes feedback for the
model instead of a new prompt. On WSL, Rayu converts Windows BMP clipboard
images to PNG automatically.

## Queueing & side questions

You do not have to wait for a turn to finish.

- **Submit while Rayu is working** and the message is queued. It runs when the
  current turn ends, in order, images included.
- **Esc with a queued command** pops it back into the prompt so you can edit or
  discard it.
- **`/btw <question>`** asks a side question without adding it to the main
  conversation or interrupting the turn.

## Shortcut reference

Global shortcuts work anywhere in the session.

| Key | Action |
|-----|--------|
| `Ctrl+L` | Redraw the screen. |
| `Ctrl+T` | Show or hide the task list. |
| `Ctrl+O` | Open the transcript. |
| `Ctrl+R` | Search prompt history. |
| `Ctrl+C` | Interrupt the turn; press twice to exit. |
| `Ctrl+D` | Exit from an empty prompt. |
| `Ctrl+Z` | Suspend Rayu (Unix); `fg` returns. |
| `Ctrl+X Ctrl+K` | Stop running subagents. |

Chat and prompt keys:

| Key | Action |
|-----|--------|
| `Shift+Tab` | Cycle permission modes (`Alt+M` where Shift+Tab cannot arrive). |
| `Alt+P` | Model picker. |
| `Alt+O` | Toggle fast mode, when available. |
| `Alt+T` | Toggle extended thinking. |
| `Ctrl+G`, `Ctrl+X Ctrl+E` | Edit the prompt in `$EDITOR`. |
| `Ctrl+S` | Stash the prompt. |
| `Ctrl+_`, `Ctrl+Shift+-` | Undo input edits. |
| `Ctrl+B` | Send the running foreground task to the background. |
| `Up` / `Down` | Previous / next prompt in history. |
| `Tab` / `Esc` | Accept / dismiss autocomplete. |

`Alt` is Option on macOS. The transcript has its own keys: `Ctrl+E` shows all
detail, `q` or `Esc` closes it. To scroll and copy, use `PageUp` / `PageDown`,
`Ctrl+Home` / `Ctrl+End`, and `Ctrl+Shift+C` for a selection. In tmux, `Ctrl+B`
is the prefix key, so press it twice to reach Rayu.

## Vim mode

`/vim` switches the prompt editor between Vim bindings and standard readline
bindings. In Vim mode, `Esc` toggles between INSERT and NORMAL and the footer
shows the current mode. The choice persists across sessions.

## History & transcript

Each input mode keeps its own history: prompts recall prompts, bash mode recalls
commands. `Ctrl+R` opens a searchable history — `Enter` runs the match, `Esc`
returns it to the prompt. `Ctrl+O` opens the full transcript.

## Custom keybindings

`/keybindings` opens — or creates — `~/.rayu/keybindings.json`
(`$RAYU_CONFIG_DIR/keybindings.json` if you moved the config directory). The
file holds a `bindings` array; each block has a `context` and a map from a key
chord to an action.

```json
{
  "bindings": [
    {
      "context": "Chat",
      "bindings": {
        "ctrl+x ctrl+p": "chat:modelPicker"
      }
    }
  ]
}
```

Changes reload as soon as you save. Action names are the ones the built-in
bindings use, such as `chat:submit` or `app:toggleTranscript`.

Some keys are reserved: `Ctrl+C`, `Ctrl+D` and `Ctrl+M` cannot be rebound, and
`Ctrl+Z` / `Ctrl+\` are usually caught by the terminal before Rayu sees them.

> **Note:** Keybinding customization is rolled out per build and account. If
> `/keybindings` is not in your command list, your build uses the defaults and
> the file is ignored.

## See also

- [Permissions & plan mode](./23-permissions-and-plan-mode.md)
- [Sessions & checkpoints](./24-sessions-and-checkpoints.md)
- [Slash commands](./07-slash-commands.md)
- [Quickstart](./02-quickstart.md)
