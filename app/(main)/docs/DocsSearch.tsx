'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { CornerDownLeft, FileText, Hash, Search } from 'lucide-react'
import type { SearchEntry } from './docsNav'
import s from './docs.module.css'

/** Scores an entry against the query: title and heading matches rank above body text. */
function score(e: SearchEntry, terms: string[]): number {
  const title = e.title.toLowerCase()
  const head = (e.heading ?? '').toLowerCase()
  const text = e.text.toLowerCase()
  let total = 0
  for (const t of terms) {
    if (title.startsWith(t)) total += 12
    else if (title.includes(t)) total += 8
    if (head.startsWith(t)) total += 7
    else if (head.includes(t)) total += 5
    if (text.includes(t)) total += 2
    if (!title.includes(t) && !head.includes(t) && !text.includes(t)) return 0
  }
  return e.heading === null ? total + 1 : total
}

function highlight(text: string, terms: string[]) {
  if (!terms.length) return text
  const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'ig')
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))
}

/**
 * Sidebar search field plus a ⌘K / Ctrl+K dialog. Searches page titles, section
 * headings and the first lines under each heading, entirely in the browser.
 */
export default function DocsSearch({ index }: { index: SearchEntry[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)

  const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
  const results = useMemo(() => {
    if (!terms.length) return index.filter((e) => e.heading === null).slice(0, 8)
    return index
      .map((e) => ({ e, n: score(e, terms) }))
      .filter((r) => r.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 12)
      .map((r) => r.e)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- terms derives from q
  }, [index, q])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o) }
      else if (e.key === '/' && !open && !(e.target as HTMLElement)?.closest('input, textarea, [contenteditable]')) { e.preventDefault(); setOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => {
    if (!open) return
    setSel(0)
    const t = setTimeout(() => input.current?.focus(), 10)
    document.body.style.overflow = 'hidden'
    return () => { clearTimeout(t); document.body.style.overflow = '' }
  }, [open])

  useEffect(() => { setSel(0) }, [q])
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  const go = (e: SearchEntry | undefined) => {
    if (!e) return
    setOpen(false)
    setQ('')
    router.push(`/docs/${e.slug}${e.id ? `#${e.id}` : ''}`)
  }

  const onInputKey = (ev: React.KeyboardEvent) => {
    if (ev.key === 'ArrowDown') { ev.preventDefault(); setSel((x) => Math.min(results.length - 1, x + 1)) }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); setSel((x) => Math.max(0, x - 1)) }
    else if (ev.key === 'Enter') { ev.preventDefault(); go(results[sel]) }
    else if (ev.key === 'Escape') { ev.preventDefault(); setOpen(false) }
  }

  return (
    <>
      <button type="button" className={s.searchBtn} onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Search size={15} strokeWidth={1.75} aria-hidden="true" />
        <span>Search docs</span>
        <kbd>⌘K</kbd>
      </button>

      {open && createPortal(
        <div className={s.searchOverlay} onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false) }}>
          <div className={s.searchPanel} role="dialog" aria-modal="true" aria-label="Search documentation">
            <div className={s.searchField}>
              <Search size={17} strokeWidth={1.75} aria-hidden="true" />
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onInputKey}
                placeholder="Search docs: models, /topup, MCP…"
                aria-label="Search documentation"
                aria-controls="docs-search-results"
                aria-activedescendant={results[sel] ? `docs-search-${sel}` : undefined}
                role="combobox"
                aria-expanded="true"
                autoComplete="off"
                spellCheck={false}
              />
              <kbd onClick={() => setOpen(false)}>Esc</kbd>
            </div>
            <ul ref={list} id="docs-search-results" className={s.searchResults} role="listbox">
              {!terms.length && <li className={s.searchHint}>Pages</li>}
              {results.map((e, i) => (
                <li key={`${e.slug}#${e.id ?? ''}`} role="option" aria-selected={i === sel} id={`docs-search-${i}`} data-i={i}>
                  <button type="button" className={s.searchItem} onMouseMove={() => setSel(i)} onClick={() => go(e)}>
                    {e.heading ? <Hash size={15} strokeWidth={1.75} aria-hidden="true" /> : <FileText size={15} strokeWidth={1.75} aria-hidden="true" />}
                    <span className={s.searchText}>
                      <span className={s.searchTitle}>{highlight(e.heading ?? e.title, terms)}</span>
                      <span className={s.searchMeta}>{e.heading ? `${e.group} · ${e.title}` : e.group}</span>
                      {terms.length > 0 && e.text && <span className={s.searchSnippet}>{highlight(e.text, terms)}</span>}
                    </span>
                    {i === sel && <CornerDownLeft size={14} strokeWidth={1.75} className={s.searchEnter} aria-hidden="true" />}
                  </button>
                </li>
              ))}
              {terms.length > 0 && results.length === 0 && (
                <li className={s.searchEmpty}>No results for “{q}”. Try a command like <code>/model</code> or a word like “credits”.</li>
              )}
            </ul>
            <div className={s.searchFoot}>
              <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
              <span><kbd>↵</kbd> to open</span>
              <span><kbd>Esc</kbd> to close</span>
            </div>
          </div>
        </div>,
        // Portal into the .rs root so tokens apply but no page stacking context can cover it.
        document.querySelector('.rs') ?? document.body,
      )}
    </>
  )
}
