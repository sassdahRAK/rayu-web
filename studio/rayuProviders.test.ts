/**
 * The Rayu providers: registration, ordering, and entitlement gating.
 *
 * These pin the parts of the integration that are decided in code rather than by
 * the network, because each of them fails SILENTLY when broken:
 *
 *   - a provider missing from the registry just does not appear in the picker;
 *   - the wrong order buries Rayu below twenty unconfigured BYO providers;
 *   - a broken locked-model merge shows a Free user models that 403 on send, or
 *     hides an upgrade entirely.
 */

/*
 * entitlements.ts reaches next-auth/react through backendClient -> session ->
 * useRayuToken. That package ships untranspiled ESM and this suite runs under
 * testEnvironment: node, so it is stubbed. Nothing under test calls it — the studio
 * reads the session from localStorage, not from the React hook.
 */
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: null, status: 'unauthenticated' }) }));

import fs from 'node:fs';
import path from 'node:path';

/*
 * constants.ts FIRST, deliberately. It imports LLMManager, and manager/base-provider/
 * registry form a pre-existing import cycle that only resolves when the manager is
 * evaluated before any provider class. Import a provider module first and the next
 * provider's `extends BaseProvider` sees undefined. Provider NAMES come from
 * provider-names.ts, which has no imports and is safe in any order.
 */
import { DEFAULT_PROVIDER, PINNED_PROVIDERS, PROVIDER_LIST } from './utils/constants';
import {
  RAYU_APIKEY_PROVIDER,
  RAYU_API_KEY_PREFIX,
  RAYU_HOSTED_PROVIDER,
} from './lib/modules/llm/provider-names';
import RayuHostedProvider from './lib/modules/llm/providers/rayu-hosted';
import RayuApiKeyProvider from './lib/modules/llm/providers/rayu-apikey';
import { allowedModelCodes, type RayuEntitlements, type RayuHostedModel } from './lib/rayu/entitlements';

function model(code: string, over: Partial<RayuHostedModel> = {}): RayuHostedModel {
  return {
    code,
    label: `${code} label`,
    provider: 'anthropic',
    creditMultiplier: 1,
    outputCreditMultiplier: 1,
    cacheReadCreditMultiplier: 0.1,
    cacheWriteCreditMultiplier: 1.25,
    cacheReadMode: 'ratio',
    supportsReasoning: false,
    supportsImage: false,
    supportsTools: true,
    contextWindow: null,
    ...over,
  };
}

function entitlements(allowed: string[], hosted: string[]): RayuEntitlements {
  return {
    plan: { code: 'free', name: 'Free', priceCents: 0, availability: 'public', currentPeriodEnd: null },
    maxDailyTurns: 10,
    features: {},
    creditAllowance: { creditsPerPeriod: 100, topUpEnabled: false },
    creditConfig: { baselineCreditsPer1M: 1000, tokensPerCredit: 1000 },
    topupBalance: 0,
    allowedModels: allowed.map((c) => model(c)),
    hostedModels: hosted.map((c) => model(c)),
  };
}

describe('provider registration', () => {
  it('registers both Rayu providers', () => {
    const names = PROVIDER_LIST.map((p) => p.name);
    expect(names).toContain(RAYU_HOSTED_PROVIDER);
    expect(names).toContain(RAYU_APIKEY_PROVIDER);
  });

  it('pins the Rayu providers to the top of the list', () => {
    /*
     * The order is what the settings store, useSettings().activeProviders and the
     * model picker all inherit — PROVIDER_LIST is the only place it is decided.
     */
    expect(PROVIDER_LIST.slice(0, PINNED_PROVIDERS.length).map((p) => p.name)).toEqual([...PINNED_PROVIDERS]);
  });

  it('defaults to Rayu hosted rather than a BYO-key provider', () => {
    // LLMManager.getDefaultProvider() would return whatever registered first, which
    // is module-namespace key order — not something a user-visible default may rest on.
    expect(DEFAULT_PROVIDER.name).toBe(RAYU_HOSTED_PROVIDER);
  });

  it('orders the remaining providers alphabetically', () => {
    const rest = PROVIDER_LIST.slice(PINNED_PROVIDERS.length).map((p) => p.name);
    expect(rest).toEqual([...rest].sort((a, b) => a.localeCompare(b)));
  });
});

