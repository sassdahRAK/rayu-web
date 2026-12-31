'use client'

import { Fragment, useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Code2, Search, X } from 'lucide-react'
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

/**
 * The public model catalog table. A client component because each row can
 * expand an in-place API example and the sheet can be searched and filtered;
 * the catalog itself is fetched on the server.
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

  function toggleCap(cap: string) {
    setActiveCaps((prev) => (prev.includes(cap) ? prev.filter((c) => c !== cap) : [...prev, cap]))
  }

  function clearFilters() {
    setQuery('')
    setActiveCaps([])
  }

  return (
    <>
      <div className={s.tools}>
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
        <div className={s.wrap}>
          <div className={s.tableScroll}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">{km ? 'ម៉ូដែល' : 'Model'}</th>
                  <th scope="col">{km ? 'បរិបទ' : 'Context'}</th>
                  <th scope="col">{km ? 'សមត្ថភាព' : 'Capabilities'}</th>
                  <th scope="col" className={s.n}>{km ? 'បញ្ចូល' : 'Input'}<small>{km ? 'ក្នុង 1M' : 'per 1M'}</small></th>
                  <th scope="col" className={s.n}>{km ? 'បញ្ចេញ' : 'Output'}<small>{km ? 'ក្នុង 1M' : 'per 1M'}</small></th>
                  <th scope="col" className={s.n}>{km ? 'អានឃ្លាំងសម្ងាត់' : 'Cache read'}<small>{km ? 'ក្នុង 1M' : 'per 1M'}</small></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((model, k) => {
                  const best =
                    minBlended !== null &&
                    model.creditChargePer1M.input + model.creditChargePer1M.output === minBlended &&
                    models.length > 1
                  const caps = capabilitiesOf(model)
                  const r = model.creditChargePer1M
                  const open = openId === model.id
                  const accessStatus = accessByCode?.[model.id]
                  const panelId = `api-example-${k}-${model.id.replace(/[^A-Za-z0-9_-]/g, '-')}-row`
                  return (
                    <Fragment key={model.id}>
                      <tr className={best ? s.best : undefined}>
                        <td className={s.first}>
                          <span className={s.name}>
                            <BrandMark of={model.id} />
                            <Link href={`/models/${encodeURIComponent(model.id)}`} className={s.nameLink}>
                              {model.name}
                              <ChevronRight aria-hidden="true" size={13} className={s.tick} />
                            </Link>
                            <ModelDiscountBadge discountPercent={model.discountPercent} variant="site" />
                            {best && <span className={s.cheap}>{km ? 'ថោកបំផុត' : 'Cheapest'}</span>}
                            {accessStatus && (
                              <ModelAccessBadge status={accessStatus} code={model.id} km={km} />
                            )}
                          </span>
                          <code className={s.id}><ModelIdCopy id={model.id} /></code>
                          <div style={{ marginTop: 8 }}>
                            <button
                              type="button"
                              className={s.exBtn}
                              aria-expanded={open}
                              aria-controls={panelId}
                              onClick={() => setOpenId(open ? null : model.id)}
                            >
                              <Code2 aria-hidden="true" size={14} />
                              {km ? 'ឧទាហរណ៍ API' : 'API example'}
                            </button>
                          </div>
                        </td>
                        <td data-label={km ? 'បរិបទ' : 'Context'}><span className={s.ctx}>{ctxLabel(model.contextWindow)}</span></td>
                        <td data-label={km ? 'សមត្ថភាព' : 'Capabilities'} className={s.wide}>
                          <span className={s.caps}>{caps.length ? caps.map((c) => <span className="tag" key={c}>{km ? capabilityKm(c) : c}</span>) : <span className="small">{km ? 'អត្ថបទ' : 'Text'}</span>}</span>
                        </td>
                        <td data-label={km ? 'បញ្ចូល / 1M' : 'Input / 1M'} className={s.n}><span className={`${s.num} ${s.in}`}>{fmt(r.input)}</span></td>
                        <td data-label={km ? 'បញ្ចេញ / 1M' : 'Output / 1M'} className={s.n}><span className={`${s.num} ${s.out}`}>{fmt(r.output)}</span></td>
                        <td data-label={km ? 'ឃ្លាំងសម្ងាត់ / 1M' : 'Cache / 1M'} className={s.n}><span className={s.num}>{fmt(r.cacheRead)}</span></td>
                      </tr>
                      {open && (
                        <tr className={`${s.exRow}`} id={panelId}>
                          <td colSpan={6} className={s.exCell}>
                            <ModelApiExample modelId={model.id} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
