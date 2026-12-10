import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'

const GOOGLE_REFRESH_TIMEOUT_MS = 8_000
const GOOGLE_REFRESH_SKEW_MS = 120_000
const GOOGLE_EXPIRED_SKEW_MS = 15_000
const GOOGLE_TRANSIENT_STATUSES = new Set([429, 500, 502, 503, 504])

async function refreshGoogleIdToken(
  refreshToken: string,
): Promise<{ idToken: string; expiresAt: number; refreshToken?: string } | null> {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), GOOGLE_REFRESH_TIMEOUT_MS)
    timer.unref?.()
    try {
      const res = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID ?? '',
          client_secret: process.env.GOOGLE_CLIENT_SECRET ?? '',
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }),
        signal: controller.signal,
      })
      if (!res.ok) {
        if (GOOGLE_TRANSIENT_STATUSES.has(res.status) && attempt < 2) {
          await new Promise((r) => setTimeout(r, 300))
          continue
        }
        return null
      }
      const data = (await res.json()) as {
        id_token?: string
        expires_in?: number
        refresh_token?: string
      }
      if (!data.id_token) return null
      return {
        idToken: data.id_token,
        expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
        ...(data.refresh_token ? { refreshToken: data.refresh_token } : {}),
      }
    } catch {
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 300))
        continue
      }
      return null
    } finally {
      clearTimeout(timer)
    }
  }
  return null
}

export const {
  handlers: { GET, POST },
  auth,
  signIn,
  signOut,
} = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile) {
        ;(token as any).idToken = (account as any).id_token
        ;(token as any).refreshToken = (account as any).refresh_token
        ;(token as any).tokenExpiresAt =
          ((account as any).expires_at ?? Math.floor(Date.now() / 1000) + 3600) * 1000
        ;(token as any).provider = account.provider
        ;(token as any).providerAccountId = account.providerAccountId
        ;(token as any).tokenError = undefined
        token.picture = (profile as any).image ?? (profile as any).picture ?? token.picture
      }
      const expiresAt = (token as any).tokenExpiresAt as number | undefined
      const refreshToken = (token as any).refreshToken as string | undefined
      if (expiresAt && Date.now() > expiresAt - GOOGLE_REFRESH_SKEW_MS) {
        const refreshed = refreshToken ? await refreshGoogleIdToken(refreshToken) : null
        if (refreshed) {
          ;(token as any).idToken = refreshed.idToken
          ;(token as any).tokenExpiresAt = refreshed.expiresAt
          ;(token as any).tokenError = undefined
          if (refreshed.refreshToken) {
            ;(token as any).refreshToken = refreshed.refreshToken
          }
        } else if (Date.now() >= expiresAt - GOOGLE_EXPIRED_SKEW_MS) {
          // Never hand out a guaranteed-expired Google ID token; signal clients
          // to re-authenticate cleanly instead of failing with HTTP 401.
          ;(token as any).idToken = undefined
          ;(token as any).tokenError = 'RefreshTokenError'
        }
      }
      return token
    },
    async session({ session, token }) {
      if ((token as any).idToken) {
        session.idToken = (token as any).idToken as string
      } else {
        session.idToken = undefined
      }
      if ((token as any).tokenError) {
        session.tokenError = (token as any).tokenError as 'RefreshTokenError'
      }
      if ((token as any).provider) {
        session.provider = (token as any).provider as string
      }
      if ((token as any).providerAccountId) {
        session.providerAccountId = (token as any).providerAccountId as string
      }
      return session
    },
  },
  pages: {
    signIn: '/sign-in',
  },
  trustHost: true,
})
