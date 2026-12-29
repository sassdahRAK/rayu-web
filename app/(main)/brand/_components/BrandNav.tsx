'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRelayLang } from '../../components/relayLang'
import s from './BrandNav.module.css'

const LINKS = [
  { href: '/brand', en: 'Overview', km: 'ទិដ្ឋភាពទូទៅ' },
  { href: '/brand/mascot', en: 'Mascot room', km: 'បន្ទប់ម៉ាស្កូត' },
  { href: '/brand/typography', en: 'Typography', km: 'ពុម្ពអក្សរ' },
]

function normalize(path: string | null) {
  if (!path) return ''
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

export default function BrandNav() {
  const pathname = normalize(usePathname())
  const [lang] = useRelayLang()
  const km = lang === 'km'
  return (
    <nav className={s.nav} aria-label={km ? 'ការណែនាំយីហោ' : 'Brand guide'} lang={km ? 'km' : 'en'}>
      <Link href="/brand" className={s.home}>
        <span className={s.node} aria-hidden="true" />
        <span className={s.homeText}>{km ? 'ការណែនាំយីហោ' : 'Brand guide'}</span>
      </Link>
      <ul className={s.list}>
        {LINKS.map((link) => {
          const current = link.href === '/brand'
            ? pathname === '/brand'
            : pathname === link.href || pathname.startsWith(`${link.href}/`)
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                className={s.link}
                aria-current={current ? 'page' : undefined}
              >
                {km ? link.km : link.en}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
