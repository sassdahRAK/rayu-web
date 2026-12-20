import type { PlanKind } from '@/lib/plans'

export interface OverridePlanOption {
  code: string
  name: string
  visibility: 'public' | 'private'
  availability: string
  planKind?: PlanKind
  isTeamPlan?: boolean
  stackGroup?: string | null
}

export type PlanOverridePickerMode = 'personal-base' | 'team' | 'addon'

export interface FilteredPickerGroups {
  publicPlans: OverridePlanOption[]
  privatePlans: OverridePlanOption[]
  allLivePlans: OverridePlanOption[]
}

/**
 * Mirrors backend `organizations/dto.ts` `SLUG_RE`: 3–64 lowercase letters,
 * digits, or dashes, never starting or ending with a dash.
 */
export const TEAM_SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])$/

/**
 * Pure filter/group helper shared between `PlanOverridePicker` and unit tests.
 * Keeps Personal Base, Team, and Stackable Add-on plans strictly isolated so
 * each admin assignment button only offers plans valid for its slot/table.
 */
export function filterPlansForPickerMode(
  plans: OverridePlanOption[],
  mode: PlanOverridePickerMode,
): FilteredPickerGroups {
  const livePlans = plans.filter((p) => {
    if (p.availability === 'retired') return false
    if (mode === 'team') return Boolean(p.isTeamPlan)
    if (mode === 'addon') return !p.isTeamPlan && p.planKind === 'addon'
    return !p.isTeamPlan && p.planKind !== 'addon'
  })

  return {
    publicPlans: livePlans.filter((p) => p.visibility !== 'private'),
    privatePlans: livePlans.filter((p) => p.visibility === 'private'),
    allLivePlans: livePlans,
  }
}

/** Pre-fills a sensible team name and valid URL slug for a user with no team yet. */
export function suggestTeamDefaults(user: {
  id: number
  displayName: string | null
  email: string | null
}): { name: string; slug: string } {
  const rawLabel =
    user.displayName?.trim() ||
    user.email?.split('@')[0]?.trim() ||
    `User ${user.id}`
  const name = rawLabel.toLowerCase().includes('team')
    ? rawLabel.slice(0, 191)
    : `${rawLabel}'s Team`.slice(0, 191)
  const baseSlug = rawLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
  const candidate = baseSlug.length >= 2 ? `${baseSlug}-team` : `team-${user.id}`
  const slug = TEAM_SLUG_RE.test(candidate) ? candidate : `team-${user.id}`
  return { name, slug }
}
