'use client'

/**
 * Direction D · Models view.
 *
 * Local, read-only catalog snapshot mirrored from the real /models sources:
 *   - lib/publicModels.ts (PublicHostedModel shape, autoCompactTokens rule)
 *   - lib/devMockFixtures.ts (DEV_MOCK_MODELS, 10 enabled models, cache write = input × 1.25)
 *   - app/(main)/models/* (copy, Khmer labels, worked-example maths, access statuses)
 *   - lib/modelAccess.ts (status copy) and lib/modelApiSnippets.ts (gateway example)
 *   - lib/brandLogo.ts (provider identity per model family)
 * Nothing here fetches, copies or writes: access states are a clearly labelled
 * illustrative demo, not a real account.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './models.css'

const FIXTURE_UPDATED_AT = '2026-11-20'
const GATEWAY_BASE_URL = 'https://gateway.rayucode.com'
const EX_IN = 8_000
const EX_OUT = 2_000

export default function Models({ lang = 'en', theme = 'dark', onView } = {}) {
  const km = lang === 'km'
  const c = COPY[km ? 'km' : 'en']
  const themeKey = theme === 'light' ? 'light' : 'dark'

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [activeId, setActiveId] = useState(null)
  const [snippetLang, setSnippetLang] = useState('curl')
  const [portalReady, setPortalReady] = useState(false)
  const [tiltReady, setTiltReady] = useState(false)

  const tiltOkRef = useRef(false)
  const returnFocusRef = useRef(null)
  const dialogRef = useRef(null)
  const closeBtnRef = useRef(null)
  const searchRef = useRef(null)

  useEffect(() => {
    setPortalReady(true)
  }, [])

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      tiltOkRef.current = fine.matches && !reduce.matches
      setTiltReady(tiltOkRef.current)
    }
    sync()
    fine.addEventListener?.('change', sync)
    reduce.addEventListener?.('change', sync)
    return () => {
      fine.removeEventListener?.('change', sync)
      reduce.removeEventListener?.('change', sync)
    }
  }, [])

  const counts = useMemo(
    () => ({
      all: MODEL_ROWS.length,
      my: MODEL_ROWS.filter((model) => model.demoAccess === 'allowed').length,
      restricted: MODEL_ROWS.filter((model) => model.demoAccess !== 'allowed').length,
    }),
    [],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return MODEL_ROWS.filter((model) => {
      if (filter === 'my' && model.demoAccess !== 'allowed') return false
      if (filter === 'restricted' && model.demoAccess === 'allowed') return false
      if (!q) return true
      return [model.name, model.id, model.provider, model.desc.en, model.desc.km]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [filter, query])

  const activeModel = activeId ? MODEL_ROWS.find((model) => model.id === activeId) ?? null : null

  // Modal: initial focus, focus trap, Escape, scroll lock and focus return.
  useEffect(() => {
    if (!activeId) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 0)

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setActiveId(null)
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (!dialog) return
      const items = Array.from(
        dialog.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((node) => node.getClientRects().length > 0)
      if (!items.length) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const inside = dialog.contains(document.activeElement)
      if (event.shiftKey && (!inside || document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      const target = returnFocusRef.current
      if (target && typeof target.focus === 'function' && document.contains(target)) {
        target.focus({ preventScroll: true })
      }
    }
  }, [activeId])

  function openModel(id) {
    returnFocusRef.current = document.activeElement
    setSnippetLang('curl')
    setActiveId(id)
  }

  function closeModal() {
    setActiveId(null)
  }

  function goView(view) {
    setActiveId(null)
    if (typeof onView === 'function') onView(view)
  }

  function clearSearch() {
    setQuery('')
    searchRef.current?.focus()
  }

  function resetFilters() {
    setQuery('')
    setFilter('all')
    searchRef.current?.focus()
  }

  const tabs = [
    { key: 'all', label: c.tabAll, count: counts.all },
    { key: 'my', label: c.tabMy, count: counts.my },
    { key: 'restricted', label: c.tabRestricted, count: counts.restricted },
  ]

  return (
    <section
      className="dm-shell"
      data-dm-theme={themeKey}
      lang={km ? 'km' : 'en'}
      aria-labelledby="dm-title"
    >
      <div className="dm-inner">
        <header className="dm-head">
          <p className="di-kicker">{c.kicker}</p>
          <h1 className="di-title" id="dm-title">
            {c.title}
          </h1>
          <p className="di-lead">{c.lead}</p>
          <p className="dm-snap">
            <span className="dm-snap-mark" aria-hidden="true" />
            <span>{c.snapshot}</span>
            <span className="dm-snap-live">
              {c.snapshotLivePrefix}{' '}
              <code className="dm-inline-code">rayucode.com/models</code>
            </span>
          </p>
        </header>

        <div className="dm-controls">
          <div className="dm-search">
            <label className="dm-label" htmlFor="dm-search-input">
              {c.searchLabel}
            </label>
            <div className="dm-field">
              <svg className="dm-field-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="9" cy="9" r="5.6" stroke="currentColor" strokeWidth="1.6" />
                <path d="M13.4 13.4 16.8 16.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <input
                ref={searchRef}
                id="dm-search-input"
                className="dm-input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={c.searchPlaceholder}
                autoComplete="off"
                spellCheck={false}
              />
              {query ? (
                <button type="button" className="dm-field-clear" onClick={clearSearch} aria-label={c.clearSearch}>
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M5.5 5.5l9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                </button>
              ) : null}
            </div>
          </div>

          <div className="dm-filter">
            <span className="dm-label" id="dm-filter-label">
              {c.filterLabel}
            </span>
            <div className="dm-seg" role="group" aria-labelledby="dm-filter-label">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className="dm-seg-btn"
                  aria-pressed={filter === tab.key}
                  onClick={() => setFilter(tab.key)}
                >
                  <span>{tab.label}</span>
                  <span className="dm-seg-count">{tab.count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="dm-metarow">
          <p className="dm-count" role="status" aria-live="polite">
            {c.count(visible.length, MODEL_ROWS.length)}
          </p>
          <p className="dm-demo">
            <span className="dm-demo-tag">{c.demoTag}</span>
            <span>{c.demoNote}</span>
          </p>
        </div>

        {visible.length === 0 ? (
          <div className="dm-empty">
            <p className="dm-empty-title">{c.emptyTitle}</p>
            <p className="dm-empty-text">{query.trim() ? c.emptyQuery(query.trim()) : c.emptyPlain}</p>
            <div className="dm-empty-actions">
              {query.trim() ? (
                <button type="button" className="dm-nav-btn" onClick={clearSearch}>
                  {c.clearSearch}
                </button>
              ) : null}
              <button type="button" className="dm-nav-btn dm-nav-btn--strong" onClick={resetFilters}>
                {c.resetFilters}
              </button>
            </div>
          </div>
        ) : (
          <ul className="dm-grid">
            {visible.map((model) => (
              <li key={model.id} className="dm-cell">
                <ModelCard model={model} km={km} c={c} tiltOkRef={tiltOkRef} tiltReady={tiltReady} onOpen={openModel} />
              </li>
            ))}
          </ul>
        )}

        <div className="dm-foot">
          <p className="dm-foot-title">{c.provenanceTitle}</p>
          <ul className="dm-foot-list">
            <li>
              {c.provCatalog(FIXTURE_UPDATED_AT)} <code>lib/publicModels.ts</code> {c.provAnd}{' '}
              <code>lib/devMockFixtures.ts</code>
            </li>
            <li>
              {c.provAccess} <code>lib/modelAccess.ts</code>
            </li>
            <li>
              {c.provApi} <code>lib/modelApiSnippets.ts</code>
            </li>
          </ul>
          <p className="dm-foot-note">{c.provNoNet}</p>
          <div className="dm-foot-nav">
            <button type="button" className="dm-nav-btn" onClick={() => onView?.('gallery')}>
              {c.navGallery}
            </button>
            <button type="button" className="dm-nav-btn" onClick={() => onView?.('credits')}>
              {c.navCredits}
            </button>
            <button type="button" className="dm-nav-btn" onClick={() => onView?.('plans')}>
              {c.navPlans}
            </button>
          </div>
        </div>
      </div>

      {portalReady && activeModel
        ? createPortal(
            <ModelDialog
              model={activeModel}
              km={km}
              c={c}
              themeKey={themeKey}
              snippetLang={snippetLang}
              onSnippetLang={setSnippetLang}
              onClose={closeModal}
              onView={goView}
              dialogRef={dialogRef}
              closeBtnRef={closeBtnRef}
            />,
            document.body,
          )
        : null}
    </section>
  )
}

function ModelCard({ model, km, c, tiltOkRef, tiltReady, onOpen }) {
  function handleMove(event) {
    if (!tiltOkRef.current || event.pointerType === 'touch') return
    const el = event.currentTarget
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
    el.style.setProperty('--dm-px', px.toFixed(3))
    el.style.setProperty('--dm-py', py.toFixed(3))
    // Bounded: ±4° around Y, ±3° around X. Never enough to move the rate text.
    el.style.setProperty('--dm-ry', `${((px - 0.5) * 8).toFixed(2)}deg`)
    el.style.setProperty('--dm-rx', `${((0.5 - py) * 6).toFixed(2)}deg`)
    el.style.setProperty('--dm-on', '1')
  }

  function handleLeave(event) {
    const el = event.currentTarget
    el.style.setProperty('--dm-rx', '0deg')
    el.style.setProperty('--dm-ry', '0deg')
    el.style.setProperty('--dm-px', '0.5')
    el.style.setProperty('--dm-py', '0.5')
    el.style.setProperty('--dm-on', '0')
  }

  const allowed = model.demoAccess === 'allowed'
  const accessLabel = km ? ACCESS_COPY[model.demoAccess].km : ACCESS_COPY[model.demoAccess].en

  return (
    <article
      className={`dm-card${tiltReady ? ' dm-card--tilt' : ''}`}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onPointerCancel={handleLeave}
    >
      <div className="dm-card-head">
        <span className="dm-sigil" aria-hidden="true">
          <Sigil kind={model.sigil} />
        </span>
        <div className="dm-id">
          <p className="dm-provider">{model.provider}</p>
          <h2 className="dm-name">{model.name}</h2>
          <p className="dm-code">{model.id}</p>
        </div>
      </div>

      <p className="dm-desc">{km ? model.desc.km : model.desc.en}</p>

      <div className="dm-ledger">
        <p className="dm-unit">{c.unit}</p>
        <dl className="dm-rates">
          <div className="dm-rate">
            <dt>{c.rateInput}</dt>
            <dd>{fmt(model.rates.input)}</dd>
          </div>
          <div className="dm-rate">
            <dt>{c.rateOutput}</dt>
            <dd>{fmt(model.rates.output)}</dd>
          </div>
          <div className="dm-rate">
            <dt>{c.rateCacheRead}</dt>
            <dd>{fmt(model.rates.cacheRead)}</dd>
          </div>
        </dl>
      </div>

      <ul className="dm-facts">
        <li>
          <span>{c.factContext}</span>
          <b>{c.tokens(ctxLabel(model.contextWindow))}</b>
        </li>
        <li>
          <span>{c.factMaxOut}</span>
          <b>{c.tokens(compactNum(model.maxOutputTokens))}</b>
        </li>
      </ul>

      <CapabilityTags model={model} km={km} c={c} />

      <div className="dm-card-foot">
        <span className={`dm-access${allowed ? ' dm-access--ok' : ' dm-access--limited'}`}>
          {allowed ? <CheckIcon /> : <LockIcon />}
          <span>{accessLabel}</span>
        </span>
        <button
          type="button"
          className="dm-detail"
          aria-haspopup="dialog"
          aria-label={c.detailsAria(model.name)}
          onClick={() => onOpen(model.id)}
        >
          <span>{c.details}</span>
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M7.5 5l5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </article>
  )
}

function CapabilityTags({ model, km, c, detail = false }) {
  const labels = []
  if (model.capabilities.reasoning) labels.push(c.capReasoning)
  if (model.capabilities.image) labels.push(c.capVision)
  if (model.capabilities.tools) labels.push(detail ? c.capToolCalling : c.capTools)
  if (!labels.length) labels.push(c.capText)
  return (
    <ul className="dm-caps" aria-label={c.capsAria}>
      {labels.map((label) => (
        <li key={label} className="dm-cap">
          {label}
        </li>
      ))}
    </ul>
  )
}

function ModelDialog({
  model,
  km,
  c,
  themeKey,
  snippetLang,
  onSnippetLang,
  onClose,
  onView,
  dialogRef,
  closeBtnRef,
}) {
  const r = model.rates
  const allowed = model.demoAccess === 'allowed'
  const accessLabel = km ? ACCESS_COPY[model.demoAccess].km : ACCESS_COPY[model.demoAccess].en
  const compactAt = autoCompactTokens(model)
  const snippets = buildApiSnippets(model.id)
  const activeSnippet = snippets.find((snippet) => snippet.lang === snippetLang) ?? snippets[0]
  const exIn = (EX_IN * r.input) / 1_000_000
  const exOut = (EX_OUT * r.output) / 1_000_000
  const rateCells = [
    { key: 'input', label: c.rateInput, hint: c.rateInputHint, value: r.input },
    { key: 'output', label: c.rateOutput, hint: c.rateOutputHint, value: r.output },
    { key: 'cacheRead', label: c.rateCacheRead, hint: c.rateCacheReadHint, value: r.cacheRead },
    { key: 'cacheWrite', label: c.rateCacheWrite, hint: c.rateCacheWriteHint, value: r.cacheWrite },
  ]

  return (
    <div
      className="dm-overlay"
      data-dm-theme={themeKey}
      lang={km ? 'km' : 'en'}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="dm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dm-dialog-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <header className="dm-dialog-head">
          <span className="dm-sigil dm-sigil--lg" aria-hidden="true">
            <Sigil kind={model.sigil} />
          </span>
          <div className="dm-dialog-id">
            <p className="dm-provider">{model.provider}</p>
            <h2 className="dm-dialog-title" id="dm-dialog-title">
              {model.name}
            </h2>
            <p className="dm-code">{model.id}</p>
          </div>
          <button ref={closeBtnRef} type="button" className="dm-icon-btn" onClick={onClose} aria-label={c.closeDialog}>
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="dm-dialog-body">
          <p className="dm-dialog-desc">{km ? model.desc.km : model.desc.en}</p>

          <div className="dm-dialog-access">
            <span className={`dm-access${allowed ? ' dm-access--ok' : ' dm-access--limited'}`}>
              {allowed ? <CheckIcon /> : <LockIcon />}
              <span>
                {c.demoPrefix} {accessLabel}
              </span>
            </span>
            <p className="dm-dialog-note">{c.demoNoteByAccess[model.demoAccess]}</p>
          </div>

          <section className="dm-block" aria-labelledby="dm-blk-rates">
            <h3 id="dm-blk-rates">{c.ratesTitle}</h3>
            <p className="dm-small">{c.ratesNote}</p>
            <dl className="dm-mrates">
              {rateCells.map((cell) => (
                <div key={cell.key} className="dm-mrate">
                  <dt>{cell.label}</dt>
                  <dd>
                    {fmt(cell.value)}
                    <small>{cell.hint}</small>
                  </dd>
                </div>
              ))}
            </dl>
            <div className="dm-worked">
              <h4>{c.workedTitle}</h4>
              <p className="dm-small">{c.workedIntro}</p>
              <div className="dm-receipt">
                <div className="dm-receipt-row">
                  <span>{c.receiptLine(fmt(EX_IN), fmt(r.input), c.kindInput)}</span>
                  <span className="dm-receipt-val">{c.receiptCr(fmtCr(exIn))}</span>
                </div>
                <div className="dm-receipt-row">
                  <span>{c.receiptLine(fmt(EX_OUT), fmt(r.output), c.kindOutput)}</span>
                  <span className="dm-receipt-val">{c.receiptCr(fmtCr(exOut))}</span>
                </div>
                <div className="dm-receipt-row dm-receipt-total">
                  <span>{c.total}</span>
                  <span className="dm-receipt-val">{c.totalCredits(fmtCr(exIn + exOut))}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="dm-block" aria-labelledby="dm-blk-limits">
            <h3 id="dm-blk-limits">{c.factsTitle}</h3>
            <dl className="dm-specs">
              <div className="dm-spec">
                <dt>{c.factContextWindow}</dt>
                <dd>{c.tokens(fmt(model.contextWindow))}</dd>
              </div>
              <div className="dm-spec">
                <dt>{c.factMaxOutput}</dt>
                <dd>{c.tokens(fmt(model.maxOutputTokens))}</dd>
              </div>
              {compactAt != null ? (
                <div className="dm-spec dm-spec-wide">
                  <dt>{c.factAutoCompact}</dt>
                  <dd>{c.tokens(fmt(Math.round(compactAt)))}</dd>
                  <p className="dm-spec-hint">{c.autoCompactHint}</p>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="dm-block" aria-labelledby="dm-blk-caps">
            <h3 id="dm-blk-caps">{c.capsTitle}</h3>
            <CapabilityTags model={model} km={km} c={c} detail />
          </section>

          <section className="dm-block" aria-labelledby="dm-blk-use">
            <h3 id="dm-blk-use">{c.useTitle}</h3>
            <p className="dm-small">{c.useLead}</p>
            <div className="dm-cmd">
              <span className="dm-cmd-prompt" aria-hidden="true">
                ›
              </span>
              <code>/model {model.id}</code>
            </div>
            <p className="dm-small">{c.useHint}</p>
          </section>

          <section className="dm-block" aria-labelledby="dm-blk-api">
            <h3 id="dm-blk-api">{c.apiTitle(model.name)}</h3>
            <div className="dm-snips" role="group" aria-label={c.snippetGroup}>
              {snippets.map((snippet) => (
                <button
                  key={snippet.lang}
                  type="button"
                  className="dm-snip-btn"
                  aria-pressed={activeSnippet.lang === snippet.lang}
                  onClick={() => onSnippetLang(snippet.lang)}
                >
                  {snippet.label}
                </button>
              ))}
            </div>
            <pre className="dm-codeblock" tabIndex={0}>
              <code>{activeSnippet.code}</code>
            </pre>
            <p className="dm-small">{c.apiNote}</p>
          </section>
        </div>

        <footer className="dm-dialog-foot">
          <button type="button" className="dm-btn-primary" onClick={() => onView('plans')}>
            {c.viewPlans}
          </button>
          <button type="button" className="dm-nav-btn" onClick={() => onView('credits')}>
            {c.creditsLink}
          </button>
          <button type="button" className="dm-nav-btn dm-dialog-close" onClick={onClose}>
            {c.close}
          </button>
        </footer>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- artwork -- */

