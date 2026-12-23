import {
  draftCode,
  fallbacksPayload,
  primaryUpstreamId,
  routesPayload,
  type ModelDraft,
} from './modelRoutes'

/**
 * The model write requests, in one place. The providers page, the models page and
 * the wizard all save models; keeping the bodies here is what stops one of them
 * from silently omitting a field the others send.
 *
 * Bodies are unchanged from the previous implementation. Note what is NOT sent:
 * the legacy `upstreamModelId` / provider-cost fields (the route list is the single
 * source of truth) and `allowedPlanCodes` (no form has ever edited it).
 */

type ApiFetch = (path: string, init?: RequestInit) => Promise<Response>

export interface ModelPayloadInput {
  draft: ModelDraft
  enabled: boolean
  /** Required on create; ignored on edit (the code is the URL key). */
  providerId?: number
}

function body(input: ModelPayloadInput) {
  const { draft, enabled } = input
  const errorMessage = draft.errorMessage.trim()
  return {
    label: draft.label.trim() || primaryUpstreamId(draft.routes).trim(),
    description: draft.description.trim() || null,
    routes: routesPayload(draft.routes),
    fallbacks: fallbacksPayload(draft.fallbacks ?? []),
    errorMessage: errorMessage || null,
    contextWindow: draft.contextWindow,
    maxInputTokens: draft.maxInputTokens,
    maxOutputTokens: draft.maxOutputTokens,
    inputCreditsPer1M: draft.inputCreditsPer1M,
    outputCreditsPer1M: draft.outputCreditsPer1M,
    cacheCreditsPer1M: draft.cacheReadCreditsPer1M,
    cacheReadCreditsPer1M: draft.cacheReadCreditsPer1M,
    discountPercent: draft.discountPercent,
    supportsReasoning: draft.supportsReasoning,
    supportsImage: draft.supportsImage,
    supportsTools: draft.supportsTools,
    modelType: draft.modelType ?? (draft.accessMode === 'restricted' ? 'assignment' : 'general'),
    accessMode: (draft.modelType ?? 'general') === 'assignment' ? 'restricted' : 'public',
    identityVerificationMode:
      (draft.modelType ?? 'general') === 'assignment'
        ? (draft.identityVerificationMode ?? 'none')
        : 'none',
    requestable: (draft.modelType ?? 'general') === 'assignment' && Boolean(draft.requestable),
    policyId: draft.policyId ?? null,
    subagentTiers: draft.subagentTiers.length > 0 ? draft.subagentTiers : null,
    enabled,
  }
}

/** POST /admin/models — always created disabled; the caller enables it after a green test. */
export function createModel(apiFetch: ApiFetch, providerId: number, draft: ModelDraft) {
  return apiFetch('/admin/models', {
    method: 'POST',
    body: JSON.stringify({
      code: draftCode(draft),
      ...body({ draft, enabled: false }),
      // The route list is the single source of truth for upstream id and cost.
      providerId,
    }),
  })
}

/** PATCH /admin/models/:code */
export function patchModel(
  apiFetch: ApiFetch,
  code: string,
  draft: ModelDraft,
  enabled: boolean,
) {
  return apiFetch(`/admin/models/${encodeURIComponent(code)}`, {
    method: 'PATCH',
    body: JSON.stringify(body({ draft, enabled })),
  })
}

/** PATCH /admin/models/:code with a bare field, e.g. enabling after a green test. */
export function patchModelFields(apiFetch: ApiFetch, code: string, fields: Record<string, unknown>) {
  return apiFetch(`/admin/models/${encodeURIComponent(code)}`, {
    method: 'PATCH',
    body: JSON.stringify(fields),
  })
}

export function deleteModel(apiFetch: ApiFetch, code: string) {
  return apiFetch(`/admin/models/${encodeURIComponent(code)}`, { method: 'DELETE' })
}

/** PUT /admin/models/reorder — the CLI picker order. */
export function reorderModels(apiFetch: ApiFetch, codes: string[]) {
  return apiFetch('/admin/models/reorder', {
    method: 'PUT',
    body: JSON.stringify({ codes }),
  })
}

export async function errorText(res: Response): Promise<string> {
  const b = (await res.json().catch(() => ({}))) as { message?: string | string[] }
  const message = Array.isArray(b.message) ? b.message.join(', ') : b.message
  return message || `Request failed (${res.status})`
}
