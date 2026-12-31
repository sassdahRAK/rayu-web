'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronRight, Code2, Search, X } from 'lucide-react'
import type { PublicHostedModel } from '@/lib/publicModels'
import {
  modelAccessAction,
  modelAccessActionCopy,
  modelAccessStatusCopy,
  type ModelAccessStatus,
} from '@/lib/modelAccess'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import BrandMark from '../components/BrandMark'
import ModelApiExample, { ModelIdCopy } from '../components/ModelApiExample'
import { useRelayLang } from '../components/relayLang'
import { cardFloatDelay, useCardGridLive, useCardTilt } from './cardMotion'
import { capabilityKm } from './modelTextKm'
import s from './models.module.css'

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })

function ctxLabel(ctx: number | null): string {
  if (!ctx) return '—'
  if (ctx >= 1_000_000) return `${+(ctx / 1_000_000).toFixed(1)}M`
  return `${Math.round(ctx / 1000)}K`
}

function capabilitiesOf(model: PublicHostedModel): string[] {
  return [
    model.capabilities.reasoning && 'Reasoning',
    model.capabilities.image && 'Vision',
    model.capabilities.tools && 'Tools',
  ].filter(Boolean) as string[]
}

const CAP_FILTERS = ['Reasoning', 'Vision', 'Tools'] as const

/*
 * Card tilt (--tx/--ty → ±6°), spotlight ring (--mx/--my) and the 7s float
 * loop come from cardMotion.ts and the card block of models.module.css, the
 * same treatment as the home's ModelTiltCards. The float is gated by
 * `data-live` on the grid (on-screen and tab visible) and pauses on hover or
 * focus-within.
 */
/** Scroll distance past which the sticky filter bar condenses (12px hysteresis). */
const COMPACT_AFTER_PX = 140
const EXPAND_BELOW_PX = 60

function ModelAccessBadge({
  status,
  code,
  km,
}: {
  status: ModelAccessStatus
  code: string
  km: boolean
}) {
  const action = modelAccessAction(code, status)
  const statusCopy = modelAccessStatusCopy(status)
  const actionCopy = modelAccessActionCopy(status)
  const label = action
    ? km
      ? actionCopy.km
      : actionCopy.en
    : km
      ? statusCopy.km
      : statusCopy.en
  const tone = status === 'allowed' ? s.accessActive : s.accessWarn
  if (action) {
    return (
      <Link href={action.href} className={`${s.accessBadge} ${tone}`}>
        {label}
        <ChevronRight aria-hidden="true" size={11} />
      </Link>
    )
  }
  return <span className={`${s.accessBadge} ${tone}`}>{label}</span>
}

