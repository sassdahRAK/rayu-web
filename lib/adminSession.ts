// Single source of truth for the admin session: the localStorage key it lives
// under and the "who may open the control room" role check. Shared by the admin
// sign-in page (writer), AdminProvider (reader) and the public sign-in page (it
// also writes the admin session when reached on the admin domain) so the three
// cannot drift and silently bounce a just-signed-in admin back to sign-in.

// The localStorage key the admin session is persisted under.
export const ADMIN_SESSION_KEY = 'rayu_admin_session'

// Only admin and superadmin may open the control room. Anything else — a missing
// role, a plain "user", an unexpected string — fails closed.
export function isAdminRole(role: unknown): boolean {
  return role === 'admin' || role === 'superadmin'
}
