/**
 * Sidebar structure for /docs: which group each page sits in, its icon and its
 * display title. Pages are matched by slug; any doc not listed here still shows,
 * under "More", so a new markdown file never disappears from the sidebar.
 */

export type DocIcon =
  | 'book' | 'download' | 'rocket' | 'plug' | 'cpu' | 'settings' | 'terminal' | 'slash'
  | 'network' | 'workflow' | 'image' | 'code' | 'send' | 'key' | 'credit' | 'gauge'
  | 'calculator' | 'shield' | 'life' | 'binary' | 'server' | 'audio'

interface NavEntry { slug: string; title: string; icon: DocIcon }
export interface NavGroup { label: string; items: NavEntry[] }

const GROUPS: NavGroup[] = [
  {
    label: 'Get started',
    items: [
      { slug: '01-installation', title: 'Installation', icon: 'download' },
      { slug: '02-quickstart', title: 'Quickstart', icon: 'rocket' },
      { slug: '17-vscode-extension', title: 'VS Code extension', icon: 'code' },
      { slug: '16-telegram', title: 'Telegram bot', icon: 'send' },
    ],
  },
  {
    label: 'Guides',
    items: [
      { slug: '22-keyboard-and-input', title: 'Keyboard & input', icon: 'terminal' },
      { slug: '23-permissions-and-plan-mode', title: 'Permissions & safety', icon: 'shield' },
      { slug: '24-sessions-and-checkpoints', title: 'Sessions & checkpoints', icon: 'workflow' },
      { slug: '25-memory-and-project-instructions', title: 'Memory & project instructions', icon: 'book' },
      { slug: '26-skills-and-plugins', title: 'Skills & plugins', icon: 'plug' },
      { slug: '27-mcp', title: 'MCP servers', icon: 'server' },
      { slug: '28-subagents-and-orchestrator', title: 'Subagents & swarm', icon: 'network' },
      { slug: '29-hooks', title: 'Hooks', icon: 'settings' },
      { slug: '30-headless-and-ci', title: 'Headless & CI', icon: 'binary' },
      { slug: '31-ide-and-terminals', title: 'IDEs & terminals', icon: 'code' },
      { slug: '32-media-generation', title: 'Media generation', icon: 'image' },
    ],
  },
  {
    label: 'Models and providers',
    items: [
      { slug: '04-models', title: 'Models', icon: 'cpu' },
      { slug: '03-providers', title: 'Providers', icon: 'plug' },
      { slug: '15-api-keys', title: 'API keys and the Rayu API', icon: 'key' },
      { slug: '33-audio-api', title: 'Audio API (STT, TTS & Live Translation)', icon: 'audio' },
    ],
  },
  {
    label: 'Plans and billing',
    items: [
      { slug: '18-subscription-plans', title: 'Subscription plans', icon: 'credit' },
      { slug: '19-credits-and-limits', title: 'Credits and limits', icon: 'gauge' },
      { slug: '20-how-token-credit-charge', title: 'How tokens are charged', icon: 'calculator' },
      { slug: '21-policies', title: 'Policies', icon: 'shield' },
    ],
  },
  {
    label: 'Reference',
    items: [
      { slug: '06-cli-reference', title: 'CLI reference', icon: 'terminal' },
      { slug: '07-slash-commands', title: 'Slash commands', icon: 'slash' },
      { slug: '05-configuration', title: 'Configuration', icon: 'settings' },
      { slug: '10-troubleshooting', title: 'Troubleshooting', icon: 'life' },
    ],
  },
]

/** Title shown in the sidebar, page header and search for a slug. */
export function docTitle(slug: string, fallback: string): string {
  for (const g of GROUPS) for (const i of g.items) if (i.slug === slug) return i.title
  return fallback
}

/** Position of a slug in sidebar order (unlisted docs sort last). */
export function docRank(slug: string): number {
  const at = GROUPS.flatMap((g) => g.items.map((i) => i.slug)).indexOf(slug)
  return at < 0 ? Number.MAX_SAFE_INTEGER : at
}

/** Sidebar icon name for a slug. */
export function docIconName(slug: string): DocIcon {
  for (const g of GROUPS) for (const i of g.items) if (i.slug === slug) return i.icon
  return 'book'
}

/** Group label used as the small section label above a page title. */
export function docGroup(slug: string): string {
  for (const g of GROUPS) if (g.items.some((i) => i.slug === slug)) return g.label
  return 'More'
}

/** Groups in reading order, limited to docs that exist, plus any unlisted docs. */
export function buildNav(docs: { slug: string; title: string }[]): NavGroup[] {
  const exists = new Set(docs.map((d) => d.slug))
  const listed = new Set(GROUPS.flatMap((g) => g.items.map((i) => i.slug)))
  const groups = GROUPS
    .map((g) => ({ label: g.label, items: g.items.filter((i) => exists.has(i.slug)) }))
    .filter((g) => g.items.length)
  const rest = docs.filter((d) => !listed.has(d.slug))
  if (rest.length) groups.push({ label: 'More', items: rest.map((d) => ({ slug: d.slug, title: d.title, icon: 'book' })) })
  return groups
}

/** Flat reading order for previous/next links. */
export function readingOrder(nav: NavGroup[]): string[] {
  return nav.flatMap((g) => g.items.map((i) => i.slug))
}

export interface SearchEntry {
  slug: string
  title: string
  group: string
  /** Section heading, or null for the page itself. */
  heading: string | null
  id: string | null
  /** A short plain-text snippet under the heading. */
  text: string
}
