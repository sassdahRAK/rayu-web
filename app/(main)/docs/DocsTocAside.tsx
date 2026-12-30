'use client'

import { useEffect, useState } from 'react'
import { AlignLeft, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import type { Heading } from './docText'
import CopyPage from './CopyPage'
import DocsToc from './DocsToc'
import s from './docs.module.css'

const PANEL_ID = 'docs-toc-panel'
const STORAGE_KEY = 'rayu-docs-toc'

/** Right-hand rail: the localized "On this page" TOC and its copy button. */
export default function DocsTocAside({
  items,
  content,
  contentKm,
}: {
  items: Heading[]
  content: string
  contentKm?: string
}) {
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
    ? (km ? 'បង្ហាញផ្ទាំង "នៅលើទំព័រនេះ"' : 'Show "On this page" panel')
    : (km ? 'លាក់ផ្ទាំង "នៅលើទំព័រនេះ"' : 'Hide "On this page" panel')

  return (
    <aside
      className={`${s.toc}${collapsed ? ` ${s.tocCollapsed}` : ''}`}
      aria-label={km ? 'នៅលើទំព័រនេះ' : 'On this page'}
      lang={km ? 'km' : undefined}
      data-docs-toc=""
    >
      <div className={s.tocBar}>
        {!collapsed && (
          <span className={s.tocBarLabel}>
            <AlignLeft size={14} strokeWidth={1.75} aria-hidden="true" />
            {km ? 'នៅលើទំព័រនេះ' : 'On this page'}
          </span>
        )}
        <button
          type="button"
          className={s.tocToggle}
          aria-expanded={!collapsed}
          aria-controls={PANEL_ID}
          aria-label={toggleLabel}
          title={toggleLabel}
          data-docs-toc-toggle=""
          onClick={toggle}
        >
          {collapsed
            ? <PanelRightOpen size={16} strokeWidth={1.6} aria-hidden="true" />
            : <PanelRightClose size={16} strokeWidth={1.6} aria-hidden="true" />}
        </button>
      </div>
      <div className={s.tocPanel} id={PANEL_ID} hidden={collapsed}>
        {items.length > 1 && <DocsToc items={items} />}
        {content && (
          <div className={s.tocCopy}>
            <CopyPage markdown={content} markdownKm={contentKm} compact />
          </div>
        )}
      </div>
    </aside>
  )
}
