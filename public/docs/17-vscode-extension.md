# 17. VS Code extension

**Rayucode** is the same agent as the terminal, inside Visual Studio Code: the
same tools, MCP servers, skills and slash commands, rendered in a webview with an
editor-native diff viewer, session history, and a context picker.

## Install

| Requirement | Detail |
|-------------|--------|
| VS Code | 1.85 or newer |
| Workspace | A folder you have **trusted**. Rayucode is disabled in Restricted Mode |
| Credential | A Rayu account, or a provider API key if your build allows BYO |

The extension id is **`RayuCode.rayucode`**.

```bash
code --install-extension RayuCode.rayucode
```

You can also install from the Extensions view (`Ctrl+Shift+X`, search
**Rayucode**, publisher `RayuCode`), or from the VS Code Extension card at
<https://rayucode.com/download>, which uses the `vscode:extension/RayuCode.rayucode`
protocol link and opens the install prompt locally.

After install, a monochrome Rayucode icon appears in the Activity Bar. VS Code
tints it to match the active theme, including high contrast.

### Why Restricted Mode is refused

The engine runs shell commands, edits files, starts the workspace's MCP servers,
and loads the workspace `.env` (which can redirect API endpoints). The extension
declares `untrustedWorkspaces.supported: false`, so it stays inert until you
trust the folder.

## Panels and commands

| Surface | What it is |
|---------|-----------|
| `Rayucode: Sessions` (Activity Bar) | Session list, history, and New Session |
| `Rayucode Context` (Explorer) | Drag files here to add them to the prompt |
| Editor tabs | Conversations opened from the sidebar |

Commands in the palette:

| Command | Does |
|---------|------|
| `Rayucode: New Session` | Start a conversation |
| `Rayucode: Open Settings` | The extension's settings tab |
| `Rayucode: Sign In` / `Sign Out` | Manage the editor's Rayu credential |
| `Rayucode: Add to Rayu Context` | Add the current file or selection |
| `Rayucode: Add Terminal Selection to Prompt` | Send selected terminal text to the composer |
| `Rayucode: Send Feedback` | Report a problem |

The first conversation opens in the sidebar. Press `+` again and the next one
opens as an editor tab; several can run at once, and switching tabs never
interrupts a turn in flight.

## Signing in is separate from the CLI

This is the most common surprise: **the editor and the terminal do not share a
login**.

The extension runs the same auth code as the CLI, but it points
`RAYU_AUTH_CONFIG_DIR` at VS Code's own global storage. The CLI leaves that
variable unset and uses `~/.rayu`. Two profiles, two refresh-token lifecycles, so
signing out of one cannot sign out the other.

| Shared through `~/.rayu` | Separate per surface |
|--------------------------|----------------------|
| Session history and transcripts | Rayu account session |
| Skills, `AGENTS.md` / `RAYU.md`, MCP config | Provider API keys |
| Config defaults | Login transport (how the browser callback returns) |

If the terminal is signed in and the editor asks you to sign in, that is expected.
Sign in again in the editor.

Tokens never reach the webview. The webview receives a boolean and a display
name, never an access token, refresh token, or expiry, because it renders model
and tool output.

## Which engine runs

The extension spawns a Rayu engine per open conversation:

1. `rayucode.engine.path`, if set to an absolute path. A `.mjs` / `.cjs` / `.js`
   file runs on the editor's Node; anything else runs directly. A relative path is
   rejected with a warning and the bundled engine is used instead.
2. The compiled engine a platform-specific VSIX ships at
   `bin/rayucode-engine` (`rayucode-engine.exe` on Windows).
3. `engine.mjs` on the editor's Node, as shipped by the universal VSIX.

| Setting | Effect |
|---------|--------|
| `rayucode.engine.path` | Run a different engine: an absolute path to a script or a compiled binary |
| `rayucode.engine.maxMemoryMB` | Per-engine memory ceiling. An engine that reaches it restarts, and your next message continues the conversation |
| `rayucode.contextDropView` | Show or hide the Rayucode Context pane |

Changing either engine setting requires a window reload; the extension prompts.

Rayu's own settings (models, effort, tool exposure, hooks) are **not** VS Code
settings. They live in `~/.rayu/config.toml` and are edited from the Rayucode
Settings tab, so the terminal sees the same values. Only the three
`rayucode.*` keys above belong to VS Code.

## Slash commands

Type `/` in the composer and the command menu opens, built from the same registry
the terminal uses. Commands the editor cannot run are hidden rather than offered.
Aliases and argument hints come from the engine.

A few behave differently in the editor:

| Command | In the editor |
|---------|---------------|
| `/clear`, `/new`, `/reset` | Restarts the tab's engine so the composer is genuinely empty |
| `/model` | Opens the model picker with the same catalog |
| `/compact` | Same compaction, with progress shown in the panel |

## Context

Three ways to put code in front of the model:

- Drag files into the **Rayucode Context** pane. It accepts an ordinary drag, no
  Shift needed. The chat panel itself needs Shift, because VS Code blanks a
  webview's pointer events while a file is being dragged.
- `Rayucode: Add to Rayu Context` on the current file or selection.
- Type `@` in the composer to mention a file or folder.

All three produce the same `@`-mention, so the transcript looks the same whichever
route you used.

## Sessions and history

The sidebar is the sessions hub:

- **Open now** lists live conversations. Switching is instant; closing one stops
  its engine.
- **History** groups stored sessions by **Today**, **Yesterday**,
  **Previous 7 Days**, **Previous 30 Days**, and **Older**, with a search box.
  Resuming a row opens it in an editor tab and continues that session.

History comes from the same session store the terminal uses, so the editor and
`rayu --resume` see the same sessions and titles, including sessions started in
another worktree of the same repository.

## Review and diffs

File changes open in VS Code's own diff viewer, so you review them with the same
UI you use for a pull request: inline commenting, word-level highlighting, and
theme-correct colors. Edits the agent made are rewindable, because file
checkpointing is enabled for the editor's engine.

## Remote-SSH

Account sign-in needs a browser callback to reach the process running the
extension host. Over Remote-SSH the extension asks VS Code to forward the callback
port, which usually works but can time out when the sign-in site cannot reach the
forwarded port.

If sign-in keeps timing out on a remote workspace, run the CLI on the remote host
and use the terminal, or set a Rayu API key. The remote terminal's CLI profile and
the editor profile are still separate.

## Troubleshooting

| Symptom | Cause and fix |
|---------|---------------|
| Extension is greyed out / inert | The folder is not trusted. Trust it, or open a trusted workspace |
| "Sign in to use Rayu" though the CLI is signed in | Expected: separate profiles. Sign in in the editor |
| `rayucode.engine.path` ignored | It must be an absolute path. A warning appears in the output channel |
| Engine exits immediately | Run the engine by hand. A script engine needs a Node that can run `.mjs`; a binary engine needs its exec bit (the extension restores it when it can) |
| Conversation restarts mid-answer | The memory ceiling was reached. Raise `rayucode.engine.maxMemoryMB` |
| No session history | The workspace is different, or `~/.rayu` is not readable from the extension host, which is normal on a remote workspace whose home differs |
| Slash command missing | Some commands are terminal-only and are hidden in the editor on purpose |

## Next

Next: [Subscription plans →](./18-subscription-plans.md)
