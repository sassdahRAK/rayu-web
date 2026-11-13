import { Metadata } from 'next'

const PRIVACY_URL = 'https://rayucode.com/privacy'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How RayuCode collects, uses, and protects your information — account data, payment records processed by our payment providers, usage data, and your rights.',
  openGraph: {
    title: 'Privacy Policy | RayuCode',
    description:
      'How RayuCode collects, uses, and protects your information — account data, payment records processed by our payment providers, usage data, and your rights.',
    url: PRIVACY_URL,
  },
  alternates: {
    canonical: PRIVACY_URL,
  },
}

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