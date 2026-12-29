/**
 * Shared, server-safe data helpers for the `/product` family.
 *
 * Everything here reads the existing catalogs (`lib/installProducts.ts`,
 * `lib/cliInstallers.ts`, `lib/desktopInstallers.ts`) and the public model
 * catalog fetch used by the homepage. No product fact is retyped in JSX.
 */
import { PRODUCTS } from '@/lib/installProducts'
import { normalizeDiscountPercent } from '@/lib/modelDiscount'
import { fetchPublicModelCatalogCached } from '@/lib/publicModels'
import type { HomeModel } from '../_home/data'

/** Docs snapshot routes used across the product family (all live under /docs). */
export const DOCS = {
  install: '/docs/01-installation',
  quickstart: '/docs/02-quickstart',
  models: '/docs/04-models',
  cliReference: '/docs/06-cli-reference',
  slashCommands: '/docs/07-slash-commands',
  desktop: '/docs/08-desktop-app',
  troubleshooting: '/docs/10-troubleshooting',
  remoteSsh: '/docs/11-remote-ssh-and-bridges',
  vscode: '/docs/17-vscode-extension',
  permissions: '/docs/23-permissions-and-plan-mode',
  sessions: '/docs/24-sessions-and-checkpoints',
  memory: '/docs/25-memory-and-project-instructions',
  skills: '/docs/26-skills-and-plugins',
  mcp: '/docs/27-mcp',
  orchestrator: '/docs/28-subagents-and-orchestrator',
  hooks: '/docs/29-hooks',
  headless: '/docs/30-headless-and-ci',
  ides: '/docs/31-ide-and-terminals',
} as const

export interface DesktopAvailability {
  /** True while the install catalog carries a complete, concrete Desktop entry. */
  verified: boolean
  /** The catalog version, only while verified. */
  version: string | null
}

/**
 * Desktop availability gate.
 *
 * `/download` and the install catalog currently expose RayuCode Desktop with a
 * concrete version, release URL and per-OS installers. Treat that catalog
 * presence as the local verification source: if any part disappears, the
 * product pages hide the version chip and point visitors to `/download` for
 * current status instead of promising a download.
 */
export function getDesktopAvailability(): DesktopAvailability {
  const desktop = PRODUCTS.desktop
  const version = desktop.version?.trim() ?? ''
  const verified = Boolean(
    version &&
      desktop.releasesUrl &&
      desktop.byOs.macos?.cmd &&
      desktop.byOs.linux?.cmd &&
      desktop.byOs.windows?.cmd,
  )
  return { verified, version: verified ? version : null }
}

/**
 * Neutral role labels for the illustrative Swarm demo when the live catalogue
 * is unavailable. The ids are internal placeholders for `pickAgentRoles` and
 * are never rendered; only the neutral names are shown.
 */
const NEUTRAL_DEMO_MODELS: HomeModel[] = [
  {
    id: '__neutral_planner__',
    name: 'Planner model',
    inp: 0,
    out: 0,
    read: 0,
    ctx: null,
    image: false,
    tools: false,
    reasoning: false,
  },
  {
    id: '__neutral_worker__',
    name: 'Worker model',
    inp: 0,
    out: 0,
    read: 0,
    ctx: null,
    image: false,
    tools: false,
    reasoning: false,
  },
]

/** Load the live model catalogue for the illustrative demo, or neutral labels. */
export async function loadSwarmDemoModels(): Promise<HomeModel[]> {
  try {
    const { models } = await fetchPublicModelCatalogCached()
    const mapped: HomeModel[] = models.map((model) => ({
      id: model.id,
      name: model.name,
      inp: model.creditChargePer1M.input,
      out: model.creditChargePer1M.output,
      read: model.creditChargePer1M.cacheRead,
      discountPercent: normalizeDiscountPercent(model.discountPercent),
      ctx: model.contextWindow,
      image: model.capabilities.image,
      tools: model.capabilities.tools,
      reasoning: model.capabilities.reasoning,
    }))
    return mapped.length >= 2 ? mapped : NEUTRAL_DEMO_MODELS
  } catch {
    return NEUTRAL_DEMO_MODELS
  }
}