/**
 * Original geometric family marks (line art, drawn here, not copied logos).
 * One distinct construction per provider family so a card is recognisable
 * without a generic badge; accent strokes use the theme accent token.
 */
function Sigil({ kind }) {
  const props = {
    viewBox: '0 0 64 64',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    focusable: 'false',
  }
  switch (kind) {
    case 'deepseek':
      return (
        <svg {...props}>
          <path d="M9 41c7-15 15-21 23-21s16 6 23 21" />
          <path d="M9 23c7 15 15 21 23 21s16-6 23-21" />
          <circle className="dm-sig-accent" cx="32" cy="32" r="3.4" />
        </svg>
      )
    case 'longcat':
      return (
        <svg {...props}>
          <path d="M13 49V31c0-9 6-16 15-16h10c8 0 13 6 13 14v8" />
          <path d="M51 37c0 8-6 12-14 12H20" />
          <circle className="dm-sig-accent" cx="22" cy="31" r="2.8" />
        </svg>
      )
    case 'zai':
      return (
        <svg {...props}>
          <path d="M32 8l20 12v24L32 56 12 44V20z" />
          <path className="dm-sig-accent" d="M22 24h20L22 40h20" />
        </svg>
      )
    case 'kimi':
      return (
        <svg {...props}>
          <circle cx="32" cy="32" r="20" />
          <path d="M25 20v24" />
          <path className="dm-sig-accent" d="M41 21 27 32l14 11" />
        </svg>
      )
    case 'minimax':
      return (
        <svg {...props}>
          <path d="M12 15l19 17-19 17z" />
          <path d="M52 15 33 32l19 17z" />
          <path className="dm-sig-accent" d="M32 13v38" />
        </svg>
      )
    case 'meta':
      return (
        <svg {...props}>
          <path d="M32 32c-5-9-10-13-15-13a11 11 0 000 22c5 0 10-4 15-13z" />
          <path className="dm-sig-accent" d="M32 32c5-9 10-13 15-13a11 11 0 010 22c-5 0-10-4-15-13z" />
        </svg>
      )
    case 'openai':
      return (
        <svg {...props}>
          <path d="M32 7l21.7 12.5v25L32 57 10.3 44.5v-25z" />
          <path d="M32 7v25M10.3 19.5 32 32m21.7-12.5L32 32" />
          <circle className="dm-sig-accent" cx="32" cy="32" r="4.2" />
        </svg>
      )
    case 'qwen':
      return (
        <svg {...props}>
          <path d="M50 30a18 18 0 11-18-18" />
          <path className="dm-sig-accent" d="M42 32a10 10 0 11-10-10" />
          <path d="M36 33a2.4 2.4 0 11-2.4-2.4" />
        </svg>
      )
    default:
      return null
  }
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.8 10.2l2.1 2.1 4.3-4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="4.6" y="9" width="10.8" height="7.2" rx="1.8" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7.2 9V7a2.8 2.8 0 015.6 0v2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/* ------------------------------------------------------------- snapshot -- */

function row(seed) {
  const cacheWrite = Math.round(seed.input * 1.25 * 100) / 100
  return {
    ...seed,
    rates: { input: seed.input, output: seed.output, cacheRead: seed.cacheRead, cacheWrite },
  }
}

/**
 * Snapshot of DEV_MOCK_MODELS (lib/devMockFixtures.ts) mapped through the real
 * brandLogo.ts family table. Every rate, window and capability below is copied
 * value-for-value; nothing is calculated or invented here except cacheWrite,
 * which mirrors mockModel(): input × 1.25.
 */
const MODEL_ROWS = [
  row({
    id: 'deepseek-v4-flash',
    name: 'DeepSeek V4 Flash',
    provider: 'DeepSeek',
    sigil: 'deepseek',
    desc: {
      en: 'Fast, low-cost model for everyday edits, tests and quick questions.',
      km: 'ម៉ូដែលលឿន និងថ្លៃទាប សម្រាប់ការកែសម្រួល ការសាកល្បង និងសំណួររហ័សប្រចាំថ្ងៃ។',
    },
    input: 330,
    output: 330,
    cacheRead: 33,
    contextWindow: 1_000_000,
    maxInputTokens: 1_000_000,
    maxOutputTokens: 32_000,
    priceStepTokens: 272_000,
    capabilities: { reasoning: true, image: false, tools: true },
    demoAccess: 'allowed',
  }),
  row({
    id: 'deepseek-v4-pro',
    name: 'DeepSeek V4 Pro',
    provider: 'DeepSeek',
    sigil: 'deepseek',
    desc: {
      en: 'Stronger reasoning and long-context coding for larger changes.',
      km: 'ការវែកញែកកាន់តែខ្លាំង និងការសរសេរកូដបរិបទវែង សម្រាប់ការផ្លាស់ប្តូរធំៗ។',
    },
    input: 1_000,
    output: 1_000,
    cacheRead: 100,
    contextWindow: 1_000_000,
    maxInputTokens: 1_000_000,
    maxOutputTokens: 64_000,
    priceStepTokens: 272_000,
    capabilities: { reasoning: true, image: false, tools: true },
    demoAccess: 'allowed',
  }),
  row({
    id: 'longcat-2',
    name: 'LongCat 2.0',
    provider: 'LongCat',
    sigil: 'longcat',
    desc: {
      en: 'Long-context model with inexpensive input for large codebases.',
      km: 'ម៉ូដែលបរិបទវែង ដែលមានតម្លៃបញ្ចូលសន្សំសំចៃ សម្រាប់មូលដ្ឋានកូដធំ។',
    },
    input: 500,
    output: 2_000,
    cacheRead: 10,
    contextWindow: 1_000_000,
    maxInputTokens: 1_000_000,
    maxOutputTokens: 64_000,
    priceStepTokens: 272_000,
    capabilities: { reasoning: true, image: false, tools: true },
    demoAccess: 'request_required',
  }),
  row({
    id: 'glm-5.2',
    name: 'GLM-5.2',
    provider: 'Z.ai',
    sigil: 'zai',
    desc: {
      en: 'Balanced reasoning model for multi-step coding tasks.',
      km: 'ម៉ូដែលវែកញែកមានតុល្យភាព សម្រាប់ការងារសរសេរកូដច្រើនជំហាន។',
    },
    input: 2_500,
    output: 2_500,
    cacheRead: 250,
    contextWindow: 1_000_000,
    maxInputTokens: 1_000_000,
    maxOutputTokens: 64_000,
    priceStepTokens: 272_000,
    capabilities: { reasoning: true, image: false, tools: true },
    demoAccess: 'allowed',
  }),
  row({
    id: 'kimi-k2.7',
    name: 'Kimi K2.7 Code',
    provider: 'Kimi',
    sigil: 'kimi',
    desc: {
      en: 'Code-focused model for refactors and repository-wide questions.',
      km: 'ម៉ូដែលផ្តោតលើកូដ សម្រាប់ការរៀបចំកូដឡើងវិញ និងសំណួរទូទាំងឃ្លាំងកូដ។',
    },
    input: 2_500,
    output: 2_500,
    cacheRead: 250,
    contextWindow: 256_000,
    maxInputTokens: 256_000,
    maxOutputTokens: 32_000,
    priceStepTokens: null,
    capabilities: { reasoning: true, image: false, tools: true },
    demoAccess: 'allowed',
  }),
  row({
    id: 'minimax-m3',
    name: 'MiniMax M3',
    provider: 'MiniMax',
    sigil: 'minimax',
    desc: {
      en: 'Compact reasoning model for focused code generation.',
      km: 'ម៉ូដែលវែកញែកបង្រួម សម្រាប់ការបង្កើតកូដផ្តោតលើគោលដៅ។',
    },
    input: 2_500,
    output: 2_500,
    cacheRead: 250,
    contextWindow: 128_000,
    maxInputTokens: 128_000,
    maxOutputTokens: 32_000,
    priceStepTokens: null,
    capabilities: { reasoning: true, image: false, tools: true },
    demoAccess: 'request_required',
  }),
  row({
    id: 'llama-4',
    name: 'Llama 4',
    provider: 'Meta',
    sigil: 'meta',
    desc: {
      en: 'Open-weight multimodal model with tool calling.',
      km: 'ម៉ូដែលពហុមុខងារ ទម្ងន់បើកចំហ ជាមួយការហៅឧបករណ៍។',
    },
    input: 1_000,
    output: 1_000,
    cacheRead: 100,
    contextWindow: 128_000,
    maxInputTokens: 128_000,
    maxOutputTokens: 16_000,
    priceStepTokens: null,
    capabilities: { reasoning: false, image: true, tools: true },
    demoAccess: 'allowed',
  }),
  row({
    id: 'gpt-oss-120b',
    name: 'GPT-OSS 120B',
    provider: 'OpenAI',
    sigil: 'openai',
    desc: {
      en: 'Open-weight reasoning model with efficient per-token pricing.',
      km: 'ម៉ូដែលវែកញែកទម្ងន់បើកចំហ ជាមួយតម្លៃសន្សំសំចៃក្នុងមួយ token។',
    },
    input: 750,
    output: 750,
    cacheRead: 75,
    contextWindow: 128_000,
    maxInputTokens: 128_000,
    maxOutputTokens: 32_000,
    priceStepTokens: null,
    capabilities: { reasoning: true, image: false, tools: true },
    demoAccess: 'allowed',
  }),
  row({
    id: 'qwen3.5-397b',
    name: 'Qwen3.5 397B',
    provider: 'Qwen',
    sigil: 'qwen',
    desc: {
      en: 'Large multilingual model for coding, reasoning and tool use.',
      km: 'ម៉ូដែលពហុភាសាធំ សម្រាប់ការសរសេរកូដ វែកញែក និងការប្រើឧបករណ៍។',
    },
    input: 750,
    output: 750,
    cacheRead: 75,
    contextWindow: 256_000,
    maxInputTokens: 256_000,
    maxOutputTokens: 32_000,
    priceStepTokens: null,
    capabilities: { reasoning: true, image: false, tools: true },
    demoAccess: 'plan_required',
  }),
  row({
    id: 'qwen3.5-122b',
    name: 'Qwen3.5 122B',
    provider: 'Qwen',
    sigil: 'qwen',
    desc: {
      en: 'Smaller multilingual model for fast coding and assistant tasks.',
      km: 'ម៉ូដែលពហុភាសាតូចជាង សម្រាប់ការសរសេរកូដលឿន និងកិច្ចការជំនួយ។',
    },
    input: 750,
    output: 750,
    cacheRead: 75,
    contextWindow: 256_000,
    maxInputTokens: 256_000,
    maxOutputTokens: 32_000,
    priceStepTokens: null,
    capabilities: { reasoning: true, image: false, tools: true },
    demoAccess: 'allowed',
  }),
]

/* --------------------------------------------------------------- helpers -- */

const ACCESS_COPY = {
  allowed: { en: 'Active', km: 'សកម្ម' },
  request_required: { en: 'Request access', km: 'ស្នើសុំការចូលប្រើ' },
  plan_required: { en: 'Plan required', km: 'ត្រូវការកញ្ចប់តម្លៃ' },
}

const fmt = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })

