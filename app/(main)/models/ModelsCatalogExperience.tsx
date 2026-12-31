'use client'

/**
 * The single integrated /models catalog.
 *
 * Guests keep the server-rendered public catalog (search, pricing, copy, API
 * examples and detail links). Signed-in visitors get personalized All / My
 * models / Restricted views on top of the same catalog, using the authenticated
 * /me/entitlements response. Personal data is only requested when a Rayu
 * session actually exists; guests never trigger a personal API call.
 */
import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { RefreshCw, Search, X } from 'lucide-react'
import { apiUrl } from '@/lib/config'
import { getFreshStoredSession } from '@/lib/useRayuToken'
import type { PublicHostedModel } from '@/lib/publicModels'
import {
  accessStatusByCode,
  filterModelAccessModels,
  splitEntitlementModels,
  type ModelEntitlementsSnapshot,
} from '@/lib/modelAccess'
import ModelCatalogTable from './ModelCatalogTable'
import {
  MyModelsPanel,
  PersonalModelsSkeleton,
  RestrictedModelsPanel,
} from './ModelAccessViews'
import { useRelayLang } from '../components/relayLang'
import s from './models.module.css'

type Tab = 'all' | 'my' | 'restricted'
type SessionPhase = 'checking' | 'guest' | 'signed-in'

