import { readFile } from 'node:fs/promises'
import path from 'node:path'

/**
 * GET /desktop — the shell installer for RayuCode Desktop (macOS and Linux).
 *
 *   curl -fsSL https://rayucode.com/desktop | bash
 *
 * The script itself lives in `public/install-desktop.sh` (single source of
 * truth synced with Choeng-Rayu/rayucode-app, also directly downloadable at
 * /install-desktop.sh so users can read it before piping it to a shell). This
 * handler serves it from the extensionless `/desktop` path with a `text/plain`
 * content type.
 *
 * `output: 'standalone'` copies `public/` next to `server.js`, so process.cwd()
 * is the right base in both `next start` and the Docker image.
 */

export const dynamic = 'force-dynamic'

const SCRIPT_PATH = path.join(process.cwd(), 'public', 'install-desktop.sh')

export async function GET(): Promise<Response> {
  let script: string
  try {
    script = await readFile(SCRIPT_PATH, 'utf8')
  } catch (error) {
    console.error('[desktop] could not read public/install-desktop.sh', error)
    // Never return a partial or empty body: a truncated script piped into bash
    // is worse than a failed download.
    return new Response(
      '#!/bin/sh\necho "rayucode: desktop installer temporarily unavailable — try https://rayucode.com/install-desktop.sh" >&2\nexit 1\n',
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
      'content-disposition': 'inline; filename="install-desktop.sh"',
      'cache-control': 'public, max-age=300, must-revalidate',
      'x-content-type-options': 'nosniff',
    },
  })
}
