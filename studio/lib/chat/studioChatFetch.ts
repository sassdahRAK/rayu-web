import type { Message } from 'ai';
import Cookies from 'js-cookie';
import { gatewayUrl } from '@/lib/config';
import { GATEWAY } from '~/lib/rayu/endpoints';
import {
  gatewayHeaders,
  newRequestId,
  readCreditHeaders,
  STUDIO_CLIENT_PRODUCT,
  STUDIO_QUERY_SOURCE,
} from '~/lib/rayu/gatewayClient';
import { getAccessToken, redirectToSignIn, StudioAuthError } from '~/lib/rayu/session';
import { RAYU_APIKEY_PROVIDER, RAYU_API_KEY_PREFIX } from '~/lib/modules/llm/provider-names';
import { createScopedLogger } from '~/utils/logger';
import { anthropicSseToDataStream } from './anthropicToDataStream';
import { buildAnthropicRequest, resolveModel, resolveProvider, type StudioChatBody } from './buildRequest';

const logger = createScopedLogger('studio-chat-transport');

/**
 * `useChat`'s transport for Rayu Studio.
 *
 * bolt.diy pointed `useChat` at its own `/api/chat` Remix route. Rayu Studio has
 * no server routes, so this fetch-compatible function stands in: it turns the
 * payload `useChat` posts into an Anthropic Messages request, streams it from
 * rayu-gateway, and hands back a Response whose body is the AI SDK data stream
 * `useChat` expects (see anthropicToDataStream.ts).
 *
 * THREE PATHS, DIFFERENT AUTH — the inversion on the last one is deliberate in the
 * gateway:
 *
 *   billed   POST /anthropic/v1/messages
 *            Authorization: Bearer <rayu jwt>          credits are metered
 *
 *   Rayu key POST /anthropic/v1/messages
 *            Authorization: Bearer <rayu_sk_live_...>  metered to the key's owner
 *
 *   BYO key  POST /v1/proxy
 *            X-Rayu-Token:  <rayu jwt>        identity
 *            Authorization: <provider key>    forwarded upstream
 *            X-Rayu-Upstream-URL: <provider>  no credits charged
 */

/** Where a BYO key sends its request, per provider. Anthropic-shaped only. */
const BYO_UPSTREAM: Record<string, string> = {
  Anthropic: 'https://api.anthropic.com/v1/messages',
};

/**
 * Key under which the Rayu session token is published to the provider layer.
 *
 * It rides in the same `apiKeys` map as the BYO provider keys even though it is not
 * a key the user manages: `RayuHostedProvider.config.apiTokenKey` names it, so
 * `getProviderBaseUrlAndKey()` finds the session there like any other credential.
 */
export const RAYU_AUTH_TOKEN_KEY = 'RAYU_AUTH_TOKEN';

/**
 * Provider keys as currently persisted, which is not necessarily what the caller
 * passed in.
 *
 * Chat.client loads the `apiKeys` cookie into state ONCE at mount and that copy is
 * what `useChat` puts in the request body. A key entered afterwards — from the
 * settings dialog, which is a different component tree entirely — updated the cookie
 * but not that copy. The visible bug was severe and silent: select 'Rayu API Key',
 * paste a key, send, and the request went out on the SESSION instead, billing plan
 * credits and ignoring the key's model scoping and credit limit.
 *
 * Reading the cookie here, at the last point before the request, makes that class of
 * staleness unrepresentable regardless of which component wrote the key.
 */
function persistedApiKeys(): Record<string, string> {
  const raw = Cookies.get('apiKeys');

  if (!raw) {
    return {};
  }

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;

    // Coerce defensively: this is user-editable browser state, and a non-string here
    // would end up interpolated into an Authorization header.
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    );
  } catch {
    return {};
  }
}

/** Latest credit figures, for the UI to display after a completion. */
let lastCredits: ReturnType<typeof readCreditHeaders> | null = null;

export function getLastCredits(): ReturnType<typeof readCreditHeaders> | null {
  return lastCredits;
}

