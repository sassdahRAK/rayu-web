// Pure helpers for the VS Code login bridge, so the redirect logic is
// unit-testable independent of React/NextAuth. Sibling of lib/cliLogin.ts.
//
// HOW THIS DIFFERS FROM THE CLI BRIDGE
// The CLI runs a loopback HTTP server and passes its ephemeral `?port=`, so the
// website redirects to `http://127.0.0.1:<port>/callback`. A VS Code extension
// cannot bind a well-known port and does not need to: the editor registers a URI
// handler, so the browser hands the code back through a `vscode://` deep link and
// no local server is involved.
//
// SECURITY: THE TARGET IS FIXED, NEVER TAKEN FROM THE QUERY
// The `vscode://` authority is built from a hardcoded publisher/extension id.
// Accepting a redirect target from the query string — even validated — would make
// this page an open redirect reachable with a valid Rayu one-time code attached,
// which is strictly worse than the loopback case where the target is at least
// constrained to localhost.

/** publisher.extension, matching `rayucode/packages/vscode/package.json`. */
// The PUBLISHED extension identity, `<publisher>.<name>` from the extension's
// package.json (publisher "RayuCode", name "rayucode"), lowercased because VS Code
// normalises the authority of a `vscode://` URI before routing it.
//
// This MUST match the installed extension exactly or the deep link is delivered to
// nothing: the handler never fires, the broker waits for a URI that cannot arrive,
// and sign-in only recovers by falling back to the slower loopback flow. It was
// previously 'rayu-dev.rayucode', which matched no published extension.
//
// Still deliberately hardcoded rather than taken from a parameter — a caller-supplied
// target would turn this page into an open redirect carrying a valid one-time code.
// packages/vscode/test/uriAuth.test.ts pins the extension's own id against this
// value so a rename breaks a test instead of breaking sign-in.
const VSCODE_EXTENSION_ID = 'rayucode.rayucode'

export interface VscodeLoginParams {
  state: string
}

/**
 * Parse and validate the `?state=` query the extension appends when it opens the
 * browser. Returns null when it is missing or implausible.
 *
 * The bounds match `parseCliLoginParams` deliberately: the extension generates
 * the same 16-byte hex state the CLI does, and a shared shape means one rule to
 * reason about rather than two. There is no `port` — that is the whole point of
 * this flow.
 */
export function parseVscodeLoginParams(
  search: URLSearchParams | { get(k: string): string | null },
): VscodeLoginParams | null {
  const state = search.get('state')
  if (!state) return null
  if (state.length < 8 || state.length > 256) return null
  return { state }
}

/**
 * Build the `vscode://` URL the browser is redirected to after a successful
 * exchange. The extension's registered UriHandler receives it.
 *
 * `code` and `state` are set through `URLSearchParams`, so a value containing
 * `&` or `#` cannot inject extra parameters.
 */
export function buildVscodeRedirect(code: string, state: string): string {
  const u = new URL(`vscode://${VSCODE_EXTENSION_ID}/auth`)
  u.searchParams.set('code', code)
  u.searchParams.set('state', state)
  return u.toString()
}
