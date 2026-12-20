import {
  TEAM_SLUG_RE,
  filterPlansForPickerMode,
  suggestTeamDefaults,
  type OverridePlanOption,
} from './planOverride'

const SAMPLE_PLANS: OverridePlanOption[] = [
  { code: 'free', name: 'Free', visibility: 'public', availability: 'active', planKind: 'base', isTeamPlan: false },
  { code: 'pro', name: 'Pro', visibility: 'public', availability: 'active', planKind: 'base', isTeamPlan: false },
  { code: 'vip_base', name: 'VIP Base', visibility: 'private', availability: 'active', planKind: 'base', isTeamPlan: false },
  { code: 'retired_base', name: 'Legacy Base', visibility: 'public', availability: 'retired', planKind: 'base', isTeamPlan: false },
  { code: 'uncensored_pack', name: 'Uncensored Pack', visibility: 'public', availability: 'active', planKind: 'addon', isTeamPlan: false, stackGroup: 'uncensored' },
  { code: 'private_addon', name: 'Private Addon', visibility: 'private', availability: 'active', planKind: 'addon', isTeamPlan: false, stackGroup: 'private_pack' },
  { code: 'retired_addon', name: 'Old Addon', visibility: 'public', availability: 'retired', planKind: 'addon', isTeamPlan: false },
  { code: 'team', name: 'Team', visibility: 'public', availability: 'active', planKind: 'base', isTeamPlan: true },
  { code: 'team_max', name: 'Team Max', visibility: 'public', availability: 'active', planKind: 'base', isTeamPlan: true },
  { code: 'team_vip', name: 'Team VIP', visibility: 'private', availability: 'active', planKind: 'base', isTeamPlan: true },
  { code: 'team_retired', name: 'Team Legacy', visibility: 'public', availability: 'retired', planKind: 'base', isTeamPlan: true },
]

describe('filterPlansForPickerMode', () => {
  it('personal-base mode includes only active non-team base plans grouped by visibility', () => {
    const res = filterPlansForPickerMode(SAMPLE_PLANS, 'personal-base')
    expect(res.publicPlans.map((p) => p.code)).toEqual(['free', 'pro'])
    expect(res.privatePlans.map((p) => p.code)).toEqual(['vip_base'])
    expect(res.allLivePlans.map((p) => p.code)).toEqual(['free', 'pro', 'vip_base'])
  })

  it('team mode includes only active team plans (public + private) and excludes base/addons/retired', () => {
    const res = filterPlansForPickerMode(SAMPLE_PLANS, 'team')
    expect(res.publicPlans.map((p) => p.code)).toEqual(['team', 'team_max'])
    expect(res.privatePlans.map((p) => p.code)).toEqual(['team_vip'])
    expect(res.allLivePlans.map((p) => p.code)).toEqual(['team', 'team_max', 'team_vip'])
  })

  it('addon mode includes only active stackable add-ons and excludes base/team/retired', () => {
    const res = filterPlansForPickerMode(SAMPLE_PLANS, 'addon')
    expect(res.publicPlans.map((p) => p.code)).toEqual(['uncensored_pack'])
    expect(res.privatePlans.map((p) => p.code)).toEqual(['private_addon'])
    expect(res.allLivePlans.map((p) => p.code)).toEqual(['uncensored_pack', 'private_addon'])
  })
})

describe('suggestTeamDefaults', () => {
  it('derives a valid name and slug from displayName', () => {
    const res = suggestTeamDefaults({ id: 7, displayName: 'Alice Chen', email: 'alice@example.com' })
    expect(res.name).toBe("Alice Chen's Team")
    expect(res.slug).toBe('alice-chen-team')
    expect(TEAM_SLUG_RE.test(res.slug)).toBe(true)
  })

  it('falls back cleanly to email local-part or user id when displayName is missing/non-ascii', () => {
    const fromEmail = suggestTeamDefaults({ id: 12, displayName: null, email: 'ops.lead+1@acme.io' })
    expect(fromEmail.slug).toBe('ops-lead-1-team')
    expect(TEAM_SLUG_RE.test(fromEmail.slug)).toBe(true)

    const fromId = suggestTeamDefaults({ id: 42, displayName: '!!!', email: null })
    expect(fromId.slug).toBe('team-42')
    expect(TEAM_SLUG_RE.test(fromId.slug)).toBe(true)
  })
})
