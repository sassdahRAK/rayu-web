import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata({
  title: 'Refund and cancellation policy',
  description:
    'RayuCode refund and cancellation policy for plans and credits purchased with KHQR, ABA, or international card checkout — eligibility, how refunds are processed, and how to cancel.',
  path: '/refund-policy',
})

/**
 * `/refund-policy` lives under the public site route group; this layout only
 * adds route metadata so the page itself can stay a plain server component —
 * the same arrangement as /terms.
 */
export default function RefundPolicyLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}