/**
 * The user's Rayu API key, if the picker has the Rayu API Key provider selected.
 *
 * The prefix check is not validation — the gateway decides that — it stops a value
 * pasted into the wrong field from being sent as a credential and coming back as a
 * confusing 401.
 */
function resolveRayuApiKey(provider: string, apiKeys: Record<string, string>): string | null {
  if (provider !== RAYU_APIKEY_PROVIDER) {
    return null;
  }

  const key = (apiKeys[RAYU_APIKEY_PROVIDER] ?? '').trim();

  return key.startsWith(RAYU_API_KEY_PREFIX) ? key : null;
}

/**
 * Chooses the BYO upstream for a model, or null to use the billed gateway path.
 *
 * A BYO key is only usable when the studio can produce that provider's wire
 * format. Only Anthropic is Anthropic-shaped, so every other provider falls back
 * to the billed path rather than sending a malformed body — better to charge
 * credits than to fail with a confusing upstream 400.
 */
function resolveByoUpstream(model: string, apiKeys?: Record<string, string>): {
  url: string;
  key: string;
} | null {
  if (!apiKeys) {
    return null;
  }

  for (const [provider, url] of Object.entries(BYO_UPSTREAM)) {
    const key = apiKeys[provider]?.trim();

    if (!key) {
      continue;
    }

    /*
     * Never relay a Rayu credential to a third party. A user who pastes their
     * rayu_sk_ key into the Anthropic field would otherwise have it forwarded
     * verbatim to api.anthropic.com, where it is useless and now disclosed.
     */
    if (key.startsWith(RAYU_API_KEY_PREFIX)) {
      logger.warn(`Refusing to forward a Rayu API key to ${provider}; it was entered in the wrong field.`);
      continue;
    }

    // Only route to the provider whose models are actually being requested.
    if (provider === 'Anthropic' && /^claude|sonnet|opus|haiku/i.test(model)) {
      return { url, key };
    }
  }

  return null;
}

/**
 * Drop-in `fetch` for `useChat`.
 *
 * The signature matches the global fetch so `useChat` can call it directly; the
 * `input` URL is ignored because the destination depends on the billed/BYO
 * decision made from the request body.
 */
