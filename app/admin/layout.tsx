import type { Metadata } from 'next'
import './admin.css'

export const metadata: Metadata = {
  title: 'Rayu Admin',
  robots: { index: false, follow: false },
}

/**
 * Chrome-free layout for the admin tree. Everything the browser sees on
 * admin.rayucode.com lives under app/admin — the marketing header/footer
 * belongs to app/(main) only.
 */
export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <div className="admin-root">{children}</div>
}