/** Credits keep sub-credit precision (docs/20), mirrored from the detail page. */
const fmtCr = (n) => n.toLocaleString('en-US', { maximumFractionDigits: n < 10 ? 3 : 2 })

function ctxLabel(ctx) {
  if (!ctx) return '—'
  if (ctx >= 1_000_000) return `${+(ctx / 1_000_000).toFixed(1)}M`
  return `${Math.round(ctx / 1_000)}K`
}

function compactNum(n) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${+(n / 1_000).toFixed(1)}K`
  return `${n}`
}

/** Same rule as lib/publicModels.ts autoCompactTokens. */
function autoCompactTokens(model) {
  const windowSize = model.maxInputTokens ?? model.contextWindow
  if (!windowSize || model.priceStepTokens === undefined) return null
  const size = Math.min(windowSize * 0.8, 400_000)
  const step = model.priceStepTokens
  return step && step < windowSize ? Math.min(size, Math.round((step * 0.9) / 5_000) * 5_000) : size
}

const safeId = (modelId) => modelId.replace(/[^A-Za-z0-9._:-]/g, '')

/** Mirrors lib/modelApiSnippets.ts (same base, header and model id). */
function buildApiSnippets(modelId) {
  const id = safeId(modelId)
  const base = GATEWAY_BASE_URL
  return [
    {
      lang: 'curl',
      label: 'cURL',
      code: `curl ${base}/v1/chat/completions \\
  -H "Authorization: Bearer $RAYU_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"${id}","messages":[{"role":"user","content":"Hello!"}]}'`,
    },
    {
      lang: 'python',
      label: 'Python',
      code: `import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["RAYU_API_KEY"],
    base_url="${base}/v1",
)

response = client.chat.completions.create(
    model="${id}",
    messages=[{"role": "user", "content": "Hello!"}],
)
print(response.choices[0].message.content)`,
    },
    {
      lang: 'node',
      label: 'Node.js',
      code: `import OpenAI from "openai"

const client = new OpenAI({
  apiKey: process.env.RAYU_API_KEY,
  baseURL: "${base}/v1",
})

const response = await client.chat.completions.create({
  model: "${id}",
  messages: [{ role: "user", content: "Hello!" }],
})
console.log(response.choices[0]?.message?.content)`,
    },
  ]
}

