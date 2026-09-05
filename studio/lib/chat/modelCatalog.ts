import type { ModelInfo } from '~/lib/modules/llm/types';
import type { IProviderSetting } from '~/types/model';
/*
 * Imported for its side effect order as much as its value: manager.ts must be the
 * first module of the LLM subgraph to evaluate, or the pre-existing
 * base-provider <-> manager <-> registry cycle leaves BaseProvider undefined when the
 * provider classes extend it. Importing the manager (not a provider) keeps that safe.
 */
import { LLMManager } from '~/lib/modules/llm/manager';
import { fetchGatewayModels, type GatewayModel } from '~/lib/rayu/gatewayClient';
import { allowedModelCodes, refreshRayuEntitlements, type RayuPlan } from '~/lib/rayu/entitlements';

/**
 * Adapts rayu-gateway's model catalog to the `ModelInfo` shape bolt.diy's UI uses.
 *
 * The two differ in more than field names, and the mismatch is silent: the gateway
 * returns an OpenAI-style `{ data: [{ id, label, contextWindow, ... }] }` while
 * bolt's model picker reads `{ modelList: [{ name, label, provider,
 * maxTokenAllowed }] }`. Handing the raw response to the picker leaves it empty
 * with no error.
 *
 * WHAT "PROVIDER" MEANS NOW
 *
 * In bolt the user picked a provider and then a model from it. The gateway
 * resolves the upstream provider itself from the model code — that is the point of
 * its single-format design — so every hosted model is reported under one synthetic
 * provider. Which upstream actually serves a request is an operational detail the
 * user no longer has to know or choose.
 */

/**
 * Provider label shown for gateway-hosted (credit-billed) models.
 *
 * Re-exported from `provider-names.ts` for the call sites that already imported it
 * from this module. It lives there, and not in the provider class, so that reading a
 * provider's name never loads the provider registry — see that file for why.
 */
export { RAYU_HOSTED_PROVIDER } from '~/lib/modules/llm/provider-names';
import { RAYU_HOSTED_PROVIDER } from '~/lib/modules/llm/provider-names';

/** Conservative context window when the admin has not set one on the model. */
const DEFAULT_CONTEXT_WINDOW = 128_000;

export function toModelInfo(model: GatewayModel): ModelInfo {
  return {
    name: model.id,
    label: model.label || model.id,
    provider: RAYU_HOSTED_PROVIDER,
    // Admin-set on the HostedModel row; the picker uses it to budget context.
    maxTokenAllowed: model.contextWindow ?? DEFAULT_CONTEXT_WINDOW,
  };
}

/** Capabilities the chat UI needs in order to disable unusable choices. */
export interface StudioModelCapabilities {
  supportsImage: boolean;
  supportsTools: boolean;
  supportsReasoning: boolean;
  contextWindow: number | null;
}

/**
 * Models for a provider that serves its OWN catalog, i.e. anything except 'Rayu'.
 *
 * THE BUG THIS EXISTS TO FIX
 *
 * `fetchStudioModelCatalog()` tags every model it returns with provider 'Rayu',
 * because the gateway resolves the upstream itself. BaseChat used it as the sole
 * source for `modelList`, and the picker filters by `model.provider === provider.name`
 * — so selecting ANY other provider produced an empty dropdown with no error, and
 * 'Rayu API Key' was unusable despite being fully implemented. Nothing else called
 * `getDynamicModels()`: `LLMManager.updateModelList()` and
 * `getModelListFromProvider()` had no call sites anywhere in the app.
 *
 * Resolves to [] rather than throwing. A provider with no key configured is the
 * normal state, and the picker showing "No models available" is the correct answer to
 * it — not an error toast the user did not ask for.
 */
