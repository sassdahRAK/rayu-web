import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata({
  title: 'Privacy policy',
  description:
    'How RayuCode collects, uses, and protects your information — account data, payment records processed by our payment providers, usage data, and your rights.',
  path: '/privacy',
})

/**
 * `/privacy` lives under the public site route group; this layout only adds
 * route metadata so the page itself can stay a plain server component — the
 * same arrangement as /terms.
 */
export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}