export async function studioChatFetch(
  _input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const payload = JSON.parse((init?.body as string) ?? '{}') as {
    messages?: Message[];
  } & StudioChatBody;

  const messages = payload.messages ?? [];

  if (messages.length === 0) {
    return new Response('No messages to send', { status: 400 });
  }

  /*
   * Publish the session token alongside the BYO keys before anything reads them.
   * RayuHostedProvider declares RAYU_AUTH_TOKEN as its apiTokenKey but the user
   * never types it — this is where the signed-in session becomes the provider's
   * credential. getAccessToken() refreshes it first if it is close to expiry, so a
   * long editing session does not send a stale token.
   *
   * The cookie is layered OVER the payload copy, not under it: the payload was
   * snapshotted when the chat mounted, the cookie is current.
   */
  const sessionToken = await getAccessToken();
  const apiKeys: Record<string, string> = { ...(payload.apiKeys ?? {}), ...persistedApiKeys() };

  if (sessionToken) {
    apiKeys[RAYU_AUTH_TOKEN_KEY] = sessionToken;
  }

  payload.apiKeys = apiKeys;

  const anthropicRequest = buildAnthropicRequest(messages, payload);
  const model = resolveModel(messages);
  const provider = resolveProvider(messages);
  const rayuApiKey = resolveRayuApiKey(provider, apiKeys);

  /*
   * REFUSE rather than fall back. The user picked 'Rayu API Key' deliberately —
   * usually because that key is scoped to certain models or carries its own credit
   * limit. Quietly billing their plan session instead would spend the wrong budget
   * and produce a result they did not ask for, with nothing on screen to explain it.
   */
  if (provider === RAYU_APIKEY_PROVIDER && !rayuApiKey) {
    return new Response(
      `No valid Rayu API key is set. Add one in Settings > Providers (it starts with ${RAYU_API_KEY_PREFIX}), ` +
        'or switch the provider to "Rayu" to use your signed-in plan.',
      { status: 400 },
    );
  }

  const byo = rayuApiKey ? null : resolveByoUpstream(model, apiKeys);

  let res: Response;

  if (byo) {
    if (!sessionToken) {
      redirectToSignIn();
      throw new StudioAuthError();
    }

    logger.debug(`BYO-key completion for ${model} via the gateway proxy`);

    res = await fetch(gatewayUrl(GATEWAY.proxy), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Identity; Authorization is occupied by the user's provider key.
        'X-Rayu-Token': sessionToken,
        Authorization: `Bearer ${byo.key}`,
        'X-Rayu-Upstream-URL': byo.url,
        'X-Rayu-Client': STUDIO_CLIENT_PRODUCT,
        'X-Rayu-Query-Source': STUDIO_QUERY_SOURCE,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(anthropicRequest),
      signal: init?.signal ?? null,
    });
  } else if (rayuApiKey) {
    /*
     * Same endpoint and same body as the billed path — only the bearer differs. The
     * gateway classifies on the rayu_sk_ prefix and resolves an API key instead of a
     * JWT, applying that key's own model allowlist and credit limit. Deliberately NOT
     * the /v1/proxy route: this is Rayu's own hosted catalog, not a third-party
     * credential being relayed.
     */
    logger.debug(`Rayu API key completion for ${model}`);

    res = await fetch(gatewayUrl(GATEWAY.messages), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
        Authorization: `Bearer ${rayuApiKey}`,
        'X-Rayu-Client': STUDIO_CLIENT_PRODUCT,
        'X-Rayu-Query-Source': STUDIO_QUERY_SOURCE,
        'X-Rayu-Request-Id': newRequestId(),
        'X-Rayu-Intended-Model': model,
      },
      body: JSON.stringify(anthropicRequest),
      signal: init?.signal ?? null,
    });
  } else {
    logger.debug(`Billed completion for ${model}`);

    res = await fetch(gatewayUrl(GATEWAY.messages), {
      method: 'POST',
      headers: await gatewayHeaders({
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
        'X-Rayu-Intended-Model': model,
      }),
      body: JSON.stringify(anthropicRequest),
      signal: init?.signal ?? null,
    });
  }

  if (res.status === 401) {
    /*
     * An API key is rejected on its own merits — revoked, mistyped, or scoped away
     * from this model. Bouncing the user to /sign-in would discard their work to fix
     * a session that was never the problem.
     */
    if (rayuApiKey) {
      return new Response(
        'Your Rayu API key was rejected. Check that it is active and allowed to use this model.',
        { status: 401 },
      );
    }

    redirectToSignIn();
    throw new StudioAuthError();
  }

  if (!res.ok || !res.body) {
    /*
     * Surface the gateway's own message. It is the component that knows WHY a
     * request was refused — out of credits, model not in plan, daily turn cap —
     * and those are exactly the errors a user can act on.
     */
    const detail = await res.text().catch(() => '');
    let message = detail.slice(0, 500) || `${res.status} ${res.statusText}`;

    try {
      const parsed = JSON.parse(detail) as { error?: string | { message?: string } };
      const err = parsed.error;
      message = (typeof err === 'string' ? err : err?.message) ?? message;
    } catch {
      // Not JSON; the raw text is already the best available message.
    }

    return new Response(message, { status: res.status || 502 });
  }

  /*
   * Both metered paths report credits — an API key is billed to the account that
   * minted it. Only the BYO-key proxy charges nothing, because the tokens were
   * bought from the upstream provider directly.
   */
  if (!byo) {
    lastCredits = readCreditHeaders(res);
  }

  return new Response(anthropicSseToDataStream(res.body), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      // Tells the AI SDK client this body is the data-stream protocol.
      'X-Vercel-AI-Data-Stream': 'v1',
    },
  });
}
