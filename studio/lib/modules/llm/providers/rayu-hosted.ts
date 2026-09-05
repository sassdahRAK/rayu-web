import { BaseProvider } from '~/lib/modules/llm/base-provider';
import type { ModelInfo } from '~/lib/modules/llm/types';
import type { IProviderSetting } from '~/types/model';
import type { RayuEntitlements, RayuHostedModel } from '~/lib/rayu/entitlements';
import { RAYU_HOSTED_PROVIDER } from '~/lib/modules/llm/provider-names';

export { RAYU_HOSTED_PROVIDER };

/** Conservative context window when the admin has not set one on the model. */
const DEFAULT_CONTEXT_WINDOW = 128_000;

/**
 * Rayu's own hosted models — the credit-billed path, authenticated with the
 * signed-in user's Rayu JWT.
 *
 * NO `getModelInstance()`, AND THAT IS NOT AN OMISSION
 *
 * Every bolt.diy provider returned a Vercel AI SDK model here, because bolt ran
 * `streamText()` in its own server route. Rayu Studio has no server route: the
 * browser streams from rayu-gateway directly (see lib/chat/studioChatFetch.ts), so
 * `ProviderInfo` deliberately drops that member and the eleven `@ai-sdk/*` provider
 * packages it required are not installed. A `getModelInstance()` added here would
 * have no caller.
 *
 * What a provider still is, therefore, is a CATALOG plus the entitlement rules over
 * it. Routing lives in studioChatFetch.ts; this class answers "which models exist,
 * and which of them may this user actually call".
 *
 * THE TOKEN IS NOT A USER-ENTERED KEY
 *
 * `config.apiTokenKey` is `RAYU_AUTH_TOKEN`, but nobody types it into the settings
 * UI: studioChatFetch injects it from `getAccessToken()`, which reads (and refreshes)
 * the same `rayu_session` the rest of rayu-web signed in with. Declaring it keeps the
 * provider honest with `getProviderBaseUrlAndKey()` while the real credential stays a
 * session, not a secret to manage.
 *
 * WHY THE ENTITLEMENTS CLIENT IS IMPORTED LAZILY
 *
 * `registry.ts` is loaded by `utils/constants.ts`, which plain utility modules like
 * `utils/diff.ts` import for `WORK_DIR`. A static import here would drag the auth
 * chain (entitlements -> backendClient -> session -> useRayuToken -> next-auth/react)
 * into every one of those modules, which breaks them outside a browser — the jest
 * run for utils/diff.test.ts fails to even load the file. Deferring the import to
 * the one method that needs the network keeps the registry a pure catalog.
 */
export default class RayuHostedProvider extends BaseProvider {
  name = RAYU_HOSTED_PROVIDER;
  icon = '/rayucode-logo.png';
  getApiKeyLink = 'https://rayucode.com/pricing';
  labelForGetApiKey = 'Manage your Rayucode plan';

  config = {
    apiTokenKey: 'RAYU_AUTH_TOKEN',
  };

  /**
   * Empty on purpose: the catalog is admin-managed in rayu-backend, so a hardcoded
   * fallback list would advertise models an operator may have disabled or renamed.
   * A wrong model code fails at request time with a 403 the user cannot act on.
   */
  staticModels: ModelInfo[] = [];

  /** Codes the plan may call. Empty until the first successful entitlements read. */
  private _allowedModelCodes: Set<string> = new Set();

  /** Last entitlements seen, so the settings UI can name the plan. */
  private _entitlements: RayuEntitlements | null = null;

  get entitlements(): RayuEntitlements | null {
    return this._entitlements;
  }

  /**
   * Whether this user may actually call `modelCode`.
   *
   * Fails OPEN — unknown means allowed — because this only drives a padlock in the
   * picker. The gateway is the authority and refuses an unentitled model with a 403
   * regardless; a failed entitlements fetch must not lock a paying user out of
   * models they are entitled to.
   */
  isEntitled(modelCode: string): boolean {
    if (this._allowedModelCodes.size === 0) {
      return true;
    }

    return this._allowedModelCodes.has(modelCode);
  }

  /**
   * The full enabled hosted catalog, not just the plan-allowed subset.
   *
   * Returning only what the user can use would make an upgrade invisible: a Free
   * user's picker would simply lack the better models, with nothing to click. The
   * locked ones are included here and marked via `isEntitled()` at render time.
   */
  async getDynamicModels(
    _apiKeys?: Record<string, string>,
    _settings?: IProviderSetting,
    _serverEnv?: Record<string, string>,
  ): Promise<ModelInfo[]> {
    // Deferred on purpose — see the class comment on why this is not a static import.
    const { allowedModelCodes, refreshRayuEntitlements } = await import('~/lib/rayu/entitlements');
    const ent = await refreshRayuEntitlements();

    if (!ent) {
      return [];
    }

    this._entitlements = ent;
    this._allowedModelCodes = allowedModelCodes(ent);

    // hostedModels is the full catalog; allowedModels is a subset of it. On an older
    // backend that only sends the subset, fall back to it rather than showing none.
    const catalog = ent.hostedModels?.length ? ent.hostedModels : ent.allowedModels;

    return catalog.map((m) => this._toModelInfo(m));
  }

  private _toModelInfo(model: RayuHostedModel): ModelInfo {
    return {
      name: model.code,
      label: model.label || model.code,
      provider: this.name,
      maxTokenAllowed: model.contextWindow ?? DEFAULT_CONTEXT_WINDOW,
    };
  }
}
