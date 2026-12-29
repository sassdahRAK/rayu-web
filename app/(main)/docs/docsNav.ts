/**
 * Sidebar structure for /docs: which group each page sits in, its icon and its
 * display title. Pages are matched by slug; any doc not listed here still shows,
 * under "More", so a new markdown file never disappears from the sidebar.
 */

export type DocIcon =
  | 'book' | 'download' | 'rocket' | 'plug' | 'cpu' | 'settings' | 'terminal' | 'slash'
  | 'network' | 'workflow' | 'image' | 'code' | 'send' | 'key' | 'credit' | 'gauge'
  | 'calculator' | 'shield' | 'life' | 'binary' | 'server' | 'audio'
  | 'monitor' | 'globe' | 'lock'

export interface NavEntry { slug: string; title: string; icon: DocIcon }
export interface NavGroup { label: string; items: NavEntry[] }

/**
 * Khmer display copy for the sidebar, page labels, pager and search index.
 * Slugs and group ids stay English so anchors and deep links never move.
 */
export const DOC_TITLES_KM: Record<string, string> = {
  '01-installation': 'ការដំឡើង',
  '02-quickstart': 'ចាប់ផ្តើមរហ័ស',
  '08-desktop-app': 'កម្មវិធី Desktop',
  '17-vscode-extension': 'ផ្នែកបន្ថែម VS Code',
  '16-telegram': 'បុត Telegram',
  '22-keyboard-and-input': 'ក្តារចុច និងការបញ្ចូល',
  '23-permissions-and-plan-mode': 'សិទ្ធិ និងសុវត្ថិភាព',
  '24-sessions-and-checkpoints': 'វគ្គ និងចំណុចត្រួតពិនិត្យ',
  '25-memory-and-project-instructions': 'អង្គចងចាំ និងការណែនាំគម្រោង',
  '26-skills-and-plugins': 'ជំនាញ និងកម្មវិធីបន្ថែម',
  '27-mcp': 'ម៉ាស៊ីនមេ MCP',
  '28-subagents-and-orchestrator': 'ភ្នាក់ងាររង និងអ្នកសម្របសម្រួល',
  '29-hooks': 'ហ៊ុក',
  '30-headless-and-ci': 'ការរត់គ្មានចំណុចប្រទាក់ និង CI',
  '31-ide-and-terminals': 'IDE និង Terminal',
  '11-remote-ssh-and-bridges': 'SSH ពីចម្ងាយ និងស្ពានភ្ជាប់',
  '32-media-generation': 'ការបង្កើតមេឌៀ',
  '04-models': 'ម៉ូដែល',
  '03-providers': 'អ្នកផ្តល់សេវា និងការផ្ទៀងផ្ទាត់អត្តសញ្ញាណ',
  '15-api-keys': 'កូនសោ API និង Rayu API',
  '33-audio-api': 'API សំឡេង (STT, TTS និងការបកប្រែផ្ទាល់)',
  '18-subscription-plans': 'កញ្ចប់ជាវប្រចាំ',
  '19-credits-and-limits': 'ឥណទាន និងដែនកំណត់',
  '20-how-token-credit-charge': 'របៀបគិតថ្លៃតូខិន',
  '21-policies': 'គោលការណ៍',
  '06-cli-reference': 'ឯកសារយោង CLI',
  '07-slash-commands': 'ពាក្យបញ្ជា Slash',
  '05-configuration': 'ការកំណត់រចនាសម្ព័ន្ធ',
  '09-telemetry-and-privacy': 'ទិន្នន័យបច្ចេកទេស និងឯកជនភាព',
  '10-troubleshooting': 'ការដោះស្រាយបញ្ហា',
}

export const GROUP_LABELS_KM: Record<string, string> = {
  'Get started': 'ចាប់ផ្តើម',
  Guides: 'មគ្គុទ្ទេសក៍',
  'Models and providers': 'ម៉ូដែល និងអ្នកផ្តល់សេវា',
  'Plans and billing': 'កញ្ចប់ និងវិក្កយបត្រ',
  Reference: 'ឯកសារយោង',
  More: 'ផ្សេងទៀត',
  'Start here': 'ចាប់ផ្តើមទីនេះ',
  Docs: 'ឯកសារ',
  Documentation: 'ឯកសារ',
}

const VALID_ICONS = new Set<DocIcon>([
  'book', 'download', 'rocket', 'plug', 'cpu', 'settings', 'terminal', 'slash',
  'network', 'workflow', 'image', 'code', 'send', 'key', 'credit', 'gauge',
  'calculator', 'shield', 'life', 'binary', 'server', 'audio',
  'monitor', 'globe', 'lock',
])

