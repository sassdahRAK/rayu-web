/**
 * Where a chat's deployment identifiers live.
 *
 * WHY THIS FILE EXISTS
 *
 * The deploy hooks WROTE `netlify-site-<chatId>` / `vercel-project-<chatId>`, and the
 * deployment-link components then ignored them and tried to recognise the deployment by
 * NAME instead — matching `bolt-diy-<chatId>`, a pattern nothing in this codebase ever
 * produces (the backend names new sites `rayu-studio-<timestamp>`). The link therefore
 * never resolved, and the identifier that would have answered the question exactly was
 * sitting in localStorage unused.
 *
 * Reading and writing through one module is what stops the writer and the reader
 * drifting apart again: there is no string for a caller to get subtly wrong.
 */

export type DeployProvider = 'netlify' | 'vercel';

/**
 * The long-lived container the deploys go into — a Netlify site or a Vercel project.
 *
 * Reused across deploys of the same chat so a second deploy updates the existing site
 * instead of creating a new one per attempt.
 */
function targetKey(provider: DeployProvider, chatId: string): string {
  // Deliberately the historical key names: users mid-session already have these, and
  // renaming them would orphan the sites their chats are already deployed to.
  return provider === 'netlify' ? `netlify-site-${chatId}` : `vercel-project-${chatId}`;
}

/** The most recent individual deploy, which is what a status poll needs. */
function deployKey(provider: DeployProvider, chatId: string): string {
  return `${provider}-deploy-${chatId}`;
}

function read(key: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return localStorage.getItem(key) || null;
  } catch {
    // Private-browsing modes can throw on access; a missing id degrades to "no link".
    return null;
  }
}

function write(key: string, value: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage full or blocked. The deploy itself already succeeded, so failing here
    // must not surface as a deploy error — the link is simply unavailable.
  }
}

/** Site/project id for this chat, or null if it has never been deployed. */
export function getDeployTargetId(provider: DeployProvider, chatId: string): string | null {
  return read(targetKey(provider, chatId));
}

export function setDeployTargetId(provider: DeployProvider, chatId: string, id: string): void {
  write(targetKey(provider, chatId), id);
}

/** Id of the latest deploy for this chat, for polling its state. */
export function getLatestDeployId(provider: DeployProvider, chatId: string): string | null {
  return read(deployKey(provider, chatId));
}

export function setLatestDeployId(provider: DeployProvider, chatId: string, id: string): void {
  write(deployKey(provider, chatId), id);
}

/**
 * The URL the last deploy reported.
 *
 * Cached because both providers already hand back a live URL at deploy time, so the
 * link can render immediately instead of every page load re-deriving it from the
 * provider API. The API is still consulted to pick up a later production alias.
 */
function urlKey(provider: DeployProvider, chatId: string): string {
  return `${provider}-url-${chatId}`;
}

export function getDeployUrl(provider: DeployProvider, chatId: string): string | null {
  return read(urlKey(provider, chatId));
}

export function setDeployUrl(provider: DeployProvider, chatId: string, url: string): void {
  write(urlKey(provider, chatId), url);
}

/**
 * What the backend actually returns from POST /studio/deploy/{netlify,vercel}.
 *
 * Pinned as a type because the mismatch here was the defect that made deployment fail
 * outright: the ported bolt.diy code checked `data.site` and `data.deploy`, which were
 * its own Remix route's shape. rayu-backend returns a flat
 * `{ siteId | projectId, deployId, url }`, so the guard `if (!data.deploy || !data.site)`
 * was true on every successful deploy and threw "Invalid deployment response".
 */
export interface NetlifyDeployResponse {
  siteId: string;
  deployId: string;
  url: string | null;
  error?: string;
}

export interface VercelDeployResponse {
  projectId: string;
  deployId: string;
  url: string | null;
  error?: string;
}