/* ----------------------------------------------------------------- copy -- */

const COPY = {
  en: {
    kicker: 'Models',
    title: 'Every model’s rate, in plain sight.',
    lead: 'One RayuCode API and one credit balance across every enabled hosted model. The rates below are a local snapshot; open any card to read its context, capabilities and a request example.',
    snapshot: 'Snapshot of the local demo catalog — 10 enabled models. Rates are not live.',
    snapshotLivePrefix: 'Live catalog:',
    searchLabel: 'Search models',
    searchPlaceholder: 'Name, ID or provider',
    clearSearch: 'Clear search',
    filterLabel: 'Access view',
    tabAll: 'All',
    tabMy: 'My models',
    tabRestricted: 'Restricted',
    count: (shown, total) => `Showing ${shown} of ${total} models`,
    demoTag: 'Illustrative',
    demoNote: 'Access states are demo data for an illustrative signed-in account, independent of the pricing snapshot — not your account.',
    unit: 'credits per 1M tokens',
    rateInput: 'Input',
    rateOutput: 'Output',
    rateCacheRead: 'Cache read',
    rateInputHint: 'Fresh prompt tokens',
    rateOutputHint: 'Tokens the model generates',
    rateCacheReadHint: 'Prompt tokens served from cache',
    rateCacheWriteHint: 'Prompt tokens written to cache',
    factContext: 'Context',
    factMaxOut: 'Max output',
    tokens: (n) => `${n} tokens`,
    capsAria: 'Capabilities',
    capReasoning: 'Reasoning',
    capVision: 'Vision',
    capTools: 'Tools',
    capToolCalling: 'Tool calling',
    capText: 'Text generation',
    details: 'Details',
    detailsAria: (name) => `View details for ${name}`,
    emptyTitle: 'No model matches these filters.',
    emptyQuery: (q) => `Nothing in this view matches “${q}”.`,
    emptyPlain: 'This view is empty. Reset to see the whole snapshot.',
    resetFilters: 'Show all models',
    closeDialog: 'Close model details',
    demoPrefix: 'Demo access:',
    demoNoteByAccess: {
      allowed: 'Active in the sample signed-in account. Illustrative access state, not your account.',
      request_required: 'Not active in the sample account — it would need an access request. Illustrative access state.',
      plan_required: 'The sample account’s plan does not include this model. Illustrative access state.',
    },
    ratesTitle: 'Rates per 1M tokens',
    ratesNote: 'Each bucket is priced on its own and charged from actual usage.',
    workedTitle: 'Worked example',
    workedIntro: 'A request with 8,000 input and 2,000 output tokens, before cache discounts.',
    receiptLine: (tokensLabel, rate, kind) => `${tokensLabel} ${kind} × ${rate} / 1M`,
    receiptCr: (value) => `${value} cr`,
    total: 'Total',
    totalCredits: (value) => `${value} credits`,
    kindInput: 'input',
    kindOutput: 'output',
    factsTitle: 'Context and limits',
    factContextWindow: 'Context window',
    factMaxOutput: 'Max output',
    factAutoCompact: 'Auto-compact',
    autoCompactHint: 'At this size, RayuCode summarizes the older part of a chat by itself. You can choose another size with /autocompact.',
    capsTitle: 'Capabilities',
    useTitle: 'Use it in RayuCode',
    useLead: 'Signed in on a paid plan, select it in the CLI or VS Code with:',
    useHint: 'Or run /model and type to filter the picker.',
    apiTitle: (name) => `Call ${name} with the RayuCode API`,
    apiNote: 'Read-only request example for the OpenAI-compatible gateway. It uses the public base URL and RAYU_API_KEY from the docs; this preview does not copy or send anything.',
    snippetGroup: 'Request example language',
    viewPlans: 'View plans',
    creditsLink: 'How credits are charged',
    close: 'Close',
    provenanceTitle: 'Source snapshot and provenance',
    provCatalog: (date) =>
      `Catalog snapshot — 10 enabled models; pricingVersion 1; updatedAt ${date}; cache write = input × 1.25 as computed by mockModel. Mirrored from`,
    provAnd: 'and',
    provAccess: 'Access states — illustrative signed-in demo, labelled with statuses from',
    provApi: 'Request examples — base URL and snippets mirrored from',
    provNoNet: 'Nothing on this view is live: no network requests, no clipboard actions, no account access, no payments.',
    navGallery: 'Gallery',
    navCredits: 'How credits are charged',
    navPlans: 'Plans',
  },
  km: {
    kicker: 'ម៉ូដែល',
    title: 'អត្រាម៉ូដែលទាំងអស់ បង្ហាញច្បាស់នៅនឹងភ្នែក។',
    lead: 'API RayuCode តែមួយ និងសមតុល្យឥណទានតែមួយ សម្រាប់គ្រប់ម៉ូដែលដែលបានបើក។ អត្រាខាងក្រោមគឺជាស្នាមថតក្នុងស្រុក សូមបើកកាតណាមួយដើម្បីអានបរិបទ សមត្ថភាព និងឧទាហរណ៍សំណើ។',
    snapshot: 'ស្នាមថតកាតាឡុកសាកល្បងក្នុងស្រុក — ម៉ូដែលបានបើក 10។ អត្រាមិនមែនបន្តផ្ទាល់ទេ។',
    snapshotLivePrefix: 'កាតាឡុកផ្ទាល់៖',
    searchLabel: 'ស្វែងរកម៉ូដែល',
    searchPlaceholder: 'ឈ្មោះ ID ឬអ្នកផ្តល់',
    clearSearch: 'សម្អាតការស្វែងរក',
    filterLabel: 'ទិដ្ឋភាពសិទ្ធិប្រើប្រាស់',
    tabAll: 'ទាំងអស់',
    tabMy: 'ម៉ូដែលរបស់ខ្ញុំ',
    tabRestricted: 'មានកំណត់',
    count: (shown, total) => `បង្ហាញ ${shown} ក្នុងចំណោម ${total} ម៉ូដែល`,
    demoTag: 'គំរូបង្ហាញ',
    demoNote: 'ស្ថានភាពសិទ្ធិជាទិន្នន័យបង្ហាញសម្រាប់គំរូគណនីដែលបានចូល ឯករាជ្យពីស្នាមថតកញ្ចប់តម្លៃ — មិនមែនគណនីរបស់អ្នកទេ។',
    unit: 'ឥណទានក្នុង 1M token',
    rateInput: 'បញ្ចូល',
    rateOutput: 'បញ្ចេញ',
    rateCacheRead: 'អានឃ្លាំងសម្ងាត់',
    rateInputHint: 'token prompt ថ្មី',
    rateOutputHint: 'token ដែលម៉ូដែលបង្កើត',
    rateCacheReadHint: 'token prompt ដែលបានពីឃ្លាំងសម្ងាត់',
    rateCacheWriteHint: 'token prompt ដែលបានសរសេរទៅឃ្លាំងសម្ងាត់',
    factContext: 'បរិបទ',
    factMaxOut: 'បញ្ចេញអតិបរមា',
    tokens: (n) => `${n} token`,
    capsAria: 'សមត្ថភាព',
    capReasoning: 'ការវែកញែក',
    capVision: 'មើលឃើញរូបភាព',
    capTools: 'ឧបករណ៍',
    capToolCalling: 'ការហៅឧបករណ៍',
    capText: 'បង្កើតអត្ថបទ',
    details: 'ព័ត៌មានលម្អិត',
    detailsAria: (name) => `មើលព័ត៌មានលម្អិតសម្រាប់ ${name}`,
    emptyTitle: 'គ្មានម៉ូដែលត្រូវនឹងតម្រងទាំងនេះទេ។',
    emptyQuery: (q) => `គ្មានអ្វីក្នុងទិដ្ឋភាពនេះត្រូវនឹង “${q}” ទេ។`,
    emptyPlain: 'ទិដ្ឋភាពនេះទទេ។ សូមកំណត់ឡើងវិញដើម្បីមើលស្នាមថតទាំងមូល។',
    resetFilters: 'បង្ហាញម៉ូដែលទាំងអស់',
    closeDialog: 'បិទព័ត៌មានលម្អិតម៉ូដែល',
    demoPrefix: 'សិទ្ធិបង្ហាញ៖',
    demoNoteByAccess: {
      allowed: 'សកម្មក្នុងគំរូគណនីដែលបានចូល។ ស្ថានភាពបង្ហាញប៉ុណ្ណោះ មិនមែនគណនីរបស់អ្នកទេ។',
      request_required: 'មិនសកម្មក្នុងគំរូគណនីទេ — ត្រូវស្នើសុំការចូលប្រើ។ ស្ថានភាពបង្ហាញប៉ុណ្ណោះ។',
      plan_required: 'កញ្ចប់តម្លៃរបស់គំរូគណនីមិនរួមបញ្ចូលម៉ូដែលនេះទេ។ ស្ថានភាពបង្ហាញប៉ុណ្ណោះ។',
    },
    ratesTitle: 'ថ្លៃឥណទានក្នុង 1M token',
    ratesNote: 'ប្រភេទនីមួយៗមានតម្លៃដាច់ដោយឡែក ហើយគិតថ្លៃតាមការប្រើប្រាស់ជាក់ស្តែង។',
    workedTitle: 'ឧទាហរណ៍គណនា',
    workedIntro: 'សំណើមួយដែលមាន token បញ្ចូល 8,000 និង token បញ្ចេញ 2,000 មុនពេលបញ្ចុះតម្លៃឃ្លាំងសម្ងាត់។',
    receiptLine: (tokensLabel, rate, kind) => `${tokensLabel} ${kind} × ${rate} / 1M`,
    receiptCr: (value) => `${value} ឥណទាន`,
    total: 'សរុប',
    totalCredits: (value) => `${value} ឥណទាន`,
    kindInput: 'បញ្ចូល',
    kindOutput: 'បញ្ចេញ',
    factsTitle: 'បរិបទ និងដែនកំណត់',
    factContextWindow: 'បង្អួចបរិបទ',
    factMaxOutput: 'បញ្ចេញអតិបរមា',
    factAutoCompact: 'បង្រួមស្វ័យប្រវត្តិ',
    autoCompactHint: 'នៅទំហំនេះ RayuCode សង្ខេបផ្នែកចាស់នៃការសន្ទនាដោយខ្លួនឯង។ អ្នកអាចជ្រើសទំហំផ្សេងដោយ /autocompact។',
    capsTitle: 'សមត្ថភាព',
    useTitle: 'ប្រើវាក្នុង RayuCode',
    useLead: 'ចូលគណនីដោយមានកញ្ចប់តម្លៃបង់ប្រាក់ រួចជ្រើសរើសវាក្នុង CLI ឬ VS Code ដោយប្រើ៖',
    useHint: 'ឬដំណើរការ /model ហើយវាយបញ្ចូលដើម្បីច្រាញបញ្ជីជម្រើស។',
    apiTitle: (name) => `ហៅ ${name} ជាមួយ API របស់ RayuCode`,
    apiNote: 'ឧទាហរណ៍សំណើអានប៉ុណ្ណោះសម្រាប់ច្រក OpenAI-compatible។ វាប្រើ base URL សាធារណៈ និង RAYU_API_KEY ពីឯកសារ។ ការបង្ហាញនេះមិនចម្លង ឬផ្ញើអ្វីទេ។',
    snippetGroup: 'ភាសាឧទាហរណ៍សំណើ',
    viewPlans: 'មើលកញ្ចប់តម្លៃ',
    creditsLink: 'របៀបគិតថ្លៃ token',
    close: 'បិទ',
    provenanceTitle: 'ស្នាមថតប្រភព និងប្រវត្តិ',
    provCatalog: (date) =>
      `ស្នាមថតកាតាឡុក — ម៉ូដែលបានបើក 10; pricingVersion 1; updatedAt ${date}; cache write = បញ្ចូល × 1.25 ដូចគណនាដោយ mockModel។ ចម្លងពី`,
    provAnd: 'និង',
    provAccess: 'ស្ថានភាពសិទ្ធិ — គំរូបង្ហាញគណនីបានចូល ដោយប្រើស្លាកស្ថានភាពពី',
    provApi: 'ឧទាហរណ៍សំណើ — base URL និង snippets ចម្លងពី',
    provNoNet: 'គ្មានអ្វីក្នុងទិដ្ឋភាពនេះជាបន្តផ្ទាល់ទេ៖ គ្មានសំណើបណ្តាញ គ្មានសកម្មភាពចម្លង គ្មានការចូលគណនី គ្មានការបង់ប្រាក់។',
    navGallery: 'វិចិត្រសាល',
    navCredits: 'របៀបគិតថ្លៃ token',
    navPlans: 'កញ្ចប់តម្លៃ',
  },
}
