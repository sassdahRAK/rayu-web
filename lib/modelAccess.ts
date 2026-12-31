import { isModelAvailable, type ModelAvailabilityFields } from './modelAvailability'

/**
 * Access classification shared by the integrated /models catalog.
 *
 * Everything here works ONLY on authenticated entitlement responses
 * (`GET /me/entitlements`). Nothing in this module reads the public catalog or
 * guesses access from it; the public model list never carries user eligibility.
 */
export type ModelAccessStatus =
  | 'allowed'
  | 'policy_acceptance_required'
  | 'identity_verification_required'
  | 'request_required'
  | 'request_pending'
  | 'request_rejected'
  | 'plan_required'
  | 'restricted'
  | 'denied'
  | 'disabled'

export interface ModelPricePer1M {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
}

/** The entitlement-backed model shape returned in allowedModels/hostedModels. */
export interface ModelAccessModel extends ModelAvailabilityFields {
  code: string
  label: string
  description: string | null
  creditMultiplier: number
  creditPricePer1M: ModelPricePer1M
  discountPercent?: number
  contextWindow: number | null
  maxInputTokens?: number | null
  maxOutputTokens?: number | null
  supportsReasoning: boolean
  supportsImage: boolean
  supportsTools: boolean
  accessMode?: 'public' | 'restricted'
  accessStatus?: ModelAccessStatus
  requiresPolicy?: boolean
  policyVersion?: number | null
  policyTitle?: string | null
  requestUrl?: string | null
}

/** GET /me/entitlements: only the fields the models views read. */
export interface ModelEntitlementsSnapshot {
  plan?: { code: string; name: string } | null
  creditConfig?: { tokensPerCredit: number } | null
  allowedModels?: ModelAccessModel[] | null
  hostedModels?: ModelAccessModel[] | null
}

export interface ModelAccessSplit {
  allowedModels: ModelAccessModel[]
  restrictedModels: ModelAccessModel[]
}

export interface ModelAccessCopy {
  en: string
  km: string
}

const GOVERNANCE_LOCKED_STATUSES: ReadonlySet<ModelAccessStatus> = new Set([
  'policy_acceptance_required',
  'identity_verification_required',
  'request_required',
  'request_pending',
  'request_rejected',
])

const RESTRICTED_STATUSES: ReadonlySet<ModelAccessStatus> = new Set([
  ...GOVERNANCE_LOCKED_STATUSES,
  'plan_required',
  'restricted',
  'denied',
])

const STATUS_COPY: Record<ModelAccessStatus, ModelAccessCopy> = {
  allowed: { en: 'Active', km: 'សកម្ម' },
  policy_acceptance_required: { en: 'Accept policy', km: 'ទទួលយកគោលការណ៍' },
  identity_verification_required: { en: 'Verify identity', km: 'ផ្ទៀងផ្ទាត់អត្តសញ្ញាណ' },
  request_required: { en: 'Request access', km: 'ស្នើសុំការចូលប្រើ' },
  request_pending: { en: 'Pending review', km: 'កំពុងរង់ចាំពិនិត្យ' },
  request_rejected: { en: 'Declined', km: 'បដិសេធ' },
  plan_required: { en: 'Plan required', km: 'ត្រូវការកញ្ចប់តម្លៃ' },
  restricted: { en: 'Restricted', km: 'មានកំណត់' },
  denied: { en: 'Access denied', km: 'បដិសេធការចូលប្រើ' },
  disabled: { en: 'Unavailable', km: 'មិនអាចប្រើបាន' },
}

export function isGovernanceLocked(model: Pick<ModelAccessModel, 'accessStatus'>): boolean {
  return model.accessStatus != null && GOVERNANCE_LOCKED_STATUSES.has(model.accessStatus)
}

export function isRestrictedAccessStatus(status: ModelAccessStatus | null | undefined): boolean {
  return status != null && RESTRICTED_STATUSES.has(status)
}

/**
 * Split an entitlements response into the models the user can use right now
 * and the restricted models they may be able to request or unlock. A model
 * listed in allowedModels always counts as allowed, even if hostedModels also
 * carries a stale restricted status for the same code.
 */