function ModelCard({
  model,
  index,
  minBlended,
  modelsCount,
  km,
  open,
  onToggleExample,
  accessStatus,
}: {
  model: PublicHostedModel
  index: number
  minBlended: number | null
  modelsCount: number
  km: boolean
  open: boolean
  onToggleExample: () => void
  accessStatus?: ModelAccessStatus
}) {
  const { ref: cardRef, onPointerMove, onPointerLeave, onPointerCancel } = useCardTilt<HTMLElement>()

  const best =
    minBlended !== null &&
    model.creditChargePer1M.input + model.creditChargePer1M.output === minBlended &&
    modelsCount > 1
  const caps = capabilitiesOf(model)
  const r = model.creditChargePer1M
  const panelId = `api-example-${index}-${model.id.replace(/[^A-Za-z0-9_-]/g, '-')}-row`
  const unit = km ? 'ឥណទាន / 1M token' : 'credits / 1M tokens'
  const detailHref = `/models/${encodeURIComponent(model.id)}`
  const floatDelay = cardFloatDelay(index)

  return (
    <div
      className={`${s.cardCell}${open ? ` ${s.cardCellOpen}` : ''}`}
      style={{ '--card-delay': floatDelay } as CSSProperties}
    >
      <article
        ref={cardRef}
        className={`${s.card}${best ? ` ${s.cardBest}` : ''}`}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onPointerCancel={onPointerCancel}
      >
        <span className={s.cardGlare} aria-hidden="true" />
        <header className={s.cardHead}>
          <span className={s.cardSigil} aria-hidden="true">
            <BrandMark of={model.id} size={22} />
          </span>
          <div className={s.cardHeading}>
            <h3 className={s.cardName}>
              <Link href={detailHref} className={s.cardNameLink}>{model.name}</Link>
            </h3>
            <code className={s.id}><ModelIdCopy id={model.id} /></code>
          </div>
        </header>

        <div className={s.cardBadges}>
          <ModelDiscountBadge discountPercent={model.discountPercent} variant="site" />
          {best && <span className={s.cheap}>{km ? 'ថោកបំផុត' : 'Cheapest'}</span>}
          {accessStatus && (
            <ModelAccessBadge status={accessStatus} code={model.id} km={km} />
          )}
        </div>

        <div className={s.cardMeta}>
          <span className={s.ctxChip}>
            <span className={s.ctxChipLabel}>{km ? 'បរិបទ' : 'Context'}</span>
            {ctxLabel(model.contextWindow)}
          </span>
          {caps.length ? (
            caps.map((c) => (
              <span key={c} className={s.capPill}>
                {km ? capabilityKm(c) : c}
              </span>
            ))
          ) : (
            <span className={s.capPill}>{km ? 'អត្ថបទ' : 'Text'}</span>
          )}
        </div>

        <div className={s.rateRow}>
          <div className={s.rateBlock}>
            <span className={s.rateLabel}>{km ? 'បញ្ចូល' : 'Input'}</span>
            <span className={`${s.rateFigure} ${s.in}`}>{fmt(r.input)}</span>
            <span className={s.rateUnit}>{unit}</span>
          </div>
          <div className={s.rateBlock}>
            <span className={s.rateLabel}>{km ? 'បញ្ចេញ' : 'Output'}</span>
            <span className={`${s.rateFigure} ${s.out}`}>{fmt(r.output)}</span>
            <span className={s.rateUnit}>{unit}</span>
          </div>
        </div>

        <div className={s.rateCache}>
          <span>{km ? 'អានឃ្លាំងសម្ងាត់' : 'Cache read'}</span>
          <b>{fmt(r.cacheRead)} {unit}</b>
        </div>

        <div className={s.cardFoot}>
          <button
            type="button"
            className={s.exBtn}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={onToggleExample}
          >
            <Code2 aria-hidden="true" size={14} />
            {km ? 'ឧទាហរណ៍ API' : 'API example'}
          </button>
          <Link
            href={detailHref}
            className={s.detailsLink}
            aria-label={km ? `ព័ត៌មានលម្អិតម៉ូដែល៖ ${model.name}` : `Model details for ${model.name}`}
          >
            {km ? 'ព័ត៌មានលម្អិតម៉ូដែល' : 'Model details'}
            <ArrowRight aria-hidden="true" size={14} className={s.detailsArrow} />
          </Link>
        </div>

        {open && (
          <div id={panelId} className={s.cardExample}>
            <ModelApiExample modelId={model.id} />
          </div>
        )}
      </article>
    </div>
  )
}

/**
 * The public model catalog: a sticky filter/search bar that condenses on
 * scroll and the tilt/spotlight card grid. A client component because each
 * card can expand an in-place API example and the grid can be searched and
 * filtered; the catalog itself is fetched on the server.
 */
