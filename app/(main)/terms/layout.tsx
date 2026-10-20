import { Metadata } from 'next'
import { LOCAL_PAYMENT_TERMS_URL } from '@/lib/terms'

export const metadata: Metadata = {
  title: 'Local Payment Terms',
  description:
    'RayuCode local payment terms for subscriptions purchased with KHQR and other local payment methods, including activation, manual renewal, credits, receipts, and refunds.',
  openGraph: {
    title: 'Local Payment Terms | RayuCode',
    description:
      'RayuCode local payment terms for subscriptions purchased with KHQR and other local payment methods, including activation, manual renewal, credits, receipts, and refunds.',
    url: LOCAL_PAYMENT_TERMS_URL,
  },
  alternates: {
    canonical: LOCAL_PAYMENT_TERMS_URL,
  },
}

/**
 * `/terms` lives under the public site route group; this layout only adds
 * route metadata so the page itself can stay a plain server component.
 */
export default function TermsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
