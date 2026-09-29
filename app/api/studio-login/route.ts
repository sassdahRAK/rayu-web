import { auth } from '@/auth'
import { apiUrl } from '@/lib/config'

export const dynamic = 'force-dynamic'

const DEFAULT_REDIRECT_URIS = [
  'https://studio.rayucode.com/auth/callback',
  'rayustudio://auth',
]

function allowedRedirectUris(): Set<string> {
  const configured = process.env.STUDIO_ALLOWED_REDIRECT_URIS
    ?.split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  return new Set(configured?.length ? configured : DEFAULT_REDIRECT_URIS)
}

export async function POST(request: Request) {
  const session = await auth()
  const idToken = session?.idToken
  if (!idToken) {
    return Response.json({ error: 'Sign in to RayuCode before connecting Studio.' }, { status: 401 })
  }

  let body: { state?: unknown; redirectUri?: unknown }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid login request.' }, { status: 400 })
  }

  const state = typeof body.state === 'string' ? body.state : ''
  const redirectUri = typeof body.redirectUri === 'string' ? body.redirectUri : ''
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(state) || !allowedRedirectUris().has(redirectUri)) {
    return Response.json({ error: 'Invalid Studio login request.' }, { status: 400 })
  }

  let exchanged: Response
  try {
    exchanged = await fetch(apiUrl('/studio/exchange'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ state }),
      cache: 'no-store',
    })
  } catch {
    return Response.json({ error: 'Rayu authentication is temporarily unavailable.' }, { status: 503 })
  }

  if (!exchanged.ok) {
    return Response.json({ error: 'Rayu could not authorize this Studio login.' }, { status: 502 })
  }

  let code: string | undefined
  try {
    code = ((await exchanged.json()) as { code?: string }).code
  } catch {
    // Treat malformed backend responses as an upstream failure, never redirect
    // with an empty or partially parsed code.
  }
  if (!code) {
    return Response.json({ error: 'Rayu returned an invalid login response.' }, { status: 502 })
  }

  const destination = new URL(redirectUri)
  destination.searchParams.set('code', code)
  destination.searchParams.set('state', state)

  return Response.json({ redirectUrl: destination.toString() }, { headers: { 'Cache-Control': 'no-store' } })
}