export default function ModelCatalogTable({
  models,
  minBlended,
  accessByCode,
}: {
  models: PublicHostedModel[]
  minBlended: number | null
  /** Personalized statuses from authenticated entitlements; absent for guests. */
  accessByCode?: Record<string, ModelAccessStatus>
}) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [openId, setOpenId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [activeCaps, setActiveCaps] = useState<string[]>([])
  const [toolsCompact, setToolsCompact] = useState(false)
  const gridRef = useRef<HTMLDivElement>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return models.filter((model) => {
      if (q && !model.name.toLowerCase().includes(q) && !model.id.toLowerCase().includes(q)) return false
      if (activeCaps.length) {
        const caps = capabilitiesOf(model)
        if (!activeCaps.every((cap) => caps.includes(cap))) return false
      }
      return true
    })
  }, [models, query, activeCaps])

  const filtering = query.trim() !== '' || activeCaps.length > 0
  const hasResults = visible.length > 0
  const gridLive = useCardGridLive(gridRef, hasResults)

  // Condense the sticky search/filter bar once the page has scrolled past the
  // header, with hysteresis so the height change never flickers at the edge.
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const y = window.scrollY
      setToolsCompact((prev) => (prev ? y > EXPAND_BELOW_PX : y > COMPACT_AFTER_PX))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  function toggleCap(cap: string) {
    setActiveCaps((prev) => (prev.includes(cap) ? prev.filter((c) => c !== cap) : [...prev, cap]))
  }

  function clearFilters() {
    setQuery('')
    setActiveCaps([])
  }

  return (
    <>
      <div className={s.tools} data-compact={toolsCompact ? 'true' : 'false'}>
        <div className={s.searchRow}>
          <label htmlFor="model-search" className={s.searchLabel}>{km ? 'ស្វែងរកម៉ូដែល ឬ ID' : 'Search model or ID'}</label>
          <div className={s.searchField}>
            <Search aria-hidden="true" size={15} className={s.searchIcon} />
            <input
              id="model-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={km ? 'ស្វែងរកម៉ូដែល ឬ ID' : 'Search model or ID'}
              className={s.searchInput}
              autoComplete="off"
              spellCheck={false}
            />
            {query && (
              <button type="button" className={s.searchClear} onClick={() => setQuery('')} aria-label={km ? 'សម្អាតការស្វែងរក' : 'Clear search'}>
                <X aria-hidden="true" size={15} />
              </button>
            )}
          </div>
        </div>

        <div className={s.chips} role="group" aria-label={km ? 'ច្រាញតាមសមត្ថភាព' : 'Filter by capability'}>
          {CAP_FILTERS.map((cap) => (
            <button
              key={cap}
              type="button"
              className={s.chip}
              aria-pressed={activeCaps.includes(cap)}
              onClick={() => toggleCap(cap)}
            >
              {km ? capabilityKm(cap) : cap}
            </button>
          ))}
        </div>

        <div className={s.toolsMeta}>
          <span className={s.count} role="status" aria-live="polite">
            {km
              ? `បង្ហាញ ${visible.length} ក្នុងចំណោម ${models.length} ម៉ូដែល`
              : `Showing ${visible.length} of ${models.length} models`}
          </span>
          {filtering && (
            <button type="button" className={s.clearAll} onClick={clearFilters}>
              {km ? 'សម្អាតតម្រង' : 'Clear filters'}
            </button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className={s.noMatch}>
          <p>{km ? 'គ្មានម៉ូដែលដែលបានបើកត្រូវនឹងតម្រងទាំងនេះទេ។' : 'No enabled model matches these filters.'}</p>
          <button type="button" onClick={clearFilters}>{km ? 'សម្អាតតម្រង' : 'Clear filters'}</button>
        </div>
      ) : (
        <div ref={gridRef} className={s.cardGrid} data-live={gridLive ? 'true' : 'false'}>
          {visible.map((model, k) => (
            <ModelCard
              key={model.id}
              model={model}
              index={k}
              minBlended={minBlended}
              modelsCount={models.length}
              km={km}
              open={openId === model.id}
              onToggleExample={() => setOpenId(openId === model.id ? null : model.id)}
              accessStatus={accessByCode?.[model.id]}
            />
          ))}
        </div>
      )}
    </>
  )
}
