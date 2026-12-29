'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, ChevronRight, CornerDownLeft, Hash, Loader2, Search } from 'lucide-react'
import { useRelayLang, type RelayLang } from '../components/relayLang'
import { docIconName, type SearchEntry } from './docsNav'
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
const pendingByLang: Partial<Record<RelayLang, Promise<SearchEntry[]>>> = {}

/**
 * The single DocsSearch mounted in the docs toolbar owns the dialog, focus and
 * keyboard listeners. Sidebar and 404 triggers only ask it to open through this
 * window event, so there is never a second dialog or listener set.
 */
const OPEN_EVENT = 'rayu-docs-search-open'
function openDocsSearch() {
  window.dispatchEvent(new Event(OPEN_EVENT))
}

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

function SearchButton({ onClick }: { onClick: () => void }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const label = km ? 'ស្វែងរកឯកសារ' : 'Search docs'
  return (
    <button
      type="button"
      className={s.searchBtn}
      onClick={onClick}
      aria-label={label}
      aria-haspopup="dialog"
      lang={km ? 'km' : undefined}
    >
      <Search size={15} strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
      <kbd>⌘K</kbd>
    </button>
  )
}

/** Sidebar and 404 trigger for the dialog owned by the toolbar DocsSearch. */
export function DocsSearchTrigger() {
  return <SearchButton onClick={openDocsSearch} />
}

/**
 * Search field plus a ⌘K / Ctrl+K dialog. Searches page titles, section
 * headings and the first lines under each heading, entirely in the browser.
 *
 * The index is fetched on first use (open, focus, ⌘K) rather than shipped with
 * the page; it is cached in a module-level promise so every mount on the site
 * shares one request. A failed fetch leaves search telling the user it is
 * unavailable — deliberately not an error surface, since search is an extra.
 */
