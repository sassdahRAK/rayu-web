import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'

async function refreshGoogleIdToken(
  refreshToken: string,
): Promise<{ idToken: string; expiresAt: number } | null> {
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
    })
    if (!res.ok) return null
    const data = (await res.json()) as {
      id_token?: string
      expires_in?: number
      refresh_token?: string
    }
    if (!data.id_token) return null
    return {
      idToken: data.id_token,
      expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    }
  } catch {
    return null
  }
}

export const {
  handlers: { GET, POST },
  auth: authAdmin,
  signIn: adminSignIn,
  signOut: adminSignOut,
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
  cookies: {
    sessionToken: {
      name: 'admin-auth__session-token',
      options: { httpOnly: true, sameSite: 'lax', path: '/', secure: true },
    },
    callbackUrl: { name: 'admin-auth__callback-url' },
    csrfToken: { name: 'admin-auth__csrf-token' },
  },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile) {
        ;(token as any).idToken = (account as any).id_token
        ;(token as any).refreshToken = (account as any).refresh_token
        ;(token as any).tokenExpiresAt =
          ((account as any).expires_at ?? Math.floor(Date.now() / 1000) + 3600) * 1000
        ;(token as any).provider = account.provider
        ;(token as any).providerAccountId = account.providerAccountId
        token.picture = (profile as any).image ?? (profile as any).picture ?? token.picture
      }
      const expiresAt = (token as any).tokenExpiresAt as number | undefined
      const refreshToken = (token as any).refreshToken as string | undefined
      if (expiresAt && refreshToken && Date.now() > expiresAt - 60_000) {
        const refreshed = await refreshGoogleIdToken(refreshToken)
        if (refreshed) {
          ;(token as any).idToken = refreshed.idToken
          ;(token as any).tokenExpiresAt = refreshed.expiresAt
        }
      }
      return token
    },
    async session({ session, token }) {
      if ((token as any).idToken) {
        session.idToken = (token as any).idToken as string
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