function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}k`
  return n.toLocaleString()
}

function CatalogUnavailable({ km }: { km: boolean }) {
  return (
    <div className={s.empty}>
      <h2>
        {km
          ? 'កាតាឡុកផ្ទាល់មិនអាចប្រើបានជាបណ្តោះអាសន្ន។'
          : 'The live catalog is temporarily unavailable.'}
      </h2>
      <p>
        {km
          ? 'សូមព្យាយាមម្តងទៀតក្នុងពេលឆាប់ៗ។ អត្រា និងម៉ូដែលមកពីកាតាឡុករបស់ Rayu ដោយផ្ទាល់ ដូច្នេះគ្មានអ្វីបង្ហាញទេ ពេលមិនអាចភ្ជាប់ទៅវាបាន។'
          : 'Please try again shortly. Rates and models come straight from Rayu’s catalog, so nothing is shown while it can’t be reached.'}
      </p>
      <div className={s.emptyActs}>
        <Link className={s.btnSecondary} href="/docs/04-models">
          {km ? 'អានអំពីម៉ូដែល' : 'Read about models'}
        </Link>
        <Link className={s.btnText} href="/plans">
          {km ? 'មើលកញ្ចប់តម្លៃ →' : 'View plans →'}
        </Link>
      </div>
    </div>
  )
}

function CatalogNote({ km, signedIn = false }: { km: boolean; signedIn?: boolean }) {
  return (
    <div className={s.note}>
      <span className="small">
        {km
          ? 'ឥណទានក្នុង 1M token ផ្ទាល់ពីកាតាឡុក។ ថោកបំផុត គឺអត្រាបញ្ចូលបូកអត្រាបញ្ចេញទាបបំផុត។'
          : 'Credits per 1M tokens, live from the catalog. Cheapest is the lowest input plus output rate.'}
      </span>
      <span className={s.noteLinks}>
        <Link className="small" href="/docs/20-how-token-credit-charge">
          {km ? 'របៀបគិតថ្លៃ token' : 'How tokens are charged'}
        </Link>
        {signedIn && (
          <Link className="small" href="/dashboard/plan">
            {km ? 'កញ្ចប់តម្លៃ →' : 'Plans →'}
          </Link>
        )}
        {signedIn && (
          <Link className="small" href="/dashboard">
            {km ? 'ផ្ទាំងគ្រប់គ្រង →' : 'Dashboard →'}
          </Link>
        )}
      </span>
    </div>
  )
}

function PersonalSearch({
  km,
  value,
  onChange,
}: {
  km: boolean
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className={s.personalSearchRow}>
      <div className={s.searchRow}>
        <label htmlFor="models-personal-search" className={s.searchLabel}>
          {km ? 'ស្វែងរកកូដ ឈ្មោះ ឬការពិពណ៌នាម៉ូដែល' : 'Search model code, name, or description'}
        </label>
        <div className={s.searchField}>
          <Search aria-hidden="true" size={15} className={s.searchIcon} />
          <input
            id="models-personal-search"
            type="search"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={km ? 'ស្វែងរកម៉ូដែល' : 'Search models'}
            aria-label={km ? 'ស្វែងរកម៉ូដែល' : 'Search models'}
            className={s.searchInput}
            autoComplete="off"
            spellCheck={false}
          />
          {value && (
            <button
              type="button"
              className={s.searchClear}
              onClick={() => onChange('')}
              aria-label={km ? 'សម្អាតការស្វែងរក' : 'Clear search'}
            >
              <X aria-hidden="true" size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ModelsCatalogExperience({
  models,
  minBlended,
}: {
  models: PublicHostedModel[]
  minBlended: number | null
}) {
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'

  const [phase, setPhase] = useState<SessionPhase>('checking')
  const [token, setToken] = useState<string | null>(null)
  const [entitlements, setEntitlements] = useState<ModelEntitlementsSnapshot | null>(null)
  const [entitlementsFailed, setEntitlementsFailed] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  const [tab, setTab] = useState<Tab>('my')
  const [search, setSearch] = useState('')

  // Read the public-site session without consuming the referral flag or
  // triggering an OAuth exchange (getFreshStoredSession is side-effect free).
  useEffect(() => {
    let canceled = false
    void getFreshStoredSession()
      .then((session) => {
        if (canceled) return
        if (session?.accessToken) {
          setToken(session.accessToken)
          setPhase('signed-in')
        } else {
          setPhase('guest')
        }
      })
      .catch(() => {
        if (!canceled) setPhase('guest')
      })
    return () => {
      canceled = true
    }
  }, [])

  // Only a real signed-in token fetches personal eligibility. Guests never hit
  // /me/entitlements.
  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    setEntitlementsFailed(false)
    void (async () => {
      try {
        const res = await fetch(apiUrl('/me/entitlements'), {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!res.ok) {
          if (!controller.signal.aborted) setEntitlementsFailed(true)
          return
        }
        const data = (await res.json()) as ModelEntitlementsSnapshot
        if (!controller.signal.aborted) {
          setEntitlements(data)
          setEntitlementsFailed(false)
        }
      } catch {
        if (!controller.signal.aborted) setEntitlementsFailed(true)
      }
    })()
    return () => controller.abort()
  }, [token, retryKey])

  const retryEntitlements = useCallback(() => setRetryKey((key) => key + 1), [])

  const { allowedModels, restrictedModels } = useMemo(
    () => splitEntitlementModels(entitlements),
    [entitlements],
  )
  const accessByCode = useMemo(() => accessStatusByCode(entitlements), [entitlements])
  const publicModelIds = useMemo(() => new Set(models.map((model) => model.id)), [models])
  const filteredAllowed = useMemo(
    () => filterModelAccessModels(allowedModels, search),
    [allowedModels, search],
  )
  const filteredRestricted = useMemo(
    () => filterModelAccessModels(restrictedModels, search),
    [restrictedModels, search],
  )

  const totalCount = allowedModels.length + restrictedModels.length
  const tokensPerCredit = entitlements?.creditConfig?.tokensPerCredit ?? 0
  const planName = entitlements?.plan?.name ?? null

  const tabs: Array<{ id: Tab; en: string; km: string; count: number }> = [
    { id: 'all', en: 'All models', km: 'ម៉ូដែលទាំងអស់', count: models.length },
    { id: 'my', en: 'My models', km: 'ម៉ូដែលរបស់ខ្ញុំ', count: allowedModels.length },
    { id: 'restricted', en: 'Restricted', km: 'មានកំណត់', count: restrictedModels.length },
  ]

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: Tab) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const index = tabs.findIndex((item) => item.id === current)
    const offset = event.key === 'ArrowRight' ? 1 : tabs.length - 1
    const next = tabs[(index + offset) % tabs.length]
    setTab(next.id)
    document.getElementById(`models-tab-${next.id}`)?.focus()
  }

  // Guest (and pre-hydration) view: exactly the public catalog experience.
  if (phase !== 'signed-in') {
    if (models.length === 0) return <CatalogUnavailable km={km} />
    return (
      <>
        <ModelCatalogTable models={models} minBlended={minBlended} />
        <CatalogNote km={km} />
      </>
    )
  }

  const personalLoading = entitlements == null && !entitlementsFailed
  const personalFailed = entitlementsFailed && entitlements == null

  return (
    <section className={s.catalogExperience} aria-label={km ? 'កាតាឡុកម៉ូដែល' : 'Model catalog'}>
      <div className={s.viewBar}>
        <div className={s.tabs} role="tablist" aria-label={km ? 'ទិដ្ឋភាពម៉ូដែល' : 'Model views'}>
          {tabs.map((item) => (
            <button
              key={item.id}
              id={`models-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              aria-controls={`models-panel-${item.id}`}
              tabIndex={tab === item.id ? 0 : -1}
              className={s.tab}
              onClick={() => setTab(item.id)}
              onKeyDown={(event) => onTabKeyDown(event, item.id)}
            >
              {km ? item.km : item.en}
              <span className={s.tabCount}>{item.count}</span>
            </button>
          ))}
        </div>
        <div className={s.viewMeta}>
          {tokensPerCredit > 0 && (
            <span className={s.creditHint}>
              {km
                ? `1 ឥណទាន ≈ ${compact(tokensPerCredit)} token នៅ 1.0×`
                : `1 credit ≈ ${compact(tokensPerCredit)} tokens at 1.0×`}
            </span>
          )}
          {planName && (
            <span className={s.planPill}>
              {km ? `កញ្ចប់ ${planName}` : `${planName} plan`}
            </span>
          )}
          <Link className={s.dashLink} href="/dashboard">
            {km ? 'ផ្ទាំងគ្រប់គ្រង →' : 'Dashboard →'}
          </Link>
        </div>
      </div>

      {tab === 'all' && (
        <div
          role="tabpanel"
          id="models-panel-all"
          aria-labelledby="models-tab-all"
          className={s.tabPanel}
        >
          {models.length === 0 ? (
            <CatalogUnavailable km={km} />
          ) : (
            <>
              <ModelCatalogTable
                models={models}
                minBlended={minBlended}
                accessByCode={entitlements ? accessByCode : undefined}
              />
              <CatalogNote km={km} signedIn />
            </>
          )}
        </div>
      )}

      {tab === 'my' && (
        <div
          role="tabpanel"
          id="models-panel-my"
          aria-labelledby="models-tab-my"
          className={s.tabPanel}
        >
          <PersonalSearch km={km} value={search} onChange={setSearch} />
          {personalFailed ? (
            <EntitlementsError km={km} onRetry={retryEntitlements} />
          ) : personalLoading ? (
            <PersonalModelsSkeleton km={km} />
          ) : (
            <MyModelsPanel
              models={filteredAllowed}
              totalCount={totalCount}
              search={search}
              km={km}
              publicModelIds={publicModelIds}
              hasRestricted={restrictedModels.length > 0}
              onShowRestricted={() => setTab('restricted')}
            />
          )}
        </div>
      )}

      {tab === 'restricted' && (
        <div
          role="tabpanel"
          id="models-panel-restricted"
          aria-labelledby="models-tab-restricted"
          className={s.tabPanel}
        >
          <PersonalSearch km={km} value={search} onChange={setSearch} />
          {personalFailed ? (
            <EntitlementsError km={km} onRetry={retryEntitlements} />
          ) : personalLoading ? (
            <PersonalModelsSkeleton km={km} />
          ) : (
            <RestrictedModelsPanel
              models={filteredRestricted}
              totalCount={totalCount}
              totalRestricted={restrictedModels.length}
              search={search}
              km={km}
            />
          )}
        </div>
      )}
    </section>
  )
}

function EntitlementsError({ km, onRetry }: { km: boolean; onRetry: () => void }) {
  return (
    <div role="alert" className={s.pubAlert}>
      <p>
        {km
          ? 'មិនអាចផ្ទុកសិទ្ធិម៉ូដែលរបស់អ្នកបានទេ។ សូមព្យាយាមម្តងទៀត។'
          : 'Could not load your model catalog right now. Try again in a moment.'}
      </p>
      <button type="button" onClick={onRetry}>
        <RefreshCw aria-hidden="true" size={15} /> {km ? 'ព្យាយាមម្តងទៀត' : 'Retry'}
      </button>
    </div>
  )
}
