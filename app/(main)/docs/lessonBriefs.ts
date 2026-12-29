/**
 * Lesson briefs for the article reader: one tailored Relay visual, one task
 * and one check per docs topic, transcribed from the page-by-page guide (§3).
 * Inline code is marked with backticks in the strings.
 */

export interface LessonBrief {
  visual: string
  task: string
  check: string
  /** Next docs slug in reading order, or null when the journey ends at /docs. */
  nextSlug: string | null
}

export const LESSON_BRIEFS: Record<string, LessonBrief> = {
  "01-installation": {
    "visual": "Three surfaces, one checksum; `rayu version` stamps the trace.",
    "task": "Install",
    "check": "version prints",
    "nextSlug": "02-quickstart"
  },
  "02-quickstart": {
    "visual": "Four beats: `rayu`, sign in, ask, `@file` focus.",
    "task": "Ask a repo question",
    "check": "answer streams",
    "nextSlug": "08-desktop-app"
  },
  "08-desktop-app": {
    "visual": "Desktop window wired to the shared daemon hub.",
    "task": "Sign in",
    "check": "session shared",
    "nextSlug": "17-vscode-extension"
  },
  "17-vscode-extension": {
    "visual": "Editor split: chat, Swarm view, Source Control diff.",
    "task": "Install `RayuCode.rayucode`",
    "check": "session syncs",
    "nextSlug": "16-telegram"
  },
  "16-telegram": {
    "visual": "Phone chat meets the desk daemon; approval card at the gate.",
    "task": "Pair chat",
    "check": "prompt streams, approval appears",
    "nextSlug": "22-keyboard-and-input"
  },
  "22-keyboard-and-input": {
    "visual": "Keycap tray: send, queue, rewind; `/keys` flags conflicts.",
    "task": "Run `/keys`",
    "check": "conflicts listed",
    "nextSlug": "23-permissions-and-plan-mode"
  },
  "23-permissions-and-plan-mode": {
    "visual": "Five-mode dial; destructive-command gate locks.",
    "task": "Shift+Tab",
    "check": "mode chip changes",
    "nextSlug": "24-sessions-and-checkpoints"
  },
  "24-sessions-and-checkpoints": {
    "visual": "Session rail with rewind and fork nodes.",
    "task": "Resume a session",
    "check": "checkpoint restores",
    "nextSlug": "25-memory-and-project-instructions"
  },
  "25-memory-and-project-instructions": {
    "visual": "Instruction sheets slide in before the first prompt.",
    "task": "Add a rule",
    "check": "next session reads it",
    "nextSlug": "26-skills-and-plugins"
  },
  "26-skills-and-plugins": {
    "visual": "`SKILL.md` folders drop into the `/` palette.",
    "task": "Create a skill",
    "check": "`/skill-name` appears",
    "nextSlug": "27-mcp"
  },
  "27-mcp": {
    "visual": "JSON server definitions join tool lists; no `rayu mcp add` in v3.",
    "task": "Declare a server",
    "check": "CLI tests it",
    "nextSlug": "28-subagents-and-orchestrator"
  },
  "28-subagents-and-orchestrator": {
    "visual": "Relay fan-out, illustrative: one plan, parallel workers, review.",
    "task": "Shift+Tab to Orchestrator",
    "check": "workers report",
    "nextSlug": "29-hooks"
  },
  "29-hooks": {
    "visual": "Pre-tool gate splits on exit code: 0 allow, 2 block, others fail open.",
    "task": "Add a `[hooks]` entry",
    "check": "exit code decides",
    "nextSlug": "30-headless-and-ci"
  },
  "30-headless-and-ci": {
    "visual": "`rayu run` exits with text or JSON/NDJSON.",
    "task": "Run a prompt",
    "check": "answer prints, exits",
    "nextSlug": "31-ide-and-terminals"
  },
  "31-ide-and-terminals": {
    "visual": "Terminal, Desktop, VS Code panes share one daemon.",
    "task": "Pick a surface",
    "check": "session appears",
    "nextSlug": "11-remote-ssh-and-bridges"
  },
  "11-remote-ssh-and-bridges": {
    "visual": "Local TUI, remote daemon; bridge sockets fan out.",
    "task": "Run `rayu --ssh`",
    "check": "remote session opens",
    "nextSlug": "32-media-generation"
  },
  "32-media-generation": {
    "visual": "Gateway API pipeline; v3 CLI has no media tool.",
    "task": "Call an endpoint with a Rayu key",
    "check": "asset URL returns",
    "nextSlug": "04-models"
  },
  "04-models": {
    "visual": "Live catalog; `/model` picker and effort dial.",
    "task": "Run `/model <id>`",
    "check": "selection sticks",
    "nextSlug": "03-providers"
  },
  "03-providers": {
    "visual": "Gateway hub with OAuth and API-key spokes.",
    "task": "`/login` or `RAYU_API_KEY`",
    "check": "`rayu auth status` passes",
    "nextSlug": "15-api-keys"
  },
  "15-api-keys": {
    "visual": "Dashboard key → gateway request → streamed response.",
    "task": "Create a key",
    "check": "first request succeeds",
    "nextSlug": "33-audio-api"
  },
  "33-audio-api": {
    "visual": "Operation rack: batch STT/TTS, realtime, live translation.",
    "task": "Choose an operation",
    "check": "audio returns",
    "nextSlug": "18-subscription-plans"
  },
  "18-subscription-plans": {
    "visual": "Tier ladder with inheritance; live figures beat defaults.",
    "task": "Compare the ladder",
    "check": "check `/plans`",
    "nextSlug": "19-credits-and-limits"
  },
  "19-credits-and-limits": {
    "visual": "Hosted-traffic meter with pacing ceiling.",
    "task": "Inspect `/credits`",
    "check": "hosted-only spend shown",
    "nextSlug": "20-how-token-credit-charge"
  },
  "20-how-token-credit-charge": {
    "visual": "Four token buckets, per-1M rates, cache-read shade.",
    "task": "Walk a worked turn",
    "check": "usage matches",
    "nextSlug": "21-policies"
  },
  "21-policies": {
    "visual": "Payment, activation, refund review; `/terms` is binding.",
    "task": "Read summary",
    "check": "`/terms` wins on conflict",
    "nextSlug": "06-cli-reference"
  },
  "06-cli-reference": {
    "visual": "Command tree `rayu [OPTIONS] [COMMAND]`.",
    "task": "Run `rayu --help`",
    "check": "subcommands list",
    "nextSlug": "07-slash-commands"
  },
  "07-slash-commands": {
    "visual": "`/` palette merges built-ins, skills, MCP prompts.",
    "task": "Type `/`",
    "check": "palette filters",
    "nextSlug": "05-configuration"
  },
  "05-configuration": {
    "visual": "Layer stack: global, project, `/config`, CLI flag.",
    "task": "Edit `config.toml`",
    "check": "`/config` shows it",
    "nextSlug": "09-telemetry-and-privacy"
  },
  "09-telemetry-and-privacy": {
    "visual": "Data table: never-collected column and toggle.",
    "task": "Check telemetry status",
    "check": "state clear",
    "nextSlug": "10-troubleshooting"
  },
  "10-troubleshooting": {
    "visual": "Triage fork from `rayu version` and `auth doctor`.",
    "task": "Run four diagnostics",
    "check": "failing surface isolated",
    "nextSlug": null
  }
}

export function getLessonBrief(slug: string): LessonBrief | undefined {
  return LESSON_BRIEFS[slug]
}
