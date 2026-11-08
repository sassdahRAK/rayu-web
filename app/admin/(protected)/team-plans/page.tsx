import { redirect } from 'next/navigation'

/**
 * Team tiers are no longer a separate catalogue: they are the upper rungs of
 * the one plan ladder, and the unified editor at /admin/plans carries their
 * seat credits and benefits too. Keep this URL as a redirect so bookmarks and
 * any old admin links still land on the editor.
 */
export default function TeamPlansPage() {
  redirect('/admin/plans')
}
