import Link from 'next/link'
import SiteNav from './(main)/components/SiteNav'
import NotFoundPanel from './(main)/components/NotFoundPanel'
import LocalText from './(main)/components/LocalText'
import { Providers } from './providers'
import './(main)/_site/site.css'

/**
 * Public 404 for unmatched URLs (and the proxy's no-store rewrite of `/admin`
 * on the public host). Uses the same shared SiteNav header as every other
 * public route, then the shared NotFoundPanel and a footer that routes to
 * Docs, Download, FAQ and the rest of the live pages. The root not-found is
 * outside the (main) layout, so it mounts its own SessionProvider for the
 * header's account menu.
 */

const FOOT_LINKS = [
  { href: '/docs', label: 'Docs', labelKm: 'ឯកសារ' },
  { href: '/download', label: 'Install', labelKm: 'ដំឡើង' },
  { href: '/faq', label: 'Questions and answers', labelKm: 'សំណួរ និងចម្លើយ' },
  { href: '/changelog', label: 'Changelog', labelKm: 'បញ្ជីផ្លាស់ប្តូរ' },
  { href: '/models', label: 'Models', labelKm: 'ម៉ូដែល' },
  { href: '/plans', label: 'Plans', labelKm: 'កញ្ចប់តម្លៃ' },
  { href: '/about', label: 'About Rayu Code', labelKm: 'អំពី Rayu Code' },
  { href: '/brand', label: 'Brand', labelKm: 'យីហោ' },
  { href: '/terms', label: 'Terms', labelKm: 'លក្ខខណ្ឌ' },
  { href: '/privacy', label: 'Privacy', labelKm: 'ឯកជនភាព' },
]

export default function NotFound() {
  return (
    <div className="rs">
      <a className="skip" href="#main">
        <LocalText en="Skip to content" km="រំលងទៅមាតិកា" />
      </a>
      <Providers>
        <SiteNav />
      </Providers>

      <main id="main" tabIndex={-1} className="rs-main flush">
        <NotFoundPanel />
      </main>

      <footer className="nf-footer">
        <div className="c">
          <div className="legal">
            <span>
              <LocalText
                en={`© ${new Date().getFullYear()} Rayu Code · Made in Cambodia`}
                km={`© ${new Date().getFullYear()} Rayu Code · ផលិតនៅកម្ពុជា`}
              />
            </span>
            <span>
              <LocalText
                en="Typefaces: Kantumruy Pro · Rayu Khmer (SIL OFL 1.1) · Rayu Custom Color"
                km="ពុម្ពអក្សរ៖ Kantumruy Pro · Rayu Khmer (SIL OFL 1.1) · Rayu Custom Color"
              />
            </span>
          </div>
          <nav className="nf-links" aria-labelledby="nf-site-links">
            <span
              id="nf-site-links"
              style={{
                position: 'absolute',
                width: 1,
                height: 1,
                padding: 0,
                margin: -1,
                overflow: 'hidden',
                clip: 'rect(0 0 0 0)',
                whiteSpace: 'nowrap',
                border: 0,
              }}
            >
              <LocalText en="Site links" km="តំណគេហទំព័រ" />
            </span>
            {FOOT_LINKS.map((l) => (
              <Link key={l.href} href={l.href}>
                <LocalText en={l.label} km={l.labelKm} />
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  )
}