export default function DocsSearch({ fallbackIndex }: { fallbackIndex?: SearchEntry[] }) {
  const router = useRouter()
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [indexByLang, setIndexByLang] = useState<Partial<Record<RelayLang, SearchEntry[]>>>({})
  const [failedLang, setFailedLang] = useState<RelayLang | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_EVENT, onOpen)
  }, [])

  const index = indexByLang[lang] ?? null
  const indexFailed = failedLang === lang
  const readyIndex = index ?? []
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
  const results = useMemo(() => {
    if (!terms.length) return readyIndex.filter((e) => e.heading === null)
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
    const existing = pendingByLang[lang]
    const request = existing ?? (pendingByLang[lang] = (() => {
      const url = lang === 'km' ? `${SEARCH_INDEX_URL}?lang=km` : SEARCH_INDEX_URL
      return fetch(url, { cache: 'default' })
        .then((res) => (res.ok ? (res.json() as Promise<SearchEntry[]>) : Promise.reject(new Error(String(res.status)))))
        .then((rows) => (Array.isArray(rows) ? rows : []))
        .catch(() => { delete pendingByLang[lang]; throw new Error('index unavailable') })
    })())
    // `cancelled` guards the dialog being closed before the payload lands. A
    // settled promise resolving to an identical `rows` array is a no-op for React.
    let cancelled = false
    setFailedLang((current) => (current === lang ? null : current))
    request.then(
      (rows) => {
        if (cancelled) return
        setIndexByLang((prev) => ({ ...prev, [lang]: rows }))
        setFailedLang((current) => (current === lang ? null : current))
      },
      () => {
        if (cancelled) return
        // When the live index endpoint is down, the bundled mirror still
        // answers searches; only show the unavailable state if it is absent.
        if (lang === 'en' && fallbackIndex && fallbackIndex.length > 0) {
          setIndexByLang((prev) => ({ ...prev, en: fallbackIndex }))
        } else {
          setFailedLang(lang)
        }
      },
    )
    setSel(0)
    const t = setTimeout(() => input.current?.focus(), 10)
    document.body.style.overflow = 'hidden'
    return () => { cancelled = true; clearTimeout(t); document.body.style.overflow = '' }
  }, [open, fallbackIndex, lang])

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

  const browseChapters = () => {
    setOpen(false)
    setQ('')
    const chapters = document.querySelector<HTMLElement>('[data-docs-chapters]')
    if (chapters) {
      requestAnimationFrame(() => {
        chapters.scrollIntoView({
          block: 'start',
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        })
      })
    } else {
      router.push('/docs#get-started')
    }
  }

  const onInputKey = (ev: React.KeyboardEvent) => {
    if (ev.key === 'ArrowDown') { ev.preventDefault(); setSel((x) => Math.min(results.length - 1, x + 1)) }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); setSel((x) => Math.max(0, x - 1)) }
    else if (ev.key === 'Enter') { ev.preventDefault(); go(results[sel]) }
    else if (ev.key === 'Escape') { ev.preventDefault(); setOpen(false) }
  }

  return (
    <>
      <SearchButton onClick={() => setOpen(true)} />

      {open && createPortal(
        <div className={s.searchOverlay} onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false) }}>
          <div
            className={s.searchPanel}
            role="dialog"
            aria-modal="true"
            aria-label={km ? 'ស្វែងរកឯកសារ' : 'Search documentation'}
            lang={km ? 'km' : undefined}
          >
            <div className={s.searchField}>
              <Search size={18} strokeWidth={1.75} aria-hidden="true" />
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onInputKey}
                placeholder={km ? 'ស្វែងរកក្នុងឯកសារ' : 'Search the docs'}
                aria-label={km ? 'ស្វែងរកឯកសារ' : 'Search documentation'}
                aria-controls="docs-search-results"
                aria-activedescendant={results[sel] ? `docs-search-${sel}` : undefined}
                role="combobox"
                aria-expanded="true"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                className={s.searchEsc}
                onClick={() => setOpen(false)}
                aria-label={km ? 'បិទការស្វែងរក' : 'Close search'}
              >
                Esc
              </button>
            </div>
            <ul ref={list} id="docs-search-results" className={s.searchResults} role="listbox">
              {indexFailed && (
                <li className={s.searchEmpty}>
                  <Search size={20} strokeWidth={1.5} aria-hidden="true" />
                  <b>{km ? 'ការស្វែងរកមិនអាចប្រើបាន' : 'Search is unavailable'}</b>
                  <span>
                    {km
                      ? 'មិនអាចផ្ទុកសន្ទស្សន៍បានទេ។ អ្នកនៅតែអាចរកមើលតាមរបារចំហៀងបាន។'
                      : 'The index could not be loaded. Browsing the sidebar still works.'}
                  </span>
                </li>
              )}
              {!indexFailed && !index && (
                <li className={s.searchEmpty}>
                  <Loader2 size={20} strokeWidth={1.5} className="animate-spin" aria-hidden="true" />
                  <b>{km ? 'កំពុងផ្ទុកការស្វែងរក…' : 'Loading search…'}</b>
                  <span>
                    {km
                      ? 'សន្ទស្សន៍ឯកសារនឹងផ្ទុកនៅពេលអ្នកស្វែងរកលើកដំបូង។'
                      : 'The docs index loads the first time you search.'}
                  </span>
                </li>
              )}
              {results.map((e, i) => {
                const Icon = ICONS[e.icon ?? docIconName(e.slug)]
                const newGroup = !terms.length && (i === 0 || results[i - 1].group !== e.group)
                return (
                  <li key={`${e.slug}#${e.id ?? ''}`} role="presentation">
                    {newGroup && <div className={s.searchGroup} role="presentation">{e.group}</div>}
                    {terms.length > 0 && i === 0 && (
                      <div className={s.searchGroup} role="presentation">
                        {km
                          ? `លទ្ធផល ${results.length}`
                          : `${results.length} ${results.length === 1 ? 'result' : 'results'}`}
                      </div>
                    )}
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
                      <span className={s.searchChapter} aria-hidden="true">{e.group}</span>
                      <CornerDownLeft size={14} strokeWidth={1.75} className={s.searchEnter} aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
              {terms.length > 0 && results.length === 0 && (
                <li className={s.searchEmpty}>
                  <Search size={20} strokeWidth={1.5} aria-hidden="true" />
                  <b>{km ? `គ្មានលទ្ធផលសម្រាប់ “${q}”` : `No results for “${q}”`}</b>
                  <span>
                    {km ? (
                      <>សូមសាកល្បងពាក្យបញ្ជាដូចជា <code>/model</code> ឬពាក្យដូចជា “ឥណទាន”។</>
                    ) : (
                      <>Try a command like <code>/model</code> or a word like “credits”.</>
                    )}
                  </span>
                  <div className={s.searchActions}>
                    <button type="button" className={s.searchAction} onClick={browseChapters}>
                      {km ? 'រកមើលជំពូក' : 'Browse chapters'}
                    </button>
                    <Link href="/chatbot" className={s.searchAction} onClick={() => setOpen(false)}>
                      {km ? 'សួរ Rayu' : 'Ask Rayu'}
                    </Link>
                  </div>
                </li>
              )}
            </ul>
            <div className={s.searchFoot}>
              <span>
                <kbd><ArrowUp size={11} strokeWidth={2} aria-label={km ? 'ឡើងលើ' : 'Up'} /></kbd>
                <kbd><ArrowDown size={11} strokeWidth={2} aria-label={km ? 'ចុះក្រោម' : 'Down'} /></kbd>
                {km ? 'ផ្លាស់ទី' : 'Move'}
              </span>
              <span>
                <kbd><CornerDownLeft size={11} strokeWidth={2} aria-label={km ? 'បញ្ជាក់' : 'Enter'} /></kbd>
                {km ? 'បើក' : 'Open'}
              </span>
              <span className={s.searchBrand}>{km ? 'ឯកសារ Rayu Code' : 'Rayu Code docs'}</span>
            </div>
          </div>
        </div>,
        // Portal into the .rs root so tokens apply but no page stacking context can cover it.
        document.querySelector('.rs') ?? document.body,
      )}
    </>
  )
}
