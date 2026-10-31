import type { Metadata } from 'next'
import Link from 'next/link'
import SupportChatThread from '../components/SupportChatThread'

export const metadata: Metadata = {
  title: 'Ask Rayu — RayuCode support',
  robots: { index: false, follow: true },
}

export default function ChatbotPage() {
  return (
    <div className="c" style={{ maxWidth: 820 }}>
      <div style={{ paddingTop: 40 }}>
        <span className="label">Support</span>
        <h1 className="d-lg" style={{ marginTop: 14 }}>Ask Rayu</h1>
        <p className="lead" style={{ marginTop: 12 }}>
          Answers about installing RayuCode, API keys, providers, models and plans — grounded in the official docs.
        </p>
      </div>

      <div style={{ marginTop: 24 }}>
        <SupportChatThread variant="page" />
      </div>

      <p className="small" style={{ marginTop: 16 }}>
        Prefer to read? Browse the{' '}
        <Link href="/docs" style={{ textDecoration: 'underline' }}>documentation</Link>.
      </p>
    </div>
  )
}
