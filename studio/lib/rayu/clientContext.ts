/**
 * Shared client context helpers for attaching X-Rayu-Client-* headers to
 * every outbound request (gateway + backend).
 *
 * Header contract: rayu-gateway-rust/CLIENT_CONTEXT.md §2
 *   X-Rayu-Client-Platform    — 'web' (Studio is always browser-based)
 *   X-Rayu-Client-App-Version — Next.js app version, injected at build time
 *   X-Rayu-Client-Viewport    — window.innerWidth x window.innerHeight at
 *                               request time (empty string during SSR)
 *
 * Both rayu-gateway-rust and rayu-backend read these headers to enrich their
 * per-request event rows with browser/viewport context. See
 * rayu-backend/CLIENT_CONTEXT_LOGGING.md for the full implementation summary.
 */

/** App version injected at build time via webpack DefinePlugin (next.config.mjs). */
export const STUDIO_APP_VERSION: string =
  (import.meta.env?.VITE_APP_VERSION as string) || '0.0.0-dev';

/** Current viewport as 'WxH', or '' when called outside a browser context. */
export function getViewport(): string {
  if (typeof window === 'undefined') return '';
  return `${window.innerWidth}x${window.innerHeight}`;
}

/** Returns the three X-Rayu-Client-* headers ready to spread into a headers object. */
export function getClientContextHeaders(): Record<string, string> {
  return {
    'X-Rayu-Client-Platform': 'web',
    'X-Rayu-Client-App-Version': STUDIO_APP_VERSION,
    'X-Rayu-Client-Viewport': getViewport(),
  };
}