export async function fetchProviderModels(
  providerName: string,
  apiKeys?: Record<string, string>,
  providerSettings?: Record<string, IProviderSetting>,
): Promise<ModelInfo[]> {
  if (providerName === RAYU_HOSTED_PROVIDER) {
    // Hosted models come from the gateway + entitlements, not from a provider class.
    return [];
  }

  const provider = LLMManager.getInstance().getProvider(providerName);

  if (!provider) {
    return [];
  }

  try {
    return await LLMManager.getInstance().getModelListFromProvider(provider, {
      apiKeys,
      providerSettings,
      serverEnv: {},
    });
  } catch {
    return [];
  }
}

export interface StudioModelCatalog {
  modelList: ModelInfo[];
  /** Keyed by model id. */
  capabilities: Record<string, StudioModelCapabilities>;
  /**
   * Hosted models the user's plan does NOT allow yet.
   *
   * Present so the picker can render them locked instead of omitting them. Empty
   * when the entitlements read failed — the padlock is advisory and its absence
   * must not imply "everything is allowed" anywhere that matters; the gateway
   * still refuses an unentitled model with a 403.
   */
  lockedModels: Set<string>;
  /** The user's plan, for UI that names it. Null when unavailable. */
  plan: RayuPlan | null;
}

/**
 * The hosted catalog for this user: everything that exists, marked with what they
 * may actually call.
 *
 * TWO SOURCES, ON PURPOSE
 *
 * The gateway's `/v1/models` returns only plan-allowed models, with the capability
 * flags the chat UI needs. The backend's `/me/entitlements` additionally returns
 * `hostedModels`, the full enabled catalog. Using the gateway alone would make an
 * upgrade invisible — a Free user's picker would simply lack the better models,
 * with nothing to click.
 *
 * The entitlements call is allowed to fail. When it does this degrades exactly to
 * the previous behaviour: allowed models only, no padlocks.
 */
export async function fetchStudioModelCatalog(signal?: AbortSignal): Promise<StudioModelCatalog> {
  const [models, entitlements] = await Promise.all([
    fetchGatewayModels(signal),
    refreshRayuEntitlements(signal),
  ]);

  const capabilities: Record<string, StudioModelCapabilities> = {};

  for (const m of models) {
    capabilities[m.id] = {
      supportsImage: Boolean(m.supportsImage),
      supportsTools: Boolean(m.supportsTools),
      supportsReasoning: Boolean(m.supportsReasoning),
      contextWindow: m.contextWindow ?? null,
    };
  }

  const modelList = models.map(toModelInfo);
  const lockedModels = new Set<string>();

  if (entitlements) {
    const allowed = allowedModelCodes(entitlements);
    const listed = new Set(modelList.map((m) => m.name));

    for (const hosted of entitlements.hostedModels ?? []) {
      /*
       * `listed` is the gateway's answer, and the gateway is what serves the request.
       * If the two sources ever disagree — a stale entitlements cache, an admin
       * mid-change — trust the gateway and leave the model callable. Locking a model
       * the gateway would happily serve is worse than not drawing a padlock.
       */
      if (allowed.has(hosted.code) || listed.has(hosted.code)) {
        continue;
      }

      lockedModels.add(hosted.code);

      /*
       * A locked model is absent from the gateway list by definition, so it has to
       * be added here or there would be nothing to draw a padlock on. Its
       * capabilities come from the backend row — the same admin-set values the
       * gateway would report once the model becomes allowed.
       */
      modelList.push({
        name: hosted.code,
        label: hosted.label || hosted.code,
        provider: RAYU_HOSTED_PROVIDER,
        maxTokenAllowed: hosted.contextWindow ?? DEFAULT_CONTEXT_WINDOW,
      });
      capabilities[hosted.code] = {
        supportsImage: Boolean(hosted.supportsImage),
        supportsTools: Boolean(hosted.supportsTools),
        supportsReasoning: Boolean(hosted.supportsReasoning),
        contextWindow: hosted.contextWindow ?? null,
      };
    }
  }

  return {
    modelList,
    capabilities,
    lockedModels,
    plan: entitlements?.plan ?? null,
  };
}
