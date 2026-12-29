'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import type { NavGroup } from './docsNav'
import DocsNavList from './DocsNavList'
import { DocsSearchTrigger } from './DocsSearch'
import SidebarFocus from './SidebarFocus'
import s from './docs.module.css'

const PANEL_ID = 'docs-sidebar-panel'
const STORAGE_KEY = 'rayu-docs-sidebar'

/** Left docs sidebar: navigation, install CTA and a desktop collapse control, localized. */
export default function DocsSidebar({ nav, activeSlug }: { nav: NavGroup[]; activeSlug: string }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [collapsed, setCollapsed] = useState(false)

  // Read after mount so the server-rendered markup and the first client render agree.
  useEffect(() => {
    const read = () => {
      try {
        setCollapsed(localStorage.getItem(STORAGE_KEY) === 'collapsed')
      } catch { /* storage unavailable */ }
    }
    read()
    const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY) read() }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const toggle = () => {
    const next = !collapsed
    setCollapsed(next)
    try { localStorage.setItem(STORAGE_KEY, next ? 'collapsed' : 'open') } catch { /* storage unavailable */ }
  }

  const toggleLabel = collapsed
    ? (km ? 'បង្ហាញរបារចំហៀងឯកសារ' : 'Show docs sidebar')
    : (km ? 'លាក់របារចំហៀងឯកសារ' : 'Hide docs sidebar')

  return (
    <aside
      className={`${s.sidebar}${collapsed ? ` ${s.sidebarCollapsed}` : ''}`}
      aria-label={km ? 'ឯកសារ' : 'Documentation'}
      lang={km ? 'km' : undefined}
    >
      <div className={s.sideHead}>
        <DocsSearchTrigger />
        <button
          type="button"
          className={s.sideToggle}
          aria-expanded={!collapsed}
          aria-controls={PANEL_ID}
          aria-label={toggleLabel}
          title={toggleLabel}
          data-docs-sidebar-toggle=""
          onClick={toggle}
        >
          {collapsed
            ? <ChevronRight size={16} strokeWidth={1.6} aria-hidden="true" />
            : <ChevronLeft size={16} strokeWidth={1.6} aria-hidden="true" />}
        </button>
      </div>
      <div className={s.sideContent} id={PANEL_ID} hidden={collapsed}>
        <nav className={s.sideNav} aria-label={km ? 'ទំព័រឯកសារ' : 'Docs pages'} data-docs-sidenav>
          <DocsNavList nav={nav} activeSlug={activeSlug} />
        </nav>
        {!collapsed && <SidebarFocus slug={activeSlug} />}
        <div className={s.sideFoot}>
          <Link href="/download" className={`${s.btnPrimary} ${s.sideCta}`}>
            {km ? 'ដំឡើង Rayu' : 'Install Rayu'}
          </Link>
        </div>
      </div>
    </aside>
  )
}
