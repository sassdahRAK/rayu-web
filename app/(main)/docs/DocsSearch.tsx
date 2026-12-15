'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, ChevronRight, CornerDownLeft, Hash, Loader2, Search } from 'lucide-react'
import { docIconName, docRank, type SearchEntry } from './docsNav'
import { ICONS } from './docIcons'
import s from './docs.module.css'

/**
 * Dynamic search index endpoint built on demand from the cached GitHub docs
 * snapshot (`lib/docsSource.ts`), keeping ~90KB of JSON out of every page's
 * RSC payload while serving live `RayuCode-Docs` content.
 */
const SEARCH_INDEX_URL = '/api/docs-search'

/**
 * One request per session, shared by every mount. Module scope on purpose: it
 * outlives a component (the docs shell re-renders across navigations) and a
 * rejected promise clears itself so a retry is a real retry.
 */
let pending: Promise<SearchEntry[]> | null = null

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
 *
 * The index is fetched on first use (open, focus, ⌘K) rather than shipped with
 * the page; it is cached in a module-level promise so every mount on the site
 * shares one request. A failed fetch leaves search telling the user it is
 * unavailable — deliberately not an error surface, since search is an extra.
 */
export default function DocsSearch() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [index, setIndex] = useState<SearchEntry[] | null>(null)
  const [indexFailed, setIndexFailed] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)

  const readyIndex = index ?? []
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
  const results = useMemo(() => {
    if (!terms.length) return readyIndex.filter((e) => e.heading === null).sort((a, b) => docRank(a.slug) - docRank(b.slug))
    return readyIndex
      .map((e) => ({ e, n: score(e, terms) }))
      .filter((r) => r.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 12)
      .map((r) => r.e)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- terms derives from q
  }, [readyIndex, q])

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
    // First interaction is the trigger: the fetch starts with the dialog opening.
    // It lives here rather than in a `loadIndex` helper so the effect owns its own
    // deps — a helper closing over `index` would either go stale or force this
    // effect to re-run (and re-focus the input) every time the index settles.
    if (!pending) {
      pending = fetch(SEARCH_INDEX_URL, { cache: 'force-cache' })
        .then((res) => (res.ok ? (res.json() as Promise<SearchEntry[]>) : Promise.reject(new Error(String(res.status)))))
        .then((rows) => (Array.isArray(rows) ? rows : []))
        .catch(() => { pending = null; throw new Error('index unavailable') })
    }
    // `cancelled` guards the dialog being closed before the payload lands. A
    // settled promise resolving to an identical `rows` array is a no-op for React.
    let cancelled = false
    pending.then(
      (rows) => { if (!cancelled) setIndex(rows) },
      () => { if (!cancelled) setIndexFailed(true) },
    )
    setSel(0)
    const t = setTimeout(() => input.current?.focus(), 10)
    document.body.style.overflow = 'hidden'
    return () => { cancelled = true; clearTimeout(t); document.body.style.overflow = '' }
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
              <Search size={18} strokeWidth={1.75} aria-hidden="true" />
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onInputKey}
                placeholder="Search the docs"
                aria-label="Search documentation"
                aria-controls="docs-search-results"
                aria-activedescendant={results[sel] ? `docs-search-${sel}` : undefined}
                role="combobox"
                aria-expanded="true"
                autoComplete="off"
                spellCheck={false}
              />
              <button type="button" className={s.searchEsc} onClick={() => setOpen(false)} aria-label="Close search">Esc</button>
            </div>
            <ul ref={list} id="docs-search-results" className={s.searchResults} role="listbox">
              {indexFailed && (
                <li className={s.searchEmpty}>
                  <Search size={20} strokeWidth={1.5} aria-hidden="true" />
                  <b>Search is unavailable</b>
                  <span>The index could not be loaded. Browsing the sidebar still works.</span>
                </li>
              )}
              {!indexFailed && !index && (
                <li className={s.searchEmpty}>
                  <Loader2 size={20} strokeWidth={1.5} className="animate-spin" aria-hidden="true" />
                  <b>Loading search…</b>
                  <span>The docs index loads the first time you search.</span>
                </li>
              )}
              {results.map((e, i) => {
                const Icon = ICONS[docIconName(e.slug)]
                const newGroup = !terms.length && (i === 0 || results[i - 1].group !== e.group)
                return (
                  <li key={`${e.slug}#${e.id ?? ''}`} role="presentation">
                    {newGroup && <div className={s.searchGroup} role="presentation">{e.group}</div>}
                    {terms.length > 0 && i === 0 && <div className={s.searchGroup} role="presentation">{results.length} {results.length === 1 ? 'result' : 'results'}</div>}
                    <button
                      type="button"
                      role="option"
                      aria-selected={i === sel}
                      id={`docs-search-${i}`}
                      data-i={i}
                      className={s.searchItem}
                      onMouseMove={() => setSel(i)}
                      onClick={() => go(e)}
                    >
                      <span className={s.searchIcon}>
                        <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
                        {e.heading && <span className={s.searchHash}><Hash size={9} strokeWidth={2.4} aria-hidden="true" /></span>}
                      </span>
                      <span className={s.searchText}>
                        {e.heading ? (
                          <>
                            <span className={s.searchCrumb}>{e.title}<ChevronRight size={12} strokeWidth={1.75} aria-hidden="true" /></span>
                            <span className={s.searchTitle}>{highlight(e.heading, terms)}</span>
                          </>
                        ) : (
                          <span className={s.searchTitle}>{highlight(e.title, terms)}</span>
                        )}
                        {terms.length > 0 && e.text && <span className={s.searchSnippet}>{highlight(e.text, terms)}</span>}
                      </span>
                      <CornerDownLeft size={14} strokeWidth={1.75} className={s.searchEnter} aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
              {terms.length > 0 && results.length === 0 && (
                <li className={s.searchEmpty}>
                  <Search size={20} strokeWidth={1.5} aria-hidden="true" />
                  <b>No results for “{q}”</b>
                  <span>Try a command like <code>/model</code> or a word like “credits”.</span>
                </li>
              )}
            </ul>
            <div className={s.searchFoot}>
              <span><kbd><ArrowUp size={11} strokeWidth={2} aria-label="Up" /></kbd><kbd><ArrowDown size={11} strokeWidth={2} aria-label="Down" /></kbd>Move</span>
              <span><kbd><CornerDownLeft size={11} strokeWidth={2} aria-label="Enter" /></kbd>Open</span>
              <span className={s.searchBrand}>Rayu Code docs</span>
            </div>
          </div>
        </div>,
        // Portal into the .rs root so tokens apply but no page stacking context can cover it.
        document.querySelector('.rs') ?? document.body,
      )}
    </>
  )
}
