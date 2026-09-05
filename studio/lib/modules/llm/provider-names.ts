/**
 * Names and literals identifying the Rayu providers.
 *
 * WHY THIS FILE HAS NO IMPORTS, AND MUST KEEP NONE
 *
 * `base-provider.ts` imports `manager.ts`, which imports `registry.ts`, which imports
 * every provider, each of which imports `base-provider.ts` again. That cycle is
 * pre-existing and resolves correctly only when the FIRST module evaluated is
 * `manager` (which is what `utils/constants.ts` does). Evaluate a provider module
 * first and `BaseProvider` is still undefined when the next provider extends it:
 *
 *   TypeError: Class extends value undefined is not a constructor or null
 *
 * Several consumers need only a provider's NAME — the chat transport, the settings
 * tab, the model catalog. Importing the provider class for a string would drag each
 * of them into that cycle and make correctness depend on bundler module order. So the
 * strings live here, reachable without loading a class.
 */

/** Provider label for gateway-hosted, credit-billed models (the signed-in session). */
export const RAYU_HOSTED_PROVIDER = 'Rayu';

/** Provider label for gateway access via a user-minted Rayu API key. */
export const RAYU_APIKEY_PROVIDER = 'Rayu API Key';

/**
 * The prefix every Rayu user API key carries.
 *
 * Mirrors the gateway's `API_KEY_PREFIX` (crates/gateway/src/auth.rs). The gateway
 * uses it to decide whether a bearer token is an API key or a JWT, so the two must
 * not drift.
 */
export const RAYU_API_KEY_PREFIX = 'rayu_sk_';
