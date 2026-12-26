import { pageMetadata } from '@/lib/pageMetadata'
import { LOCAL_PAYMENT_TERMS_PATH } from '@/lib/terms'

export const metadata = pageMetadata({
  title: 'Local payment terms',
  description:
    'RayuCode local payment terms for subscriptions purchased with KHQR and other local payment methods, including activation, manual renewal, credits, receipts, and refunds.',
  path: LOCAL_PAYMENT_TERMS_PATH,
})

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
