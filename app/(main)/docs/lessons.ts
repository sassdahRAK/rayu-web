/**
 * Lesson data for the article reader, mirrored from the local lesson player
 * (animation-picture-docx/lesson-player/lessons.js). Pure data: safe to import
 * from both server and client components.
 */

export type LessonKind = 'terminal' | 'prompt' | 'keys' | 'flow' | 'settings'

export interface LessonStep {
  title: string
  caption: string
  kind: LessonKind
  label: string
  input: string
  output: string
}

export interface Lesson {
  slug: string
  title: string
  group: string
  heading: string
  summary: string
  steps: LessonStep[]
}

export const LESSONS: Lesson[] = [
  {
    "slug": "01-installation",
    "title": "Installation",
    "group": "Get started",
    "heading": "Install RayuCode in one command",
    "summary": "Install the native rayu binary and verify it in seconds.",
    "steps": [
      {
        "title": "Run the installer",
        "caption": "The script checks SHA256SUMS and needs no Node, npm, or root.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "curl -fsSL https://rayucode.com/install | bash",
        "output": "Installs to ~/.local/bin/rayu"
      },
      {
        "title": "Confirm the version",
        "caption": "Open a new terminal first so your PATH picks up the fresh binary.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu version",
        "output": "Prints the installed version"
      },
      {
        "title": "Choose an update channel",
        "caption": "Update on stable, or opt into preview releases when you want early builds.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu update --channel preview",
        "output": "Switches to preview channel"
      },
      {
        "title": "Work across surfaces",
        "caption": "All three surfaces share sessions, skills, MCP servers, and settings.",
        "kind": "flow",
        "label": "RayuCode",
        "input": "CLI, Desktop, VS Code",
        "output": "One shared daemon and config"
      }
    ]
  },
  {
    "slug": "02-quickstart",
    "title": "Quickstart",
    "group": "Get started",
    "heading": "Your first RayuCode session",
    "summary": "Start Rayu in a project, sign in, and ask how the code works.",
    "steps": [
      {
        "title": "Start in your project",
        "caption": "Open your project folder, then launch Rayu inside it.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "cd ~/projects/my-app",
        "output": "rayu"
      },
      {
        "title": "Sign in to Rayu",
        "caption": "On first launch, sign in with your Rayu account or paste an API key.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/login",
        "output": "Browser sign-in opens"
      },
      {
        "title": "Ask your first question",
        "caption": "Rayu reads the workspace with its built-in tools and streams the answer.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "Explain how authentication works in this repo.",
        "output": "Explores files and answers"
      },
      {
        "title": "Ask a focused follow-up",
        "caption": "Mention a file with @ to focus a follow-up question on it.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "@src/auth/session.rs check token refresh races",
        "output": "Checks that file for races"
      }
    ]
  },
  {
    "slug": "08-desktop-app",
    "title": "Desktop app",
    "group": "Get started",
    "heading": "RayuCode Desktop, same engine",
    "summary": "Run Rayu in a native app with the same sessions and skills.",
    "steps": [
      {
        "title": "Install RayuCode Desktop",
        "caption": "macOS and Linux install with one script; Windows uses Microsoft Store or its script.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "curl -fsSL https://rayucode.com/desktop | bash",
        "output": "Installs RayuCode Desktop"
      },
      {
        "title": "Sign in independently",
        "caption": "Desktop keeps its own sign-in, so signing out never logs out the CLI.",
        "kind": "settings",
        "label": "Settings",
        "input": "Account & Usage > Sign in",
        "output": "Stores desktop auth only"
      },
      {
        "title": "Open the inspector",
        "caption": "The Right Inspector previews diffs, files, terminal output, and documents.",
        "kind": "keys",
        "label": "Desktop",
        "input": "Cmd/Ctrl+J",
        "output": "Toggles Terminal tab"
      },
      {
        "title": "Open a side chat",
        "caption": "Press Cmd/Ctrl+; from any view to toggle the quick Side Chat Drawer.",
        "kind": "keys",
        "label": "Desktop",
        "input": "Cmd/Ctrl+;",
        "output": "Toggles Side Chat Drawer"
      }
    ]
  },
  {
    "slug": "17-vscode-extension",
    "title": "VS Code extension",
    "group": "Get started",
    "heading": "Bring Rayu into your editor",
    "summary": "Use Rayu's coding agent directly in VS Code with shared settings.",
    "steps": [
      {
        "title": "Install the extension",
        "caption": "No separate CLI install needed; the extension fetches a verified binary.",
        "kind": "settings",
        "label": "VS Code",
        "input": "Install RayuCode.rayucode",
        "output": "Auto-installs the rayu engine"
      },
      {
        "title": "Sign in inside VS Code",
        "caption": "Signing in or out in VS Code never disturbs your CLI or Desktop session.",
        "kind": "settings",
        "label": "VS Code",
        "input": "Sign In to RayuCode",
        "output": "Stores vscode auth separately"
      },
      {
        "title": "Add selection to context",
        "caption": "Send the code you selected to RayuCode as focused context.",
        "kind": "keys",
        "label": "VS Code",
        "input": "Cmd/Ctrl+Shift+L",
        "output": "Adds selection to context"
      },
      {
        "title": "Open Mission Control",
        "caption": "Open the full-width workspace panel, or split it beside your editor.",
        "kind": "keys",
        "label": "VS Code",
        "input": "Cmd/Ctrl+Shift+R",
        "output": "Opens Mission Control panel"
      }
    ]
  },
  {
    "slug": "16-telegram",
    "title": "Telegram bot",
    "group": "Get started",
    "heading": "Your agent, now on Telegram",
    "summary": "Send prompts from your phone and approve tools in chat.",
    "steps": [
      {
        "title": "Pair your Telegram chat",
        "caption": "Run it while the Rayu daemon is up, then tap Start on your phone.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu telegram link",
        "output": "Prints a t.me pairing link"
      },
      {
        "title": "Pick a session",
        "caption": "One chat drives one session at a time; tap the one you want.",
        "kind": "prompt",
        "label": "Telegram",
        "input": "/sessions",
        "output": "Lists open sessions to tap"
      },
      {
        "title": "Approve tools in chat",
        "caption": "Every tool call waits for your tap in the chat, up to two minutes.",
        "kind": "flow",
        "label": "Telegram",
        "input": "Tool call needs approval",
        "output": "Allow or Deny card appears"
      },
      {
        "title": "Check the link status",
        "caption": "Check the link health, or run rayu telegram disconnect to unlink it.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu telegram status",
        "output": "Shows bot, mode, and daemon"
      }
    ]
  },
  {
    "slug": "22-keyboard-and-input",
    "title": "Keyboard & input",
    "group": "Guides",
    "heading": "Keys that speed up your flow",
    "summary": "Master the terminal shortcuts that keep your hands on the keys.",
    "steps": [
      {
        "title": "Add a newline",
        "caption": "If it sends instead, run /terminal-setup to fix your terminal.",
        "kind": "keys",
        "label": "Rayu",
        "input": "Shift+Enter",
        "output": "Inserts a newline"
      },
      {
        "title": "Switch queue and steer",
        "caption": "Queue waits for the current turn; steer sends your message right now.",
        "kind": "keys",
        "label": "Rayu",
        "input": "Ctrl+Tab",
        "output": "Toggles queue and steer"
      },
      {
        "title": "Rewind the conversation",
        "caption": "Jump back to an earlier message without retyping your conversation.",
        "kind": "keys",
        "label": "Rayu",
        "input": "Esc on empty prompt",
        "output": "Opens the rewind selector"
      },
      {
        "title": "Run shell inline",
        "caption": "Run a quick shell check with ! without starting an agent turn.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "!git status --short",
        "output": "Runs shell inline"
      }
    ]
  },
  {
    "slug": "23-permissions-and-plan-mode",
    "title": "Permissions & safety",
    "group": "Guides",
    "heading": "Stay in control of every change",
    "summary": "Choose how much autonomy Rayu has and gate risky actions.",
    "steps": [
      {
        "title": "Switch permission modes",
        "caption": "Move between Ask, Auto-edit, Plan, Full Manage, and Orchestrator.",
        "kind": "keys",
        "label": "Rayu",
        "input": "Shift+Tab",
        "output": "Cycles permission modes"
      },
      {
        "title": "Plan before editing",
        "caption": "Plan mode is read-only; /plan produces a structured plan card for review.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/plan split the config parser",
        "output": "Plan card for review"
      },
      {
        "title": "Know the safety gate",
        "caption": "Even in Full Manage, destructive commands go through the built-in gate.",
        "kind": "flow",
        "label": "Rayu",
        "input": "Destructive shell command",
        "output": "Checked by safety gate first"
      },
      {
        "title": "Restrict available tools",
        "caption": "Hide tools per run, or set tool profiles and allowlists in config.toml.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu --disabled-tools bash",
        "output": "Runs with bash disabled"
      }
    ]
  },
  {
    "slug": "24-sessions-and-checkpoints",
    "title": "Sessions & checkpoints",
    "group": "Guides",
    "heading": "Pick up right where you left off",
    "summary": "Resume, fork, and rewind sessions without losing your work.",
    "steps": [
      {
        "title": "Resume a past session",
        "caption": "The picker opens your project's sessions and searches names or transcript text.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu --resume",
        "output": "Opens the session picker"
      },
      {
        "title": "Rewind to a checkpoint",
        "caption": "Rewind restores conversation state to an earlier message.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/rewind 4",
        "output": "Drops messages after 4"
      },
      {
        "title": "Compact the conversation",
        "caption": "Compaction shrinks long history so work continues in the context window.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/compact",
        "output": "Summarizes older messages"
      },
      {
        "title": "Fork to try another path",
        "caption": "Explore two approaches from the same point while this one stays untouched.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/fork try the cache approach",
        "output": "Opens a parallel session"
      }
    ]
  },
  {
    "slug": "25-memory-and-project-instructions",
    "title": "Memory & project instructions",
    "group": "Guides",
    "heading": "Stop repeating your project rules",
    "summary": "Teach Rayu your build commands and conventions once per project.",
    "steps": [
      {
        "title": "Add project instructions",
        "caption": "Rayu reads AGENTS.md and RAYU.md at the start of every session.",
        "kind": "flow",
        "label": "Project",
        "input": "Create AGENTS.md",
        "output": "Loaded as instructions"
      },
      {
        "title": "Share what matters",
        "caption": "Include non-obvious commands and conventions, not what Rayu can discover.",
        "kind": "flow",
        "label": "AGENTS.md",
        "input": "Build, test, style rules",
        "output": "Fewer repeated corrections"
      },
      {
        "title": "Toggle auto-memory",
        "caption": "Auto-memory recalls notes per project; toggle it off for one session.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/memory off",
        "output": "Disables memory this session"
      },
      {
        "title": "Search auto-memory",
        "caption": "Search, inspect, or prune the auto-memory store from your shell.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu memory search \"test command\"",
        "output": "Finds remembered notes"
      }
    ]
  },
  {
    "slug": "26-skills-and-plugins",
    "title": "Skills & plugins",
    "group": "Guides",
    "heading": "Reusable procedures on demand",
    "summary": "Run a saved workflow by name or describe the task in plain language.",
    "steps": [
      {
        "title": "Create a skill",
        "caption": "A skill is a folder with SKILL.md declaring name and description.",
        "kind": "settings",
        "label": "SKILL.md",
        "input": "name: release-check",
        "output": "Available as /release-check"
      },
      {
        "title": "Invoke the skill",
        "caption": "Type slash to pick it, or describe the task so the model matches it.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/release-check",
        "output": "Runs the saved procedure"
      },
      {
        "title": "Install shared skills",
        "caption": "Add --project to install into ./.rayu/skills for this repository only.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu skills install owner/repo --skill release-check",
        "output": "Installs the skill globally"
      },
      {
        "title": "List loaded skills",
        "caption": "See what is loaded, plus endorsed skills you have not installed yet.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/skills",
        "output": "Lists loaded skills and paths"
      }
    ]
  },
  {
    "slug": "27-mcp",
    "title": "MCP servers",
    "group": "Guides",
    "heading": "Connect Rayu to external tools",
    "summary": "Bring issue trackers, databases, and other tools in through MCP.",
    "steps": [
      {
        "title": "Declare an MCP server",
        "caption": "Declare servers in JSON: a command for local stdio, or a URL for remote.",
        "kind": "settings",
        "label": "mcp.json",
        "input": "Add a filesystem server",
        "output": "Tools join the tool set"
      },
      {
        "title": "List configured servers",
        "caption": "Inspect the merged configuration and local auth state without connecting.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu mcp list",
        "output": "Shows configured servers"
      },
      {
        "title": "Test one server",
        "caption": "Test connects once to show info and tools; remote OAuth uses rayu mcp login.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu mcp test github",
        "output": "Lists that server's tools"
      },
      {
        "title": "Spot namespaced tools",
        "caption": "A server's tools join the model's tool set under a namespaced name.",
        "kind": "flow",
        "label": "Rayu",
        "input": "mcp__server__tool",
        "output": "Namespaced MCP tool name"
      }
    ]
  },
  {
    "slug": "28-subagents-and-orchestrator",
    "title": "Subagents & orchestrator",
    "group": "Guides",
    "heading": "Parallel workers, one coordinator",
    "summary": "Coordinate parallel workers that edit separate parts of a task.",
    "steps": [
      {
        "title": "Turn on Orchestrator",
        "caption": "In Orchestrator mode the main agent coordinates instead of editing alone.",
        "kind": "keys",
        "label": "Rayu",
        "input": "Shift+Tab",
        "output": "Selects Orchestrator mode"
      },
      {
        "title": "Delegate the work",
        "caption": "The coordinator assigns owned file packets and spawns parallel workers.",
        "kind": "flow",
        "label": "Orchestrator",
        "input": "Task splits into lanes",
        "output": "Workers edit owned files"
      },
      {
        "title": "Watch worker progress",
        "caption": "Watch live workers, background tasks, and session status in one dashboard.",
        "kind": "keys",
        "label": "Rayu",
        "input": "Alt+N",
        "output": "Opens Project Activity"
      },
      {
        "title": "Review with a subagent",
        "caption": "Run /review or /judge when you want an extra verification pass.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/review",
        "output": "Runs a code review pass"
      }
    ]
  },
  {
    "slug": "29-hooks",
    "title": "Hooks",
    "group": "Guides",
    "heading": "Enforce your rules on every turn",
    "summary": "Run your own scripts at fixed session points for consistent guardrails.",
    "steps": [
      {
        "title": "Configure a hook",
        "caption": "Hooks live under [hooks] in config.toml; only add scripts you trust.",
        "kind": "settings",
        "label": "config.toml",
        "input": "pre_tool = \"~/bin/rayu-tool-policy\"",
        "output": "Policy runs before every tool"
      },
      {
        "title": "Block with exit code 2",
        "caption": "On pre_tool, exit 2 blocks the call and sends stderr to the model.",
        "kind": "terminal",
        "label": "Hook",
        "input": "Exit code 2 with stderr",
        "output": "Tool call is blocked"
      },
      {
        "title": "Feed lint output back",
        "caption": "Runs after successful tool calls and adds stdout to what the model sees.",
        "kind": "flow",
        "label": "Hook",
        "input": "Lint output on stdout",
        "output": "Appended to tool result"
      },
      {
        "title": "Disable a hook for a run",
        "caption": "An empty override turns a configured hook off for one run.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "RAYU_HOOK_PRE_TOOL=''",
        "output": "Disables it for this run"
      }
    ]
  },
  {
    "slug": "30-headless-and-ci",
    "title": "Headless & CI",
    "group": "Guides",
    "heading": "Automate Rayu in scripts and CI",
    "summary": "Run one prompt headlessly and get clean JSON or NDJSON output.",
    "steps": [
      {
        "title": "Run one prompt headlessly",
        "caption": "rayu run sends one message, prints the answer, and exits.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu run \"summarize the last 5 commits\"",
        "output": "Prints the answer and exits"
      },
      {
        "title": "Request JSON output",
        "caption": "JSON output plus exit codes keep shell checks and jq reliable.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu --quiet run --json \"reply with exactly: OK\"",
        "output": "Prints one result object"
      },
      {
        "title": "Continue in a second run",
        "caption": "Save session_id from JSON output, then resume it in the next call.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu --quiet run --json --resume \"$session\"",
        "output": "Continues with prior context"
      },
      {
        "title": "Stream events as NDJSON",
        "caption": "NDJSON streams tool and text events; parse the final done line.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu --quiet run --ndjson \"fix the failing test\"",
        "output": "Streams events; last is done"
      }
    ]
  },
  {
    "slug": "31-ide-and-terminals",
    "title": "IDEs & terminals",
    "group": "Guides",
    "heading": "Use Rayu in your favorite editor",
    "summary": "Connect Rayu to ACP editors and tune your terminal for best results.",
    "steps": [
      {
        "title": "Connect an ACP editor",
        "caption": "Zed, JetBrains IDEs, and Neovim can launch Rayu as their ACP agent.",
        "kind": "terminal",
        "label": "Editor",
        "input": "rayu acp --profile extended",
        "output": "Editor drives Rayu over ACP"
      },
      {
        "title": "Fix Shift+Enter",
        "caption": "Run it when Shift+Enter sends your prompt instead of adding a line.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/terminal-setup",
        "output": "Fixes Shift+Enter newlines"
      },
      {
        "title": "Audit key conflicts",
        "caption": "Spot clashes with your terminal, tmux, or OS global shortcuts.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/keys",
        "output": "Finds keybinding conflicts"
      },
      {
        "title": "Tune tmux keys",
        "caption": "Enable extended keys when modified keys misbehave inside tmux.",
        "kind": "settings",
        "label": "tmux.conf",
        "input": "set -g extended-keys on",
        "output": "Enables extended keys in tmux"
      }
    ]
  },
  {
    "slug": "11-remote-ssh-and-bridges",
    "title": "Remote SSH & bridges",
    "group": "Guides",
    "heading": "Run Rayu where your code lives",
    "summary": "Keep files and execution on a remote host while using the local UI.",
    "steps": [
      {
        "title": "Attach over SSH",
        "caption": "Files, tools, and credentials stay on the remote host while the TUI runs locally.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu --ssh dev --remote-working-dir /srv/my-app",
        "output": "Local TUI, remote workspace"
      },
      {
        "title": "Reattach to the session",
        "caption": "Turns keep running remotely if your laptop sleeps or drops the network.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu --ssh dev --resume session_remote_id",
        "output": "Reattaches after a disconnect"
      },
      {
        "title": "Bridge Claude Code",
        "caption": "Route Anthropic's Claude Code CLI through your Rayu account and models.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu --claude-code",
        "output": "Launches Claude Code on Rayu"
      },
      {
        "title": "Check ambient mode",
        "caption": "Ambient mode is opt-in, runs on git branches, and pauses while you are active.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu ambient status",
        "output": "Shows background loop state"
      }
    ]
  },
  {
    "slug": "32-media-generation",
    "title": "Media generation",
    "group": "Guides",
    "heading": "Generate media through the gateway",
    "summary": "Call hosted image and video models from your own code with one key.",
    "steps": [
      {
        "title": "Know where it lives",
        "caption": "Media generation is a gateway API feature for your own code, not the agent.",
        "kind": "flow",
        "label": "Rayu",
        "input": "No image or video tool",
        "output": "Agent draws by writing code"
      },
      {
        "title": "Discover media models",
        "caption": "Read each catalog entry for pricing, resolution, and capability limits.",
        "kind": "terminal",
        "label": "API",
        "input": "GET /v1/models?modality=image",
        "output": "Lists your image models"
      },
      {
        "title": "Generate an image",
        "caption": "Send model, prompt, and size; the response follows the OpenAI images shape.",
        "kind": "terminal",
        "label": "API",
        "input": "POST /v1/images/generations",
        "output": "Returns image data or URL"
      },
      {
        "title": "Generate a video",
        "caption": "Video runs slowly, so allow minutes; charges follow seconds actually produced.",
        "kind": "terminal",
        "label": "API",
        "input": "POST /v1/videos/generations",
        "output": "Billed per second produced"
      }
    ]
  },
  {
    "slug": "04-models",
    "title": "Models",
    "group": "Models and providers",
    "heading": "Pick the right model for the job",
    "summary": "Switch models live and tune reasoning effort for each kind of task.",
    "steps": [
      {
        "title": "Open the model picker",
        "caption": "Browse the live catalog, search, and switch models without restarting.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/model",
        "output": "Opens the model picker"
      },
      {
        "title": "Switch by exact id",
        "caption": "Pass the exact model id from rayu model list to switch directly.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/model deepseek-v4.1-flash-cloud",
        "output": "Switches model immediately"
      },
      {
        "title": "Set reasoning effort",
        "caption": "Raise reasoning effort for tricky work; lower it for quick edits.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/effort high",
        "output": "Deeper reasoning for hard bugs"
      },
      {
        "title": "List model ids",
        "caption": "Use these exact ids with --model flags, config.toml, and API calls.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu model list",
        "output": "Lists every model id"
      }
    ]
  },
  {
    "slug": "03-providers",
    "title": "Providers & authentication",
    "group": "Models and providers",
    "heading": "One sign-in, every hosted model",
    "summary": "Authenticate once to reach every model your plan includes.",
    "steps": [
      {
        "title": "Sign in from the shell",
        "caption": "Sign in with your Rayu account; tokens refresh automatically.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu login",
        "output": "Browser OAuth signs you in"
      },
      {
        "title": "Sign in without a browser",
        "caption": "Use the QR and URL flow on SSH or headless machines.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu login --no-browser",
        "output": "Prints QR code and URL"
      },
      {
        "title": "Check account status",
        "caption": "Confirm which account, plan, and credit balance you are using.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu account status",
        "output": "Shows email, plan, and credits"
      },
      {
        "title": "Use an API key instead",
        "caption": "For headless runs, export a Rayu API key instead of signing in.",
        "kind": "flow",
        "label": "Shell",
        "input": "RAYU_API_KEY=rayu_sk_live_...",
        "output": "Authenticates scripts and CI"
      }
    ]
  },
  {
    "slug": "15-api-keys",
    "title": "API keys and the Rayu API",
    "group": "Models and providers",
    "heading": "Call Rayu models from your code",
    "summary": "Create scoped API keys and call any plan model from your own app.",
    "steps": [
      {
        "title": "Create an API key",
        "caption": "Copy the key at creation; Rayu stores only a hash, never the key.",
        "kind": "settings",
        "label": "Dashboard",
        "input": "API Keys > Generate API Key",
        "output": "Shown once; store it safely"
      },
      {
        "title": "Call the gateway",
        "caption": "One key reaches many models; pick the model per request in the body.",
        "kind": "terminal",
        "label": "API",
        "input": "POST /v1/chat/completions",
        "output": "OpenAI-compatible response"
      },
      {
        "title": "Scope the key",
        "caption": "Keys can carry a model allowlist, credit cap, rate limit, and expiry.",
        "kind": "settings",
        "label": "Dashboard",
        "input": "allowedModels, creditLimit",
        "output": "Narrower key scope and caps"
      },
      {
        "title": "Handle limits by reason",
        "caption": "Each 429 carries a reason, so you retry the right limit correctly.",
        "kind": "flow",
        "label": "API",
        "input": "HTTP 429",
        "output": "Check reason before retrying"
      }
    ]
  },
  {
    "slug": "33-audio-api",
    "title": "Audio API (STT, TTS & Live Translation)",
    "group": "Models and providers",
    "heading": "Speech, voice, and live translation",
    "summary": "Add transcription, speech, and realtime translation with the same key.",
    "steps": [
      {
        "title": "Find audio models",
        "caption": "Each audio model shows its operation, per-second price, and codecs.",
        "kind": "terminal",
        "label": "API",
        "input": "GET /v1/models?modality=audio",
        "output": "Lists audio models and prices"
      },
      {
        "title": "Transcribe audio",
        "caption": "Upload audio as multipart form data with an stt_batch model id.",
        "kind": "terminal",
        "label": "API",
        "input": "POST /v1/audio/transcriptions",
        "output": "Returns text and segments"
      },
      {
        "title": "Generate speech",
        "caption": "Send text, voice, and format; the response body is playable audio data.",
        "kind": "terminal",
        "label": "API",
        "input": "POST /v1/audio/speech",
        "output": "Returns raw audio bytes"
      },
      {
        "title": "Start realtime audio",
        "caption": "Mint a 30-second ticket server-side for streaming STT, voice, or translation.",
        "kind": "terminal",
        "label": "API",
        "input": "POST /v1/realtime/ticket",
        "output": "Single-use WebSocket ticket"
      }
    ]
  },
  {
    "slug": "18-subscription-plans",
    "title": "Subscription plans",
    "group": "Plans and billing",
    "heading": "Find the plan that fits you",
    "summary": "Compare plan tiers, shared team pools, and pay-as-you-go top-ups.",
    "steps": [
      {
        "title": "Understand the ladder",
        "caption": "Higher tiers inherit features and hosted models, but not credits.",
        "kind": "flow",
        "label": "Plans",
        "input": "Free > Basic > Pro > Plus > Max",
        "output": "Inherits features, not credits"
      },
      {
        "title": "Check your current plan",
        "caption": "Check live plan and credit numbers instead of trusting old tables.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu account status",
        "output": "Shows plan and credit balance"
      },
      {
        "title": "Fund a team first",
        "caption": "Creating a team is free, but its pool stays empty until a plan is bought.",
        "kind": "flow",
        "label": "Team",
        "input": "New team, no plan yet",
        "output": "Refused: team_plan_required"
      },
      {
        "title": "Top up when needed",
        "caption": "Buy top-ups in the dashboard; plan credits are always used first.",
        "kind": "settings",
        "label": "Dashboard",
        "input": "Buy PAYG credits",
        "output": "Covers costs past plan credits"
      }
    ]
  },
  {
    "slug": "19-credits-and-limits",
    "title": "Credits and limits",
    "group": "Plans and billing",
    "heading": "Know what limits apply to you",
    "summary": "See how plan allowances, pacing windows, and daily caps work.",
    "steps": [
      {
        "title": "Know what a credit is",
        "caption": "Input, output, cache read, and cache write are each priced separately.",
        "kind": "flow",
        "label": "Billing",
        "input": "Four token buckets",
        "output": "Priced per model in credits"
      },
      {
        "title": "Spot the Free cap",
        "caption": "Paid plans have no daily turn cap; their real bound is credits.",
        "kind": "flow",
        "label": "Plans",
        "input": "Free plan",
        "output": "50 turns per UTC day"
      },
      {
        "title": "Understand pacing",
        "caption": "Pacing caps never reduce your allowance; they spread spending over time.",
        "kind": "flow",
        "label": "Plans",
        "input": "Weekly and 5-hour windows",
        "output": "Delays spending, not allowance"
      },
      {
        "title": "Check your limits",
        "caption": "Numbers can change; check live values in /usage or account status.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu usage",
        "output": "Shows credits and pacing"
      }
    ]
  },
  {
    "slug": "20-how-token-credit-charge",
    "title": "How tokens are charged",
    "group": "Plans and billing",
    "heading": "See exactly how credits are charged",
    "summary": "Learn the per-token formula behind every hosted request charge.",
    "steps": [
      {
        "title": "Read the formula",
        "caption": "Input, output, cache read, and cache write each use their own per-1M rate.",
        "kind": "flow",
        "label": "Billing",
        "input": "Buckets times model rates",
        "output": "Total divided by one million"
      },
      {
        "title": "Save with cache reads",
        "caption": "Cache reads are heavily discounted, keeping long agent sessions affordable.",
        "kind": "flow",
        "label": "Billing",
        "input": "Cache-hit prompt tokens",
        "output": "Billed near a tenth of input"
      },
      {
        "title": "Expect exact precision",
        "caption": "Sub-credit precision means tiny requests are charged their true tiny amount.",
        "kind": "flow",
        "label": "Billing",
        "input": "28-token hi on Flash",
        "output": "About 0.0092 credits"
      },
      {
        "title": "Pay only for usage",
        "caption": "Charges follow actual provider usage, so a request that fails costs 0.",
        "kind": "flow",
        "label": "Billing",
        "input": "Failed request",
        "output": "Costs zero credits"
      }
    ]
  },
  {
    "slug": "21-policies",
    "title": "Policies",
    "group": "Plans and billing",
    "heading": "Know the rules before you pay",
    "summary": "Understand local payment, manual renewal, refunds, and receipts.",
    "steps": [
      {
        "title": "Pay and get activated",
        "caption": "A subscription activates only after RayuCode verifies the payment.",
        "kind": "flow",
        "label": "Checkout",
        "input": "Local payment like KHQR",
        "output": "Active once verified"
      },
      {
        "title": "Remember manual renewal",
        "caption": "Local-payment subscriptions never auto-renew; cancelling means not renewing.",
        "kind": "flow",
        "label": "Subscription",
        "input": "Paid period ends",
        "output": "Manual renewal required"
      },
      {
        "title": "Use codes during checkout",
        "caption": "Codes must be valid at checkout and may not apply to future renewals.",
        "kind": "settings",
        "label": "Checkout",
        "input": "Apply promo code",
        "output": "Discount follows promo terms"
      },
      {
        "title": "Keep receipts for support",
        "caption": "Refunds are reviewed case by case; keep your receipt number and reference.",
        "kind": "flow",
        "label": "Support",
        "input": "Payment issue with receipt",
        "output": "Support checks reference"
      }
    ]
  },
  {
    "slug": "06-cli-reference",
    "title": "CLI reference",
    "group": "Reference",
    "heading": "Your map of the rayu command",
    "summary": "Find the right command for sessions, auth, daemons, and updates.",
    "steps": [
      {
        "title": "Open the TUI",
        "caption": "Running rayu with no subcommand opens the TUI in this directory.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu",
        "output": "Opens the interactive TUI"
      },
      {
        "title": "Read the built-in help",
        "caption": "Check exact flags for your build before relying on a shorthand.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu --help",
        "output": "Lists flags and commands"
      },
      {
        "title": "Pass global flags",
        "caption": "Global flags such as -m, -C, and --tool-profile apply to that launch.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu -m deepseek-v4.1-flash-cloud",
        "output": "Starts with that model"
      },
      {
        "title": "Reload the daemon safely",
        "caption": "Reload after an update without dropping live sessions or swarm workers.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu server reload",
        "output": "Hands sessions to new binary"
      }
    ]
  },
  {
    "slug": "07-slash-commands",
    "title": "Slash commands",
    "group": "Reference",
    "heading": "Every workflow starts with a slash",
    "summary": "Open the command palette to control models, sessions, git, and more.",
    "steps": [
      {
        "title": "Open the command menu",
        "caption": "Type slash at an empty prompt to search commands, skills, and prompts.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/",
        "output": "Opens the command menu"
      },
      {
        "title": "Browse available commands",
        "caption": "Use it to browse built-in commands whenever you forget a name.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/help",
        "output": "Lists slash command help"
      },
      {
        "title": "Inspect the context",
        "caption": "See exactly what the model sees, without running any inference.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/context",
        "output": "Shows prompt, tools, and usage"
      },
      {
        "title": "Review file changes",
        "caption": "Review, keep, or revert tracked file edits before committing.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/changes",
        "output": "Opens changes review overlay"
      }
    ]
  },
  {
    "slug": "05-configuration",
    "title": "Configuration",
    "group": "Reference",
    "heading": "Shape Rayu to match your workflow",
    "summary": "Tune behavior with readable TOML in global or project config.",
    "steps": [
      {
        "title": "Find your config file",
        "caption": "Edit ~/.rayu/config.toml globally, or .rayu/config.toml per project.",
        "kind": "settings",
        "label": "config.toml",
        "input": "tools.profile = \"coding\"",
        "output": "Limits exposed tool set"
      },
      {
        "title": "Edit settings in the TUI",
        "caption": "Inspect and edit common settings without leaving the terminal.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/config",
        "output": "Opens settings in the TUI"
      },
      {
        "title": "Tune a config section",
        "caption": "Sections cover tools, hooks, agents, sessions, display, and ambient runs.",
        "kind": "settings",
        "label": "config.toml",
        "input": "mode = \"semantic\"",
        "output": "Compacts at topic shifts"
      },
      {
        "title": "Override for one run",
        "caption": "CLI flags override TOML settings for one invocation only.",
        "kind": "flow",
        "label": "RayuCode",
        "input": "Flag and config.toml disagree",
        "output": "The CLI flag wins for that run"
      }
    ]
  },
  {
    "slug": "09-telemetry-and-privacy",
    "title": "Telemetry & privacy",
    "group": "Reference",
    "heading": "What usage telemetry collects",
    "summary": "See what telemetry collects, and opt out with one setting or variable.",
    "steps": [
      {
        "title": "Know what is never sent",
        "caption": "Usage metrics cover health and latency; content is excluded by default.",
        "kind": "flow",
        "label": "Privacy",
        "input": "Code, prompts, files",
        "output": "Excluded from usage metrics"
      },
      {
        "title": "Check telemetry status",
        "caption": "Check settings without creating an identifier or sending anything.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu telemetry status",
        "output": "Shows current telemetry state"
      },
      {
        "title": "Turn telemetry off",
        "caption": "RAYU_NO_TELEMETRY=1 and DO_NOT_TRACK=1 also opt out immediately.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu telemetry disable",
        "output": "Persists the opt-out cleanly"
      },
      {
        "title": "Manage transcript sharing",
        "caption": "Full transcripts stay off unless you explicitly opt in.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/telemetry",
        "output": "Toggle metrics and sharing"
      }
    ]
  },
  {
    "slug": "10-troubleshooting",
    "title": "Troubleshooting",
    "group": "Reference",
    "heading": "Fix common snags in under a minute",
    "summary": "Diagnose auth, daemon, terminal, and Telegram issues quickly.",
    "steps": [
      {
        "title": "Run auth diagnostics",
        "caption": "Start diagnostics here to verify refresh tokens and gateway access.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu auth doctor --validate",
        "output": "Checks tokens and reachability"
      },
      {
        "title": "Fix stale daemon state",
        "caption": "Reload after an update instead of leaving stale workers behind.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu server reload",
        "output": "Hands sessions to new binary"
      },
      {
        "title": "Fix newline handling",
        "caption": "Run it when Shift+Enter sends early; Alt+Enter adds a newline.",
        "kind": "prompt",
        "label": "Rayu",
        "input": "/terminal-setup",
        "output": "Fixes Shift+Enter newlines"
      },
      {
        "title": "Debug a silent bot",
        "caption": "Linked but not listening means start rayu or rayu server start.",
        "kind": "terminal",
        "label": "Terminal",
        "input": "rayu telegram status",
        "output": "Shows if daemon is offline"
      }
    ]
  }
]

const LESSON_BY_SLUG = new Map(LESSONS.map((lesson) => [lesson.slug, lesson]))

/** The lesson for a doc slug, or undefined when the page has no lesson. */
export function getLesson(slug: string): Lesson | undefined {
  return LESSON_BY_SLUG.get(slug)
}
