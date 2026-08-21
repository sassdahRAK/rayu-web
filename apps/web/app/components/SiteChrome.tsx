'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import GithubStars from './GithubStars'
import NavAuth from './NavAuth'

/**
 * Marketing site header + footer. Hidden on the admin domain where
 * AdminShell provides its own chrome.
 *
 * A blocking <script> in layout.tsx sets `document.body.dataset.admin = '1'`
 * before React hydrates. We read it in a useState initializer so the first
 * client render matches the DOM React sees — no hydration mismatch.
 */
function getIsAdmin(): boolean {
  if (typeof document === 'undefined') return false
  return document.body?.dataset?.admin === '1'
}

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const [isAdmin] = useState(getIsAdmin)

  // On admin domain: render children only, no marketing chrome
  if (isAdmin) {
    return <>{children}</>
  }

  return (
    <div className="site">
      <header className="nav">
        <Link href="/" className="nav-logo" style={{ display: 'flex', alignItems: 'center' }}>
          <Image
            src="/rayucode-logo.png"
            alt="RAYU Code"
            width={80}
            height={80}
            style={{ width: '80px', height: '80px', borderRadius: '12px' }}
            priority
          />
        </Link>
        <ul className="nav-links" style={{ marginLeft: '2.5rem', marginRight: 'auto' }}>
          <li><Link href="/plans">Plans</Link></li>
          <li><Link href="/docs">Docs</Link></li>
          <li><Link href="/changelog">Changelog</Link></li>
        </ul>
        <div className="nav-actions">
          <GithubStars />
          <NavAuth />
        </div>
      </header>
      {children}
      <footer style={{
        borderTop: '1px solid var(--border)',
        padding: '2rem 0',
        marginTop: '4rem',
        textAlign: 'center'
      }}>
        <Image
          src="/rayucode-logo.png"
          alt="RAYU Code"
          width={64}
          height={64}
          style={{ marginBottom: '0.75rem' }}
        />
        <p style={{ opacity: 0.6, fontSize: '0.9rem' }}>
          &copy; 2026 RAYU &middot; Open source under MIT License
        </p>
      </footer>
    </div>
  )
}