export const GROUPS: NavGroup[] = [
  {
    label: 'Get started',
    items: [
      { slug: '01-installation', title: 'Installation', icon: 'download' },
      { slug: '02-quickstart', title: 'Quickstart', icon: 'rocket' },
      { slug: '08-desktop-app', title: 'Desktop app', icon: 'monitor' },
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
      { slug: '28-subagents-and-orchestrator', title: 'Subagents & orchestrator', icon: 'network' },
      { slug: '29-hooks', title: 'Hooks', icon: 'settings' },
      { slug: '30-headless-and-ci', title: 'Headless & CI', icon: 'binary' },
      { slug: '31-ide-and-terminals', title: 'IDEs & terminals', icon: 'code' },
      { slug: '11-remote-ssh-and-bridges', title: 'Remote SSH & bridges', icon: 'globe' },
      { slug: '32-media-generation', title: 'Media generation', icon: 'image' },
    ],
  },
  {
    label: 'Models and providers',
    items: [
      { slug: '04-models', title: 'Models', icon: 'cpu' },
      { slug: '03-providers', title: 'Providers & authentication', icon: 'plug' },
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
      { slug: '09-telemetry-and-privacy', title: 'Telemetry & privacy', icon: 'lock' },
      { slug: '10-troubleshooting', title: 'Troubleshooting', icon: 'life' },
    ],
  },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Parses an optional `public/docs/docs.json` manifest into validated NavGroups.
 * Browser-safe (pure data transform, no fs) so DocsSearch and server modules can
 * share this module cleanly. Falls back per-item to built-in icons if omitted.
 */
export function parseNavManifest(raw: unknown): NavGroup[] | undefined {
  const rawGroups = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.groups)
      ? raw.groups
      : null
  if (!rawGroups) return undefined

  const fallbackIcon = new Map<string, DocIcon>()
  for (const g of GROUPS) for (const i of g.items) fallbackIcon.set(i.slug, i.icon)

  const groups: NavGroup[] = []
  for (const group of rawGroups) {
    if (!isRecord(group) || typeof group.label !== 'string' || !Array.isArray(group.items)) continue
    const label = group.label.trim()
    if (!label) continue
    const items: NavEntry[] = []
    for (const item of group.items) {
      if (!isRecord(item) || typeof item.slug !== 'string' || typeof item.title !== 'string') continue
      const slug = item.slug.trim()
      const title = item.title.trim()
      if (!slug || !title) continue
      const candidateIcon = typeof item.icon === 'string' ? (item.icon.trim() as DocIcon) : undefined
      const icon = candidateIcon && VALID_ICONS.has(candidateIcon)
        ? candidateIcon
        : (fallbackIcon.get(slug) ?? 'book')
      items.push({ slug, title, icon })
    }
    if (items.length) groups.push({ label, items })
  }

  return groups.length ? groups : undefined
}

/** Title shown in the sidebar, page header and search for a slug. */
export function docTitle(slug: string, fallback: string, groups: NavGroup[] = GROUPS): string {
  for (const g of groups) for (const i of g.items) if (i.slug === slug) return i.title
  return fallback
}

/** Khmer title for a slug; unknown slugs keep their English fallback. */
export function docTitleKm(slug: string, fallback: string): string {
  return DOC_TITLES_KM[slug] ?? fallback
}

/** Position of a slug in sidebar order (unlisted docs sort last). */
export function docRank(slug: string, groups: NavGroup[] = GROUPS): number {
  const at = groups.flatMap((g) => g.items.map((i) => i.slug)).indexOf(slug)
  return at < 0 ? Number.MAX_SAFE_INTEGER : at
}

/** Sidebar icon name for a slug. */
export function docIconName(slug: string, groups: NavGroup[] = GROUPS): DocIcon {
  for (const g of groups) for (const i of g.items) if (i.slug === slug) return i.icon
  return 'book'
}

/** Group label used as the small section label above a page title. */
export function docGroup(slug: string, groups: NavGroup[] = GROUPS): string {
  for (const g of groups) if (g.items.some((i) => i.slug === slug)) return g.label
  return 'More'
}

/** Khmer label for a sidebar group or page label. */
export function docGroupKm(label: string): string {
  return GROUP_LABELS_KM[label] ?? label
}

/** Groups in reading order, limited to docs that exist, plus any unlisted docs. */
export function buildNav(docs: { slug: string; title: string }[], baseGroups: NavGroup[] = GROUPS): NavGroup[] {
  const exists = new Set(docs.map((d) => d.slug))
  const listed = new Set(baseGroups.flatMap((g) => g.items.map((i) => i.slug)))
  const groups = baseGroups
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
  icon?: DocIcon
  /** Section heading, or null for the page itself. */
  heading: string | null
  id: string | null
  /** A short plain-text snippet under the heading. */
  text: string
}
