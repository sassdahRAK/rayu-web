'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { fetchPublicModelCatalog, type PublicHostedModel } from '@/lib/publicModels'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import { capabilityKm, modelDescriptionKm } from '../models/modelTextKm'
import { useRelayLang } from './relayLang'
import s from '../models/models.module.css'

function formatCredits(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 3 })
}

function formatContextWindow(value: number | null, km: boolean): string {
  if (value == null) return km ? 'មិនបានបញ្ជាក់បរិបទ' : 'Context not specified'
  if (value >= 1_000_000) return `${value / 1_000_000}M ${km ? 'token' : 'tokens'}`
  if (value >= 1_000) return `${value / 1_000}K ${km ? 'token' : 'tokens'}`
  return `${value.toLocaleString()} ${km ? 'token' : 'tokens'}`
}

function ModelCard({ model }: { model: PublicHostedModel }) {
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const [copied, setCopied] = useState(false)

  async function copyModelId() {
    try {
      await navigator.clipboard.writeText(model.id)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  const capabilities = [
    model.capabilities.reasoning && 'Reasoning',
    model.capabilities.image && 'Vision',
    model.capabilities.tools && 'Tools',
  ].filter(Boolean) as string[]

  return (
    <article className={s.pubCard}>
      <div className={s.pubTop}>
        <div>
          <h3 className={s.pubName}>{model.name}</h3>
          <p className={s.pubIdLabel}>{km ? 'ID ម៉ូដែល Rayu' : 'Rayu model ID'}</p>
        </div>
        <div className={s.pubBadges}>
          <ModelDiscountBadge discountPercent={model.discountPercent} variant="site" />
          <span className={s.pubLive}>{km ? 'ផ្ទាល់' : 'Live'}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void copyModelId()}
        aria-label={km ? `ចម្លង ID ម៉ូដែល ${model.id}` : `Copy model ID ${model.id}`}
        className={s.pubIdBtn}
      >
        <code>{model.id}</code>
        {copied ? <Check aria-hidden="true" size={15} /> : <Copy aria-hidden="true" size={15} />}
      </button>
      <span aria-live="polite" className="sr-only">{copied ? (km ? `បានចម្លង ${model.id}` : `${model.id} copied`) : ''}</span>

      <p className={s.pubDesc}>
        {km
          ? (modelDescriptionKm(model.description) ?? 'មិនទាន់មានការបោះពុម្ពការពិពណ៌នាម៉ូដែលនៅឡើយទេ។')
          : (model.description ?? 'No model description has been published yet.')}
      </p>

      <div className={s.pubRates}>
        {([
          ['Input', km ? 'បញ្ចូល' : 'Input', model.creditChargePer1M.input],
          ['Output', km ? 'បញ្ចេញ' : 'Output', model.creditChargePer1M.output],
          ['Cache', km ? 'ឃ្លាំងសម្ងាត់' : 'Cache', model.creditChargePer1M.cacheRead],
        ] as const).map(([key, label, value]) => (
          <div key={key} className={s.pubRate}>
            <div className={s.pubRateLabel}>{label}</div>
            <div className={s.pubRateVal}>{formatCredits(value)} {km ? 'ឥណទាន' : 'credits'}</div>
          </div>
        ))}
      </div>
      <p className={s.pubUnit}>{km ? 'គិតថ្លៃក្នុង 1M token' : 'Charges per 1M tokens'}</p>

      <div className={s.pubMeta}>
        <span className={s.pubChip}>{formatContextWindow(model.contextWindow, km)}</span>
        {capabilities.map((capability) => (
          <span key={capability} className={s.pubChip}>{km ? capabilityKm(capability) : capability}</span>
        ))}
      </div>
      <Link href={`/models/${encodeURIComponent(model.id)}`} className={s.pubLink}>
        {km ? `មើលព័ត៌មានលម្អិត API របស់ ${model.name} →` : `View ${model.name} API details →`}
      </Link>
    </article>
  )
}

export default function PublicModelCatalog() {
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const [models, setModels] = useState<PublicHostedModel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const retry = useCallback(() => setReloadKey((key) => key + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    void fetchPublicModelCatalog(controller.signal)
      .then((catalog) => setModels(catalog.models))
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'Could not load the model catalog')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reloadKey])

  if (loading) return (
    <div aria-label={km ? 'កំពុងផ្ទុកម៉ូដែលដែលមាន' : 'Loading available models'} className={s.pub}>
      {Array.from({ length: 6 }, (_, index) => <div key={index} className={s.pubSkeleton} />)}
    </div>
  )

  if (error) return (
    <div role="alert" className={s.pubAlert}>
      <p>{km ? catalogErrorKm(error) : error}</p>
      <button type="button" onClick={retry}>
        <RefreshCw aria-hidden="true" size={15} /> {km ? 'ព្យាយាមផ្ទុកកាតាឡុកម្តងទៀត' : 'Retry catalog'}
      </button>
    </div>
  )

  if (models.length === 0) return (
    <div className={s.pub}>
      <div className={s.pubEmptyCol}>{km ? 'គ្មានម៉ូដែលដែលបង្ហោះដោយ Rayu ត្រូវបានបើកនៅពេលនេះទេ។' : 'No hosted models are enabled right now.'}</div>
    </div>
  )

  return (
    <div className={s.pub}>
      {models.map((model) => <ModelCard key={model.id} model={model} />)}
    </div>
  )
}

function catalogErrorKm(error: string): string {
  const match = /^Model catalog request failed \((\d+)\)$/.exec(error)
  if (match) return `សំណើកាតាឡុកម៉ូដែលបរាជ័យ (${match[1]})`
  return 'មិនអាចផ្ទុកកាតាឡុកម៉ូដែលបានទេ'
}