export function splitEntitlementModels(
  entitlements: ModelEntitlementsSnapshot | null | undefined,
): ModelAccessSplit {
  if (!entitlements) return { allowedModels: [], restrictedModels: [] }
  const allowedModels = (entitlements.allowedModels ?? []).filter((model) => isModelAvailable(model))
  const allowedCodes = new Set(allowedModels.map((model) => model.code))
  const restrictedModels = (entitlements.hostedModels ?? []).filter(
    (model) =>
      isModelAvailable(model) &&
      !allowedCodes.has(model.code) &&
      isRestrictedAccessStatus(model.accessStatus),
  )
  return { allowedModels, restrictedModels }
}

/**
 * Personalized status per model code for the "All models" table. Only codes the
 * authenticated response actually describes get an entry; public-catalog models
 * absent from entitlements stay unlabelled rather than being guessed at.
 */
export function accessStatusByCode(
  entitlements: ModelEntitlementsSnapshot | null | undefined,
): Record<string, ModelAccessStatus> {
  const statuses: Record<string, ModelAccessStatus> = {}
  if (!entitlements) return statuses
  for (const model of entitlements.allowedModels ?? []) {
    if (isModelAvailable(model)) statuses[model.code] = 'allowed'
  }
  for (const model of entitlements.hostedModels ?? []) {
    if (!isModelAvailable(model) || statuses[model.code]) continue
    if (
      model.accessStatus &&
      model.accessStatus !== 'allowed' &&
      model.accessStatus !== 'disabled'
    ) {
      statuses[model.code] = model.accessStatus
    }
  }
  return statuses
}

/** Case-insensitive search across a model's label, code and description. */
export function filterModelAccessModels<
  T extends Pick<ModelAccessModel, 'label' | 'code' | 'description'>,
>(models: T[], query: string): T[] {
  const q = query.trim().toLowerCase()
  if (!q) return models
  return models.filter(
    (model) =>
      model.label.toLowerCase().includes(q) ||
      model.code.toLowerCase().includes(q) ||
      (model.description ?? '').toLowerCase().includes(q),
  )
}

export interface ModelAccessAction {
  kind: 'request' | 'plan'
  href: string
}

/** The existing dashboard destination that resolves a non-allowed status. */
export function modelAccessAction(
  code: string,
  status: ModelAccessStatus | null | undefined,
): ModelAccessAction | null {
  if (!status || status === 'allowed' || status === 'disabled') return null
  if (status === 'plan_required') return { kind: 'plan', href: '/dashboard/plan' }
  if (isRestrictedAccessStatus(status)) {
    return {
      kind: 'request',
      href: `/dashboard/models/request/${encodeURIComponent(code)}`,
    }
  }
  return null
}

export function modelAccessStatusCopy(status: ModelAccessStatus): ModelAccessCopy {
  return STATUS_COPY[status] ?? { en: status, km: status }
}

export function modelAccessActionCopy(status: ModelAccessStatus | null | undefined): ModelAccessCopy {
  switch (status) {
    case 'policy_acceptance_required':
      return { en: 'Review & accept policy', km: 'ពិនិត្យ និងទទួលយកគោលការណ៍' }
    case 'identity_verification_required':
      return { en: 'Verify identity', km: 'ផ្ទៀងផ្ទាត់អត្តសញ្ញាណ' }
    case 'request_pending':
      return { en: 'View status', km: 'មើលស្ថានភាព' }
    case 'request_rejected':
      return { en: 'Re-apply', km: 'ស្នើសុំម្តងទៀត' }
    case 'plan_required':
      return { en: 'View plans', km: 'មើលកញ្ចប់តម្លៃ' }
    case 'denied':
      return { en: 'View access details', km: 'មើលព័ត៌មានលម្អិត' }
    case 'restricted':
    case 'request_required':
    default:
      return { en: 'Request access', km: 'ស្នើសុំការចូលប្រើ' }
  }
}
