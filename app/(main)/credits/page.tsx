import { redirect } from 'next/navigation'

// The credits view now lives in the signed-in console at /dashboard/credits.
export default function CreditsPage() {
  redirect('/dashboard/credits')
}
