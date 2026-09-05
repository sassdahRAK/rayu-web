import { backend } from './backendClient';
import { getStudioUser } from './session';
import { BACKEND } from './endpoints';

/**
 * The signed-in user's plan and hosted-model catalog, from rayu-backend.
 *
 * WHY THIS IS NOT THE GATEWAY'S ENTITLEMENTS
 *
 * `GATEWAY.entitlements` reports only `allowedModels` — the models this plan may
 * actually call — because that is the only question its request path asks. The
 * backend reports `hostedModels` as well: the full enabled catalog, returned to
 * every signed-in user on purpose.
 *
 * That second list is what makes an upgrade discoverable. With only the allowed
 * set, a Free user's model picker simply lacks the better models and there is
 * nothing to click; with both, the picker can show them locked. A model is usable
 * if and only if its code appears in `allowedModels`.
 */

/** A hosted model as the backend describes it. */
export interface RayuHostedModel {
  code: string;
  label: string;
  /** Upstream provider NAME only — never its routing config. */
  provider: string;
  /** Credits per 1M input tokens. */
  creditMultiplier: number;
  outputCreditMultiplier: number;
  cacheReadCreditMultiplier: number;
  cacheWriteCreditMultiplier: number;
  /** Unit of `cacheReadCreditMultiplier`; without it the number is uninterpretable. */
  cacheReadMode: 'absolute' | 'ratio' | string;
  supportsReasoning: boolean;
  supportsImage: boolean;
  supportsTools: boolean;
  /** Admin-set context window in tokens; null means "use the client default". */
  contextWindow: number | null;
}

export interface RayuPlan {
  code: string;
  name: string;
  priceCents: number;
  availability: string;
  /** ISO date, or null on a plan with no billing period. */
  currentPeriodEnd: string | null;
}

export interface RayuEntitlements {
  plan: RayuPlan;
  maxDailyTurns: number | null;
  features: Record<string, unknown>;
  creditAllowance: {
    creditsPerPeriod: number | null;
    topUpEnabled: boolean;
  };
  creditConfig: {
    baselineCreditsPer1M: number;
    tokensPerCredit: number;
  };
  topupBalance: number;
  /** The subset the plan may USE. */
  allowedModels: RayuHostedModel[];
  /** The full enabled catalog, including models this plan may not use yet. */
  hostedModels: RayuHostedModel[];
}

export function fetchRayuEntitlements(signal?: AbortSignal): Promise<RayuEntitlements> {
  return backend.get<RayuEntitlements>(BACKEND.meEntitlements, undefined, signal);
}

/**
 * Last successful read, for synchronous consumers.
 *
 * The model picker renders on every keystroke and cannot await a network call to
 * decide whether to draw a padlock. Entitlements change rarely (a plan upgrade, an
 * admin enabling a model), so a cached copy refreshed alongside the model list is
 * accurate in practice and never blocks a render.
 *
 * STAMPED WITH THE USER IT BELONGS TO
 *
 * A plan and a model catalog are per-user, so a cache that outlived its session would
 * be a cross-account disclosure. Rather than depend on a sign-out handler firing —
 * which is easy to forget and silent when missed — the entry carries the user id it
 * was fetched for and is discarded on read if the current session is anyone else (or
 * nobody). Wrong data becomes unrepresentable instead of merely unlikely.
 */
let cached: { userId: number | null; value: RayuEntitlements } | null = null;

function currentUserId(): number | null {
  return getStudioUser()?.id ?? null;
}

export function getCachedRayuEntitlements(): RayuEntitlements | null {
  if (!cached) {
    return null;
  }

  if (cached.userId !== currentUserId()) {
    cached = null;
    return null;
  }

  return cached.value;
}

export function setCachedRayuEntitlements(value: RayuEntitlements | null): void {
  cached = value ? { userId: currentUserId(), value } : null;
}

/**
 * Forget the cached plan and model catalog.
 *
 * The user stamp above already prevents a wrong-user read; this is for callers that
 * want the next read to go to the network regardless, such as after a plan change.
 */
export function clearRayuEntitlementsCache(): void {
  cached = null;
}

/** Model codes the plan may call, as a set for O(1) gating. */
export function allowedModelCodes(ent: RayuEntitlements | null): Set<string> {
  return new Set((ent?.allowedModels ?? []).map((m) => m.code));
}

/**
 * Fetch and cache in one step.
 *
 * Resolves to null rather than throwing: entitlement data enriches the UI (plan
 * name, padlocks) and its absence must degrade to "no padlocks" instead of
 * breaking the model picker or the chat.
 */
export async function refreshRayuEntitlements(signal?: AbortSignal): Promise<RayuEntitlements | null> {
  try {
    const ent = await fetchRayuEntitlements(signal);
    setCachedRayuEntitlements(ent);

    return ent;
  } catch {
    // Fall back to the cached copy, which validates the session owner on read.
    return getCachedRayuEntitlements();
  }
}
