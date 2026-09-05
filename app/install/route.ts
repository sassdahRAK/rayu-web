import { readFile } from 'node:fs/promises'
import path from 'node:path'

/**
 * GET /install — the shell installer for Linux and macOS.
 *
 *   curl -fsSL https://rayucode.com/install | bash
 *
 * The script itself lives in `public/install.sh` (single source of truth, also
 * directly downloadable at /install.sh so users can read it before piping it to
 * a shell). This handler exists only to serve it from the extensionless `/install`
 * path with a `text/plain` content type.
 *
 * `output: 'standalone'` copies `public/` next to `server.js`, so process.cwd()
 * is the right base in both `next start` and the Docker image.
 */

export const dynamic = 'force-dynamic'

const SCRIPT_PATH = path.join(process.cwd(), 'public', 'install.sh')

export async function GET(): Promise<Response> {
  let script: string
  try {
    script = await readFile(SCRIPT_PATH, 'utf8')
  } catch (error) {
    console.error('[install] could not read public/install.sh', error)
    // Never return a partial or empty body: a truncated script piped into bash
    // is far worse than a failed download. `set -e` + a non-2xx from curl -f
    // means the user sees an error instead of executing garbage.
    return new Response(
      '#!/bin/sh\necho "rayu: installer temporarily unavailable — try https://rayucode.com/install.sh" >&2\nexit 1\n',
      {
        status: 503,
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'no-store',
        },
      },
    )
  }

  return new Response(script, {
    status: 200,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'content-disposition': 'inline; filename="install.sh"',
      // Short TTL: installs should pick up fixes quickly, but a burst of CI
      // machines installing at once should not each hit the origin.
      'cache-control': 'public, max-age=300, must-revalidate',
      'x-content-type-options': 'nosniff',
    },
  })
}
