// One rule for "is this model listed on the site?".
//
// The backend is the source of truth for whether a model is usable: an admin can
// disable a model, or all of its routes can stop working while the row stays in
// the catalog. Three surfaces show models — the public /models catalog, the
// signed-in /dashboard/models list, and the "Hosted models" row on /plans — and
// they read three different endpoints, so the rule lives here rather than being
// re-spelled three times (and drifting).
//
// The flag is OPTIONAL on purpose. Older payloads carry no availability field at
// all, which must keep meaning "show it": defaulting to hidden would empty the
// public catalog the moment one endpoint lagged behind. Only an explicit
// "not available" hides a model.

/** The availability fields any of the model endpoints may carry. */
export interface ModelAvailabilityFields {
  /** `false` (or `0`) = the admin disabled the model. */
  enabled?: boolean | number | null
  /** `false` (or `0`) = the backend reports the model as not servable. */
  available?: boolean | number | null
  /** Free-form status; only a known-unavailable value hides the model. */
  status?: string | null
}

/**
 * Status values that mean "do not list this". Deliberately a deny-list: an
 * unfamiliar status is treated as available, because guessing the wrong way
 * here removes a working model from a public page.
 */
const UNAVAILABLE_STATUSES = new Set([
  'disabled',
  'unavailable',
  'offline',
  'inactive',
  'deprecated',
  'coming_soon',
  'maintenance',
  'suspended',
  'archived',
])

/** Explicit "off": `false`, `0`, or a status that names a dead state. */
function isOff(value: boolean | number | null | undefined): boolean {
  return value === false || value === 0
}

/**
 * True when a model should be listed. Missing fields are treated as available —
 * see the file header for why that direction is the safe default.
 */
export function isModelAvailable(model: ModelAvailabilityFields): boolean {
  if (isOff(model.enabled) || isOff(model.available)) return false
  if (typeof model.status === 'string') {
    const status = model.status.trim().toLowerCase()
    if (UNAVAILABLE_STATUSES.has(status)) return false
  }
  return true
}
