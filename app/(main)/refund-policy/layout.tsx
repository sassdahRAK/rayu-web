import { Metadata } from 'next'

const REFUND_POLICY_URL = 'https://rayucode.com/refund-policy'

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy',
  description:
    'RayuCode refund and cancellation policy for plans and credits purchased with KHQR, ABA, or international card checkout — eligibility, how refunds are processed, and how to cancel.',
  openGraph: {
    title: 'Refund & Cancellation Policy | RayuCode',
    description:
      'RayuCode refund and cancellation policy for plans and credits purchased with KHQR, ABA, or international card checkout — eligibility, how refunds are processed, and how to cancel.',
    url: REFUND_POLICY_URL,
  },
  alternates: {
    canonical: REFUND_POLICY_URL,
  },
}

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