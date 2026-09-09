import { BaseProvider } from '~/lib/modules/llm/base-provider';
import type { ModelInfo } from '~/lib/modules/llm/types';
import type { IProviderSetting } from '~/types/model';
import { GATEWAY_BASE_URL } from '@/lib/config';
import { RAYU_APIKEY_PROVIDER, RAYU_API_KEY_PREFIX } from '~/lib/modules/llm/provider-names';
import { STUDIO_CLIENT_PRODUCT, STUDIO_QUERY_SOURCE } from '~/lib/rayu/gatewayClient';

export { RAYU_APIKEY_PROVIDER, RAYU_API_KEY_PREFIX };

/**
 * Rayu's hosted models reached with a user-minted API key instead of a session.
 *
 * WHY A SECOND PROVIDER FOR THE SAME MODELS
 *
 * The gateway's credential layer accepts either a Rayu access JWT or a
 * `rayu_sk_live_...` API key on the same endpoints, and an API key differs from the
 * session in two ways the user can see:
 *
 *   - it can be SCOPED to a subset of the plan's models, so `/v1/models` answers a
 *     narrower list for a key than for the session that minted it; and
 *   - it can carry its own credit limit.
 *
 * Folding both into one provider would mean one model list that is right for one
 * credential and wrong for the other. Keeping them separate lets the picker show
 * exactly what the selected credential can call.
 *
 * As with the hosted provider there is no `getModelInstance()` — this port has no
 * server route to construct one for. See rayu-hosted.ts for the full reasoning; the
 * request itself is issued by lib/chat/studioChatFetch.ts.
 */
export default class RayuApiKeyProvider extends BaseProvider {
  name = RAYU_APIKEY_PROVIDER;
  icon = '/rayucode-logo.png';
  getApiKeyLink = 'https://rayucode.com/dashboard/api-keys';
  labelForGetApiKey = 'Get a Rayu API key';

  config = {
    apiTokenKey: 'RAYU_API_KEY',
    baseUrlKey: 'RAYU_GATEWAY_URL',
    /**
     * The `/v1` surface, not `/anthropic/v1`: `getDynamicModels` lists from
     * `<baseUrl>/models`, and the gateway serves the catalog at `/v1/models`.
     */
    baseUrl: `${GATEWAY_BASE_URL.replace(/\/$/, '')}/v1`,
  };

  /** Admin-managed catalog; a hardcoded fallback would advertise stale codes. */
  staticModels: ModelInfo[] = [];

  /**
   * The gateway origin this provider is allowed to talk to.
   *
   * WHY THIS IS PINNED AND NOT TAKEN FROM SETTINGS
   *
   * `getProviderBaseUrlAndKey()` gives `providerSettings.baseUrl` the HIGHEST
   * precedence, above env and above `config.baseUrl`. For a BYO provider that is a
   * feature (point Ollama at another host). Here it would be an exfiltration
   * primitive: this provider attaches a first-party, billable `rayu_sk_` key as a
   * bearer token, so an attacker who can write that setting — a malicious settings
   * import, or any XSS — could redirect the request and harvest the key.
   *
   * The Rayu card in the settings UI intentionally exposes no base-URL field, but
   * "the UI does not offer it" is not a control; `importSettings()` writes
   * provider_settings straight from a user-supplied file. So the value is validated
   * against the configured gateway origin before any credential is attached.
   */
  private get _allowedOrigin(): string {
    try {
      return new URL(GATEWAY_BASE_URL).origin;
    } catch {
      return '';
    }
  }

  /**
   * `candidate` if it points at the gateway, otherwise the pinned default.
   *
   * Fails CLOSED: an unparseable or foreign URL falls back rather than being used,
   * because the alternative is leaking the key to whatever host was supplied.
   */
  private _safeBaseUrl(candidate: string | undefined): string {
    const fallback = this.config.baseUrl;

    if (!candidate) {
      return fallback;
    }

    try {
      if (new URL(candidate).origin === this._allowedOrigin) {
        return candidate.replace(/\/$/, '');
      }
    } catch {
      // Not a URL at all; fall through to the pinned default.
    }

    return fallback;
  }

  /**
   * The models this KEY may call — already narrowed by the gateway to the
   * intersection of the plan's catalog and the key's own allowlist.
   *
   * That narrowing is the reason this is a network call rather than a copy of the
   * hosted catalog: the gateway refuses a model outside the key's allowlist, so
   * listing the full plan catalog here would offer models whose very next request
   * comes back 403 and looks like a bug instead of a key restriction.
   */
  async getDynamicModels(
    apiKeys?: Record<string, string>,
    settings?: IProviderSetting,
    serverEnv?: Record<string, string>,
  ): Promise<ModelInfo[]> {
    const { baseUrl, apiKey } = this.getProviderBaseUrlAndKey({
      apiKeys,
      providerSettings: settings,
      serverEnv,
      defaultBaseUrlKey: 'RAYU_GATEWAY_URL',
      defaultApiTokenKey: 'RAYU_API_KEY',
    });

    if (!apiKey) {
      // No key configured is the normal state, not a fault: return an empty catalog
      // so the picker shows nothing rather than surfacing an error the user did not
      // cause by asking for a model.
      return [];
    }

    // Validated before the key is attached — see _safeBaseUrl.
    const target = this._safeBaseUrl(baseUrl);

    const response = await fetch(`${target}/models`, {
      headers: {
        // The gateway classifies on the rayu_sk_ prefix and resolves this as an API
        // key; a JWT on the same header still works, which is why the two providers
        // can share an endpoint.
        Authorization: `Bearer ${apiKey}`,
        'X-Rayu-Client': STUDIO_CLIENT_PRODUCT,
        'X-Rayu-Query-Source': STUDIO_QUERY_SOURCE,
      },
      signal: this.createTimeoutSignal(),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(
        `Rayu gateway rejected the API key (${response.status}): ${detail.slice(0, 200) || response.statusText}`,
      );
    }

    // OpenAI list shape: { object: 'list', data: [...] }.
    const body = (await response.json()) as {
      data?: Array<{
        id: string;
        label?: string;
        contextWindow?: number | null;
      }>;
    };

    return (body.data ?? []).map((m) => ({
      name: m.id,
      label: m.label || m.id,
      provider: this.name,
      maxTokenAllowed: m.contextWindow ?? 128_000,
    }));
  }
}
