import Link from 'next/link'
import LocalText from './LocalText'

/**
 * The public 404 panel. Rendered twice:
 *  - by app/not-found.tsx for unmatched URLs (wrapped in a minimal server shell
 *    with the header and footer links), and
 *  - by app/(main)/not-found.tsx for `notFound()` calls inside the (main)
 *    group, where SiteChrome already supplies the pill header and footer.
 *
 * Kept as a Server Component with plain links: the root not-found file is sent
 * with every route, so it carries no client JavaScript of its own.
 */
export default function NotFoundPanel() {
  return (
    <section className="nf" aria-labelledby="nf-title">
      <div className="c">
        <div className="nf-inner">
          <p className="nf-code">
            <LocalText en="404 · Off the trace" km="404 · វង្វេងដាន" />
          </p>
          <h1 id="nf-title">
            <LocalText
              en={<>This page isn&apos;t on the <span className="brand-word">relay</span>.</>}
              km={<>ទំព័រនេះមិនមាននៅលើ <span className="brand-word">បណ្តាញបញ្ជូន</span> ទេ។</>}
            />
          </h1>
          <p className="nf-lead">
            <LocalText
              en="The address may have moved, or it never existed. Start from the documentation, install Rayu, or check the questions people ask most."
              km="អាសយដ្ឋានអាចត្រូវបានផ្លាស់ប្តូរ ឬមិនធ្លាប់មាន។ ចាប់ផ្តើមពីឯកសារ ដំឡើង Rayu ឬមើលសំណួរដែលមនុស្សសួរច្រើនបំផុត។"
            />
          </p>
          <div className="nf-actions">
            <Link className="hbtn hbtn-primary" href="/download">
              <LocalText en="Install Rayu" km="ដំឡើង Rayu" />
            </Link>
            <Link className="hbtn hbtn-white" href="/docs">
              <LocalText en="Read the docs" km="អានឯកសារ" />
            </Link>
            <Link className="hbtn hbtn-text" href="/">
              <LocalText en="Back to home" km="ត្រឡប់ទៅទំព័រដើម" />
            </Link>
          </div>
          <nav className="nf-links" aria-labelledby="nf-helpful-pages">
            <span
              id="nf-helpful-pages"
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
              <LocalText en="Helpful pages" km="ទំព័រមានប្រយោជន៍" />
            </span>
            <Link href="/faq">
              <LocalText en="Questions and answers" km="សំណួរ និងចម្លើយ" />
            </Link>
            <Link href="/models">
              <LocalText en="Models and rates" km="ម៉ូដែល និងអត្រា" />
            </Link>
            <Link href="/plans">
              <LocalText en="Plans" km="កញ្ចប់តម្លៃ" />
            </Link>
            <Link href="/changelog">
              <LocalText en="Changelog" km="បញ្ជីផ្លាស់ប្តូរ" />
            </Link>
          </nav>
        </div>
      </div>
    </section>
  )
}