describe('RayuHostedProvider', () => {
  it('declares the session token as its credential and ships no static models', () => {
    const p = new RayuHostedProvider();

    // studioChatFetch injects this; the user never types it.
    expect(p.config.apiTokenKey).toBe('RAYU_AUTH_TOKEN');

    /*
     * A hardcoded fallback catalog would advertise model codes an operator may have
     * disabled or renamed, and a wrong code fails with a 403 the user cannot act on.
     */
    expect(p.staticModels).toEqual([]);
  });

  it('points its icon at an asset that exists in public/', () => {
    // A missing asset renders as a broken image with no build error, and the icon is
    // the only place the Rayu providers are distinguishable in the picker.
    const icon = new RayuHostedProvider().icon;
    expect(icon).toBe('/rayucode-logo.png');
    expect(fs.existsSync(path.join(__dirname, '..', 'public', icon!))).toBe(true);
  });

  it('fails OPEN before entitlements are known', () => {
    /*
     * The padlock is advisory — the gateway is the authority. A failed entitlements
     * read must not appear to revoke models a paying user actually has.
     */
    const p = new RayuHostedProvider();
    expect(p.isEntitled('claude-sonnet-4')).toBe(true);
  });
});

describe('RayuApiKeyProvider', () => {
  it('lists from the gateway /v1 surface', () => {
    const p = new RayuApiKeyProvider();

    // getDynamicModels appends '/models', and the catalog lives at /v1/models —
    // not under /anthropic/v1.
    expect(p.config.baseUrl.endsWith('/v1')).toBe(true);
    expect(p.config.apiTokenKey).toBe('RAYU_API_KEY');
    expect(p.config.baseUrlKey).toBe('RAYU_GATEWAY_URL');
  });

  it('matches the gateway key prefix', () => {
    // Must stay in step with the gateway's API_KEY_PREFIX, which is what classifies
    // a credential as a key rather than a JWT.
    expect(RAYU_API_KEY_PREFIX).toBe('rayu_sk_');
    expect(`${RAYU_API_KEY_PREFIX}live_abc`.startsWith(RAYU_API_KEY_PREFIX)).toBe(true);
  });

  it('returns an empty catalog with no key instead of throwing', async () => {
    // No key configured is the normal state, not a fault.
    await expect(new RayuApiKeyProvider().getDynamicModels({}, undefined, {})).resolves.toEqual([]);
  });
});

describe('entitlement gating', () => {
  it('treats allowedModels as the usable set', () => {
    const ent = entitlements(['a'], ['a', 'b', 'c']);
    const allowed = allowedModelCodes(ent);

    expect(allowed.has('a')).toBe(true);
    expect(allowed.has('b')).toBe(false);
  });

  it('reports no allowed models when entitlements are absent', () => {
    expect(allowedModelCodes(null).size).toBe(0);
  });

  it('derives the locked set as hostedModels minus allowedModels', () => {
    /*
     * This is the rule modelCatalog.ts applies. Asserted directly on the data so the
     * invariant is pinned without standing up the fetch: every hosted model is
     * either usable or locked, and never both.
     */
    const ent = entitlements(['a', 'c'], ['a', 'b', 'c', 'd']);
    const allowed = allowedModelCodes(ent);
    const locked = ent.hostedModels.filter((m) => !allowed.has(m.code)).map((m) => m.code);

    expect(locked).toEqual(['b', 'd']);

    for (const m of ent.hostedModels) {
      expect(allowed.has(m.code)).toBe(!locked.includes(m.code));
    }
  });

  it('locks nothing when the plan allows the whole catalog', () => {
    const ent = entitlements(['a', 'b'], ['a', 'b']);
    const allowed = allowedModelCodes(ent);

    expect(ent.hostedModels.filter((m) => !allowed.has(m.code))).toEqual([]);
  });
});
