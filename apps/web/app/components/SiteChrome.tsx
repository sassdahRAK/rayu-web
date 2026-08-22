import Link from 'next/link'
import Image from 'next/image'
import GithubStars from './GithubStars'
import NavAuth from './NavAuth'

/**
 * Marketing site header + footer, wrapped around every page.
 */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="site">
      <header className="nav">
        <Link href="/" className="nav-logo flex items-center">
          <Image
            src="/rayucode-logo.png"
            alt="RAYU Code"
            width={80}
            height={80}
            className="w-20 h-20 rounded-xl"
            priority
          />
        </Link>
        <ul className="nav-links ml-10 mr-auto">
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
      <footer className="border-t border-[var(--border)] py-8 mt-16 text-center">
        <Image
          src="/rayucode-logo.png"
          alt="RAYU Code"
          width={64}
          height={64}
          className="mb-3"
        />
        <p className="opacity-60 text-[0.9rem]">
          &copy; 2026 RAYU &middot; Open source under MIT License
        </p>
      </footer>
    </div>
  )
}
