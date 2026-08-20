'use client'

// The AdminShell (rendered by the root layout) already handles the full
// unauthenticated state — it shows the login form whenever there is no valid
// admin session. This page exists solely so that NextAuth's signIn redirect
// (pages: { signIn: '/sign-in' }) and the middleware's redirect both resolve
// to a real route instead of a 404.
export default function SignInPage() {
  return null
}
