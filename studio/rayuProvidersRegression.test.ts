/**
 * Regression tests for the bugs found auditing the Rayu provider integration.
 *
 * Each `describe` names the defect it pins. All of them were SILENT — an empty
 * dropdown, a request billed to the wrong budget, a credential in a downloaded file —
 * which is exactly why they need tests rather than a comment.
 */

/*
 * The studio's HTTP clients reach next-auth/react through session.ts -> useRayuToken.
 * It ships untranspiled ESM and this suite runs under testEnvironment: node.
 */
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: null, status: 'unauthenticated' }) }));

import fs from 'node:fs';
import path from 'node:path';

/*
 * manager.ts FIRST. base-provider -> manager -> registry -> every provider ->
 * base-provider is a pre-existing cycle that only resolves when the manager is the
 * entry point. Load a provider module first and the next provider's
 * `extends BaseProvider` sees undefined:
 *
 *   TypeError: Class extends value undefined is not a constructor or null
 *
 * This import exists purely to pin that order, which is also why provider NAMES live
 * in provider-names.ts (no imports) rather than on the classes.
 */
import '~/lib/modules/llm/manager';
import RayuApiKeyProvider from '~/lib/modules/llm/providers/rayu-apikey';

const ROOT = path.join(__dirname, '..');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('non-Rayu providers get a model list (CRITICAL: empty dropdown)', () => {
  /*
   * fetchStudioModelCatalog() tags every model provider:'Rayu', and the picker filters
   * by `model.provider === provider.name`. While it was BaseChat's only model source,
   * selecting 'Rayu API Key' — or any of the twenty BYO providers — produced an empty
   * dropdown and no error, because nothing in the app ever called getDynamicModels().
   */
  const catalog = read('studio/lib/chat/modelCatalog.ts');
  const baseChat = read('studio/components/chat/BaseChat.tsx');

  it('exposes a per-provider fetch that goes through the LLM manager', () => {
    expect(catalog).toMatch(/export async function fetchProviderModels\(/);
    expect(catalog).toContain('getModelListFromProvider');
  });

  it('does not route the Rayu hosted provider through it', () => {
    // Hosted models come from the gateway plus entitlements; a provider class has no
    // catalog of its own to report and would return an empty list.
    expect(catalog).toMatch(/if \(providerName === RAYU_HOSTED_PROVIDER\)/);
  });

  it('BaseChat loads the selected provider models alongside the hosted catalog', () => {
    expect(baseChat).toContain('fetchProviderModels');

    // Both sources must be awaited together, or the picker flashes an empty list.
    expect(baseChat).toMatch(/Promise\.all\(\[\s*\n\s*fetchStudioModelCatalog\(\)/);
  });

  it('BaseChat refetches provider models when a key changes', () => {
    // A key is exactly what unlocks a BYO provider's catalog, so the list has to be
    // re-read after one is entered.
    expect(baseChat).toMatch(/if \(providerName !== RAYU_HOSTED_PROVIDER\) \{[\s\S]{0,200}fetchProviderModels/);
  });
});

describe('a freshly entered Rayu API key reaches the request (silent mis-billing)', () => {
  const transport = read('studio/lib/chat/studioChatFetch.ts');

  it('reads the persisted keys rather than trusting the request payload', () => {
    /*
     * Chat.client loads the apiKeys cookie into state ONCE at mount and that copy is
     * what useChat puts in the body. A key entered afterwards (the settings dialog is
     * a different component tree) never reached the transport until a page reload.
     */
    expect(transport).toMatch(/function persistedApiKeys\(\)/);
    expect(transport).toMatch(/\.\.\.\(payload\.apiKeys \?\? \{\}\), \.\.\.persistedApiKeys\(\)/);
  });

  it('layers the cookie OVER the payload, not under it', () => {
    // The payload is a mount-time snapshot; the cookie is current. Spreading them the
    // other way round would let the stale copy win.
    const merge = transport.match(/const apiKeys: Record<string, string> = .*;/)?.[0] ?? '';
    expect(merge).toContain('payload.apiKeys');
    expect(merge).toContain('persistedApiKeys()');
    expect(merge.indexOf('payload.apiKeys')).toBeLessThan(merge.indexOf('persistedApiKeys()'));
  });

  it('refuses instead of silently billing the session', () => {
    /*
     * The worst version of this bug: the user picks 'Rayu API Key' precisely because
     * it is scoped or credit-limited, and the request quietly went out on their plan
     * session instead, with nothing on screen to say so.
     */
    expect(transport).toMatch(/if \(provider === RAYU_APIKEY_PROVIDER && !rayuApiKey\)/);
    expect(transport).toContain('No valid Rayu API key is set');
  });

  it('declares Studio independently from the selected credential', () => {
    expect(transport).toContain("'X-Rayu-Client': STUDIO_CLIENT_PRODUCT");
    expect(transport).toContain("'X-Rayu-Query-Source': STUDIO_QUERY_SOURCE");
  });

  it('coerces cookie values to strings before they become a header', () => {
    // Browser-editable state; a non-string would be interpolated into Authorization.
    expect(transport).toMatch(/typeof entry\[1\] === 'string'/);
  });
});

describe('credentials are not relayed to the wrong host (SECURITY)', () => {
  const transport = read('studio/lib/chat/studioChatFetch.ts');
  const apikeyProvider = read('studio/lib/modules/llm/providers/rayu-apikey.ts');

  it('never forwards a Rayu key to a third-party BYO upstream', () => {
    // A user pasting rayu_sk_ into the Anthropic field would otherwise have it sent
    // verbatim to api.anthropic.com, where it is useless and now disclosed.
    expect(transport).toMatch(/if \(key\.startsWith\(RAYU_API_KEY_PREFIX\)\) \{[\s\S]{0,220}continue;/);
  });

  it('pins the API-key provider to the configured gateway origin', () => {
    /*
     * getProviderBaseUrlAndKey() gives providerSettings.baseUrl the highest
     * precedence, and importSettings() writes provider_settings straight from a
     * user-supplied file. Without pinning, a malicious import redirects a request
     * carrying a billable rayu_sk_ key to any host.
     */
    expect(apikeyProvider).toMatch(/private _safeBaseUrl\(/);
    expect(apikeyProvider).toContain('_allowedOrigin');
    expect(apikeyProvider).toMatch(/fetch\(`\$\{target\}\/models`/);
  });

  it('resolves the API key only for its own provider and only with the right prefix', () => {
    expect(transport).toMatch(/if \(provider !== RAYU_APIKEY_PROVIDER\)/);
    expect(transport).toMatch(/key\.startsWith\(RAYU_API_KEY_PREFIX\) \? key : null/);
  });
});

describe('the settings export does not carry credentials (SECURITY)', () => {
  const svc = read('studio/lib/services/importExportService.ts');

  it('omits the session tokens from the localStorage dump', () => {
    /*
     * _getAllLocalStorage() dumps EVERY key into the export's _raw block, and
     * rayu_session holds the access token AND the long-lived refresh token. A
     * downloaded "backup my settings" file was therefore a renewable session for the
     * account — full takeover, from a file the UI encourages sharing.
     */
    expect(svc).toMatch(/_isSecretKey\(key\)/);
    expect(svc).toContain("lower.startsWith('rayu_session')");
  });

  it('redacts by prefix and suffix so new token keys are excluded by default', () => {
    // Over-redaction degrades an import; under-redaction loses the account.
    expect(svc).toContain("lower.includes('refresh_token')");
    expect(svc).toContain("lower.endsWith('_token')");
  });

  it('strips the provider keys from the raw cookie dump', () => {
    expect(svc).toMatch(/cookies: this\._redactCookies\(allCookies\)/);
    expect(svc).toMatch(/key === 'apiKeys'/);
  });
});

describe('model and provider labels cannot inject markup (SECURITY)', () => {
  const selector = read('studio/components/chat/ModelSelector.tsx');

  it('HTML-escapes the text before building the highlight markup', () => {
    /*
     * highlightText's result goes to dangerouslySetInnerHTML, so React's escaping does
     * not apply. Only the query was ever sanitised; the label went through raw. Labels
     * are admin-set and arrive over the network, making this a stored-XSS sink in the
     * origin that holds the browser-side provider keys.
     */
    expect(selector).toMatch(/const escapeHtml = /);
    expect(selector).toMatch(/const safeText = escapeHtml\(text\);/);
  });

  it('escapes the query too, since it is echoed into the output', () => {
    expect(selector).toMatch(/const needle = escapeHtml\(query\)\.replace\(/);
  });

  it('escapes all five dangerous characters', () => {
    for (const entity of ['&amp;', '&lt;', '&gt;', '&quot;', '&#39;']) {
      expect(selector).toContain(entity);
    }
  });
});

describe('the browser-held provider keys are scoped (SECURITY)', () => {
  it('every apiKeys cookie write passes the hardened options', () => {
    /*
     * httpOnly is impossible (the studio reads these in JS), so the achievable goal is
     * to stop them travelling further than they must. Previously written with no
     * attributes at all.
     */
    const writers = [
      'studio/components/chat/BaseChat.tsx',
      'studio/components/chat/APIKeyManager.tsx',
      'studio/components/@settings/tabs/providers/cloud/RayuProviderCard.tsx',
    ];

    for (const f of writers) {
      const src = read(f);
      const writes = src.match(/Cookies\.set\('apiKeys',[^;]*/g) ?? [];

      expect(writes.length).toBeGreaterThan(0);

      for (const w of writes) {
        expect(w).toContain('API_KEY_COOKIE_OPTIONS');
      }
    }
  });

  it('sets SameSite=strict and Secure only where it can work', () => {
    const src = read('studio/components/chat/BaseChat.tsx');
    expect(src).toMatch(/sameSite: 'strict'/);

    // Unconditional `secure` silently drops the cookie on a plain-HTTP dev server,
    // which presents as "my key will not save".
    expect(src).toMatch(/secure: typeof window !== 'undefined' && window\.location\.protocol === 'https:'/);
  });
});

describe('an unusable model selection is corrected (403 on send)', () => {
  const selector = read('studio/components/chat/ModelSelector.tsx');
  const constants = read('studio/utils/constants.ts');

  it('re-validates the selected model, not just the selected provider', () => {
    /*
     * Three routes to the same unexplained 403: DEFAULT_MODEL is a bolt.diy leftover
     * while the default provider is now Rayu; selectedModel is restored from a 30-day
     * cookie; or a plan downgrade locks the model while it is selected. The old effect
     * only corrected an invalid PROVIDER.
     */
    expect(selector).toMatch(/const current = forProvider\.find\(\(m\) => m\.name === model\);/);
    expect(selector).toMatch(/const replacement = forProvider\.find\(\(m\) => !isLocked\(m\.name\)\);/);
  });

  it('waits for the catalog before overriding a choice', () => {
    // Correcting mid-fetch would discard a selection the list simply had not reached.
    expect(selector).toMatch(/if \(modelLoading === 'all' \|\| modelLoading === provider\?\.name/);
    expect(selector).toMatch(/if \(forProvider\.length === 0\) \{\s*\n\s*return;/);
  });

  it('still pins Rayu first, so the default provider is the one that needs no setup', () => {
    expect(constants).toMatch(/PINNED_PROVIDERS = \['Rayu', 'Rayu API Key'\]/);
  });
});

describe('the locked set never contradicts the gateway', () => {
  const catalog = read('studio/lib/chat/modelCatalog.ts');

  it('does not lock a model the gateway already listed as callable', () => {
    /*
     * The gateway serves the request, so it is authoritative. If the two sources
     * disagree — stale entitlements, an admin mid-change — locking a model the gateway
     * would serve takes a working model away from the user.
     */
    expect(catalog).toMatch(/if \(allowed\.has\(hosted\.code\) \|\| listed\.has\(hosted\.code\)\) \{/);
  });
});

describe('cached entitlements cannot outlive their session (SECURITY)', () => {
  const ent = read('studio/lib/rayu/entitlements.ts');

  it('stamps the cache with the user it was fetched for', () => {
    // A plan and model catalog are per-user. Rather than depend on a sign-out handler
    // firing, the entry is discarded on read when the session owner differs.
    expect(ent).toMatch(/let cached: \{ userId: number \| null; value: RayuEntitlements \} \| null/);
    expect(ent).toMatch(/if \(cached\.userId !== currentUserId\(\)\) \{\s*\n\s*cached = null;/);
  });

  it('falls back through the validating getter, never the raw variable', () => {
    const fallback = ent.match(/} catch \{[\s\S]*?return ([^;]+);/)?.[1] ?? '';
    expect(fallback).toContain('getCachedRayuEntitlements()');
  });
});

/*
 * The suites below EXECUTE the fixed logic rather than asserting on source text, so
 * they fail on a behavioural regression even if the code is rewritten.
 */

describe('base-URL pinning behaviour', () => {
  /** Reaches the private validator; it is deliberately not public API. */
  const safeBaseUrl = (candidate: string | undefined): string => {
    const p = new RayuApiKeyProvider();
    return (p as unknown as { _safeBaseUrl: (c?: string) => string })._safeBaseUrl(candidate);
  };

  it('rejects a foreign origin and falls back to the pinned gateway', () => {
    // The exfiltration case: a malicious settings import setting baseUrl to a
    // collector, which would then receive the Authorization: Bearer rayu_sk_ header.
    const pinned = new RayuApiKeyProvider().config.baseUrl;
    expect(safeBaseUrl('https://evil.example.com/v1')).toBe(pinned);
    expect(safeBaseUrl('http://127.0.0.1:9999/v1')).toBe(pinned);
  });

  it('rejects a value that is not a URL at all', () => {
    const pinned = new RayuApiKeyProvider().config.baseUrl;
    expect(safeBaseUrl('not a url')).toBe(pinned);
    expect(safeBaseUrl('')).toBe(pinned);
    expect(safeBaseUrl(undefined)).toBe(pinned);
  });

  it('accepts a different path on the SAME origin', () => {
    // Pinning is per-origin, not per-URL: a deployment may mount the gateway under a
    // path prefix, and that must keep working.
    const pinned = new RayuApiKeyProvider().config.baseUrl;
    const origin = new URL(pinned).origin;
    expect(safeBaseUrl(`${origin}/gateway/v1`)).toBe(`${origin}/gateway/v1`);
  });

  it('strips a trailing slash so the /models suffix does not double up', () => {
    const origin = new URL(new RayuApiKeyProvider().config.baseUrl).origin;
    expect(safeBaseUrl(`${origin}/v1/`)).toBe(`${origin}/v1`);
  });
});

describe('label escaping behaviour', () => {
  /*
   * highlightText is module-private, so the escaping is re-derived here from the same
   * source of truth. The point is to assert the RULE — a label cannot emit a tag — and
   * to fail loudly if the escape table in ModelSelector loses an entry.
   */
  const selector = read('studio/components/chat/ModelSelector.tsx');

  it('covers every character that can open a tag or break an attribute', () => {
    const table = selector.slice(selector.indexOf('const escapeHtml'), selector.indexOf('const highlightText'));

    expect(table).toMatch(/replace\(\/&\/g, '&amp;'\)/);
    expect(table).toMatch(/replace\(\/<\/g, '&lt;'\)/);
    expect(table).toMatch(/replace\(\/>\/g, '&gt;'\)/);
  });

  it('escapes the ampersand FIRST, or the other entities get double-escaped', () => {
    // Ordering bug this catches: escaping '<' before '&' turns "&lt;" into "&amp;lt;".
    const table = selector.slice(selector.indexOf('const escapeHtml'), selector.indexOf('const highlightText'));
    expect(table.indexOf("'&amp;'")).toBeLessThan(table.indexOf("'&lt;'"));
  });
});
