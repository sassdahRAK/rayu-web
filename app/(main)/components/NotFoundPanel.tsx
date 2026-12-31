'use client'

import Link from 'next/link'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { ArrowLeft, BookOpen, ChevronRight, Cpu, Download, Layers } from 'lucide-react'
import AuroraField from '../_home/AuroraField'
import LocalText from './LocalText'
import s from './NotFoundPanel.module.css'

/**
 * The public 404 panel. Rendered twice:
 *  - by app/not-found.tsx for unmatched URLs (wrapped in a minimal server shell
 *    with the header and footer links), and
 *  - by app/(main)/not-found.tsx for `notFound()` calls inside the (main)
 *    group, where SiteChrome already supplies the pill header and footer.
 *
 * A calm Blue Aurora stage: the shared AuroraField paints the backdrop, the
 * headline and actions enter once, and pointer motion drives the CTA's
 * cursor-following highlight and each destination row's spotlight. Every
 * motion is skipped under prefers-reduced-motion (centre fallback stays) and
 * the copy is plain text, so nothing depends on the effect to be readable.
 */

const DESTINATIONS = [
  { href: '/docs', Icon: BookOpen, en: 'Read the docs', km: 'អានឯកសារ' },
  { href: '/plans', Icon: Layers, en: 'Plans', km: 'កញ្ចប់តម្លៃ' },
  { href: '/models', Icon: Cpu, en: 'Models and rates', km: 'ម៉ូដែល និងអត្រា' },
  { href: '/download', Icon: Download, en: 'Install Rayu', km: 'ដំឡើង Rayu' },
] as const

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Write pointer-relative CSS vars (--cta-x/y or --spot-x/y) for the highlight. */
function trackPointer(
  event: ReactPointerEvent<HTMLAnchorElement>,
  xVar: string,
  yVar: string,
) {
  if (event.pointerType === 'touch' || prefersReducedMotion()) return
  const el = event.currentTarget
  const rect = el.getBoundingClientRect()
  el.style.setProperty(xVar, `${(event.clientX - rect.left).toFixed(1)}px`)
  el.style.setProperty(yVar, `${(event.clientY - rect.top).toFixed(1)}px`)
}

export default function NotFoundPanel() {
  return (
    <section className={s.panel} aria-labelledby="nf-title">
      <AuroraField variant="section" intensity={0.5} />
      <div className={s.inner}>
        <div className={s.copy}>
          <p className={s.code}>
            <LocalText en="404 · Off the trace" km="404 · វង្វេងដាន" />
          </p>
          <h1 id="nf-title" className={s.title}>
            <LocalText
              en={
                <>
                  This page isn&apos;t on the <span className={`brand-word ${s.brandWord}`}>relay</span>.
                </>
              }
              km={
                <>
                  ទំព័រនេះមិនមាននៅលើ <span className={`brand-word ${s.brandWord}`}>បណ្តាញបញ្ជូន</span> ទេ។
                </>
              }
            />
          </h1>
          <p className={s.lead}>
            <LocalText
              en="The address may have moved, or it never existed. Start from the documentation, install Rayu, or check the questions people ask most."
              km="អាសយដ្ឋានអាចត្រូវបានផ្លាស់ប្តូរ ឬមិនធ្លាប់មាន។ ចាប់ផ្តើមពីឯកសារ ដំឡើង Rayu ឬមើលសំណួរដែលមនុស្សសួរច្រើនបំផុត។"
            />
          </p>
          <div className={s.actions}>
            <Link
              className={s.cta}
              href="/"
              onPointerMove={(event) => trackPointer(event, '--cta-x', '--cta-y')}
            >
              <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
              <span>
                <LocalText en="Back to home" km="ត្រឡប់ទៅទំព័រដើម" />
              </span>
            </Link>
          </div>
        </div>

        <nav className={s.dest} aria-labelledby="nf-helpful-pages">
          <p id="nf-helpful-pages" className={s.destTitle}>
            <LocalText en="Helpful pages" km="ទំព័រមានប្រយោជន៍" />
          </p>
          <ul className={s.destList}>
            {DESTINATIONS.map(({ href, Icon, en, km }) => (
              <li key={href}>
                <Link
                  className={s.destLink}
                  href={href}
                  onPointerMove={(event) => trackPointer(event, '--spot-x', '--spot-y')}
                >
                  <Icon className={s.destIcon} size={18} strokeWidth={2} aria-hidden="true" />
                  <span className={s.destLabel}>
                    <LocalText en={en} km={km} />
                  </span>
                  <ChevronRight
                    className={s.destArrow}
                    size={16}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  )
}
