import {
  accessStatusByCode,
  filterModelAccessModels,
  isGovernanceLocked,
  isRestrictedAccessStatus,
  modelAccessAction,
  modelAccessActionCopy,
  modelAccessStatusCopy,
  splitEntitlementModels,
  type ModelAccessModel,
  type ModelEntitlementsSnapshot,
} from './modelAccess'

function model(overrides: Partial<ModelAccessModel> = {}): ModelAccessModel {
  return {
    code: 'model-a',
    label: 'Model A',
    description: 'A hosted model',
    creditMultiplier: 1,
    creditPricePer1M: { input: 100, output: 200, cacheRead: 10, cacheWrite: 120 },
    contextWindow: 128_000,
    supportsReasoning: true,
    supportsImage: false,
    supportsTools: true,
    accessStatus: 'allowed',
    ...overrides,
  }
}

describe('splitEntitlementModels', () => {
  it('keeps available allowed models and drops explicitly unavailable ones', () => {
    const ent: ModelEntitlementsSnapshot = {
      allowedModels: [
        model({ code: 'ok' }),
        model({ code: 'off', enabled: false }),
        model({ code: 'maintenance', status: 'maintenance' }),
      ],
    }
    const split = splitEntitlementModels(ent)
    expect(split.allowedModels.map((m) => m.code)).toEqual(['ok'])
    expect(split.restrictedModels).toEqual([])
  })

  it('classifies governance, plan and denied statuses as restricted without duplicating allowed codes', () => {
    const ent: ModelEntitlementsSnapshot = {
      allowedModels: [model({ code: 'active' })],
      hostedModels: [
        model({ code: 'active', accessStatus: 'request_required' }),
        model({ code: 'needs-request', accessStatus: 'request_required' }),
        model({ code: 'pending', accessStatus: 'request_pending' }),
        model({ code: 'needs-policy', accessStatus: 'policy_acceptance_required' }),
        model({ code: 'needs-id', accessStatus: 'identity_verification_required' }),
        model({ code: 'needs-plan', accessStatus: 'plan_required' }),
        model({ code: 'revoked', accessStatus: 'denied' }),
        model({ code: 'unknown-state', accessStatus: 'disabled' }),
        model({ code: 'off', accessStatus: 'request_required', enabled: false }),
      ],
    }
    const split = splitEntitlementModels(ent)
    expect(split.allowedModels.map((m) => m.code)).toEqual(['active'])
    expect(split.restrictedModels.map((m) => m.code)).toEqual([
      'needs-request',
      'pending',
      'needs-policy',
      'needs-id',
      'needs-plan',
      'revoked',
    ])
  })

  it('returns empty lists without an entitlements response', () => {
    expect(splitEntitlementModels(null)).toEqual({ allowedModels: [], restrictedModels: [] })
  })
})

describe('accessStatusByCode', () => {
  it('uses authenticated statuses only and lets allowed win over stale hosted statuses', () => {
    const ent: ModelEntitlementsSnapshot = {
      allowedModels: [model({ code: 'active' })],
      hostedModels: [
        model({ code: 'active', accessStatus: 'request_required' }),
        model({ code: 'needs-request', accessStatus: 'request_required' }),
        model({ code: 'missing-status', accessStatus: undefined, accessMode: 'restricted' }),
        model({ code: 'off', accessStatus: 'request_required', enabled: false }),
      ],
    }
    expect(accessStatusByCode(ent)).toEqual({
      active: 'allowed',
      'needs-request': 'request_required',
    })
  })
})

describe('filterModelAccessModels', () => {
  const models = [
    model({ code: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro', description: 'Flagship reasoning' }),
    model({ code: 'kimi-k2.7', label: 'Kimi K2.7 Code', description: null }),
  ]

  it('matches label, code and description case-insensitively', () => {
    expect(filterModelAccessModels(models, '  DEEPSEEK ').map((m) => m.code)).toEqual([
      'deepseek-v4-pro',
    ])
    expect(filterModelAccessModels(models, 'reasoning').map((m) => m.code)).toEqual([
      'deepseek-v4-pro',
    ])
    expect(filterModelAccessModels(models, 'kimi-k2').map((m) => m.code)).toEqual(['kimi-k2.7'])
  })

  it('returns everything for an empty query', () => {
    expect(filterModelAccessModels(models, '   ')).toHaveLength(2)
  })
})

describe('access actions and copy', () => {
  it('routes policy, identity and request states to the existing request route', () => {
    for (const status of [
      'request_required',
      'request_pending',
      'request_rejected',
      'policy_acceptance_required',
      'identity_verification_required',
      'denied',
      'restricted',
    ] as const) {
      expect(modelAccessAction('a/b', status)).toEqual({
        kind: 'request',
        href: '/dashboard/models/request/a%2Fb',
      })
    }
  })

  it('routes plan-required models to the plan page and gives allowed no action', () => {
    expect(modelAccessAction('glm-5.2', 'plan_required')).toEqual({
      kind: 'plan',
      href: '/dashboard/plan',
    })
    expect(modelAccessAction('active', 'allowed')).toBeNull()
    expect(modelAccessAction('off', 'disabled')).toBeNull()
    expect(modelAccessAction('x', undefined)).toBeNull()
  })

  it('only treats known governance statuses as locked and known restricted statuses as restricted', () => {
    expect(isGovernanceLocked({ accessStatus: 'request_required' })).toBe(true)
    expect(isGovernanceLocked({ accessStatus: 'plan_required' })).toBe(false)
    expect(isRestrictedAccessStatus('plan_required')).toBe(true)
    expect(isRestrictedAccessStatus('allowed')).toBe(false)
    expect(isRestrictedAccessStatus(undefined)).toBe(false)
  })

  it('has English and Khmer labels for every status', () => {
    const labels = [modelAccessStatusCopy('allowed'), modelAccessActionCopy('request_required')]
    expect(labels[0]).toEqual({ en: 'Active', km: 'សកម្ម' })
    expect(labels[1].en).toBe('Request access')
    expect(labels[1].km.length).toBeGreaterThan(0)
  })
})
