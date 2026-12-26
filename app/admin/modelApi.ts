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
    // Left out of the JSON while it is undefined.
    priceStepTokens: draft.priceStepTokens,
    inputCreditsPer1M: draft.inputCreditsPer1M,
    outputCreditsPer1M: draft.outputCreditsPer1M,
    cacheCreditsPer1M: draft.cacheReadCreditsPer1M,
    cacheReadCreditsPer1M: draft.cacheReadCreditsPer1M,
    discountPercent: draft.discountPercent,
    supportsReasoning: draft.supportsReasoning,
    supportsImage: draft.supportsImage,
    supportsTools: draft.supportsTools,
    ...(typeof draft.providerFusion === 'boolean'
      ? { providerFusion: draft.providerFusion }
      : {}),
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
      providerFusion: Boolean(draft.providerFusion),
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

/** What models.dev says about the first of these names that it lists. */
export function fetchModelFacts(apiFetch: ApiFetch, names: string[]) {
  const query = new URLSearchParams(names.map((name) => ['name', name]))
  return apiFetch(`/admin/models/facts?${query}`)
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

export const MAX_KEY_CONCURRENCY = 2_147_483_647

export const KEY_CONCURRENCY_HELP =
  'Shared across gateways. Full keys are skipped immediately. Counts active requests, not customer sessions.'

export type MaxConcurrencyParseResult =
  | { ok: true; value: number | null }
  | { ok: false; error: string }

/**
 * Parses an upstream provider key `maxConcurrency` form input.
 * Rejects HTML number input `badInput` (e.g. `"1e"`, `"abc"`, `"--"`) instead of
 * treating the browser-sanitized empty string as blank. Blank/whitespace returns
 * `null` (no manual hard limit); otherwise requires a positive whole integer
 * fitting Postgres INT4.
 */
export function parseMaxConcurrencyInput(raw: string, badInput = false): MaxConcurrencyParseResult {
  if (badInput) {
    return {
      ok: false,
      error: 'Enter a positive whole number, or leave blank for no hard limit.',
    }
  }
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: true, value: null }
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: 'Enter a positive whole number, or leave blank for no hard limit.',
    }
  }
  const n = Number(trimmed)
  if (!Number.isSafeInteger(n) || n < 1 || n > MAX_KEY_CONCURRENCY) {
    return {
      ok: false,
      error: `Enter a whole number between 1 and ${MAX_KEY_CONCURRENCY.toLocaleString()}, or leave blank.`,
    }
  }
  return { ok: true, value: n }
}

/** Builds POST /admin/providers/:name/keys payload with explicit maxConcurrency (number | null). */
export function buildAddProviderKeyPayload(input: {
  key: string
  label?: string
  maxConcurrency: number | null
}) {
  return {
    key: input.key,
    label: input.label?.trim() || undefined,
    maxConcurrency: input.maxConcurrency,
  }
}

/** Builds PATCH /admin/providers/:name/keys/:id metadata payload. Omitted fields are retained; null clears maxConcurrency. */
export function buildUpdateProviderKeyPayload(patch: {
  label?: string
  enabled?: boolean
  priority?: number
  maxConcurrency?: number | null
}) {
  const out: Record<string, unknown> = {}
  if (patch.label !== undefined) out.label = patch.label
  if (patch.enabled !== undefined) out.enabled = patch.enabled
  if (patch.priority !== undefined) out.priority = patch.priority
  if (patch.maxConcurrency !== undefined) out.maxConcurrency = patch.maxConcurrency
  return out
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
