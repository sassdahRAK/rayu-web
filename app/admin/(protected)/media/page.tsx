'use client'

/**
 * Hosted media catalogs — the image- and video-generation price surface.
 *
 * WHY THIS PAGE EXISTS
 *
 * The gateway bills hosted image generation PER IMAGE and video generation PER
 * SECOND (`creditsPerImage` / `creditsPerSecond`), and the upstream buy price
 * lives in `costPer*MicroCents`. Before this page those numbers could only be
 * changed with a database edit: the chat providers/models dashboard prices
 * tokens, and has no field that means "credits per image".
 *
 * UNIT WARNING, made visible: `costPerImageMicroCents` /
 * `costPerSecondMicroCents` are MICRO-CENTS (1e-6 cent = 1e-8 USD) stored in a
 * Postgres INTEGER. A $0.14/second buy price is 14,000,000. The form therefore
 * takes a DOLLARS-per-unit input and converts (usd × 1e8) on submit, showing
 * the stored value next to it, so no operator ever types millions by hand.
 *
 * Validation mirrors the backend services (ImageModelsService /
 * VideoModelsService) rather than re-implementing them loosely: positive credit
 * price, integer ranges, defaultDurationSeconds ≤ maxDurationSeconds,
 * non-empty capabilities, `WxH` size with the gateway's own dimension and
 * aspect limits, plan-code membership. Anything the client cannot judge (code
 * collisions across the image, video AND media catalogs) is surfaced verbatim
 * from the server response — a 409/400 here means "pick a different code", and
 * the server already says so precisely.
 */

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CardSkeleton,
  ConfirmDialog,
  Field,
  Panel,
  SectionHeader,
  Tabs,
  errorText,
} from '@/components/admin/ui'
import { notifyGatewayConfigChanged } from '@/lib/gatewayNotify'
import { DiscountPercentField } from '@/components/admin/DiscountPercentField'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import {
  applyDiscountPreview,
  normalizeDiscountPercent,
  validateDiscountPercent,
} from '@/lib/modelDiscount'
import { useAdmin } from '../../AdminProvider'
import {
  ImageModel,
  OcrModel,
  MAX_COST_MICRO_CENTS,
  MAX_DURATION_SECONDS,
  MAX_IMAGES_PER_REQUEST,
  MAX_MEDIA_CREDITS_PER_UNIT,
  MAX_MEDIA_SORT_ORDER,
  MIN_DURATION_SECONDS,
  PROVIDER_KIND_LABELS,
  PROVIDER_FORMAT_LABELS,
  PROVIDER_FORMATS_BY_KIND,
  Provider,
  ProviderTestResult,
  VideoModel,
  VIDEO_MODEL_CAPABILITIES,
  VideoModelCapability,
  VIDEO_RESOLUTIONS,
  VideoResolution,
  readPlanList,
} from '../../types'
import {
  IMAGE_TEST_COST_NOTE,
  ProviderTestResultDialog,
  VIDEO_TEST_COST_NOTE,
  failedTestResult,
  requestProviderTest,
} from '../../providerTest'
import {
  AlertTriangle,
  AudioLines,
  Check,
  Coins,
  Image as ImageIcon,
  Info,
  MonitorPlay,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Video as VideoIcon,
  X,
} from 'lucide-react'

// --- money conversion ---------------------------------------------------------
/** 1 USD = 1e8 micro-cents (1 micro-cent = 1e-6 cent = 1e-8 USD). */
const MICRO_CENTS_PER_USD = 1e8

/** Dollars text → whole micro-cents. Null when blank (field not set). */
function usdTextToMicroCents(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const usd = Number(trimmed)
  if (!Number.isFinite(usd)) return null
  // Math.round keeps 0.14 → 14,000,000 exact despite binary float drift.
  return Math.round(usd * MICRO_CENTS_PER_USD)
}

/** Micro-cents → plain dollars text for a form field (0 → '0'). */
function microCentsToUsdText(microCents: number): string {
  if (!microCents) return '0'
  return String(microCents / MICRO_CENTS_PER_USD)
}

/** Display micro-cents as dollars with enough precision to be truthful. */
function fmtUsd(microCents: number): string {
  return `$${(microCents / MICRO_CENTS_PER_USD).toLocaleString(undefined, {
    maximumFractionDigits: 8,
  })}`
}

/** The stored INTEGER with thousands separators — the audit-facing value. */
function fmtMicroCents(microCents: number): string {
  return microCents.toLocaleString(undefined, { maximumFractionDigits: 0 })
}

function fmtCredits(n: number): string {
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

/** Mirror of ImageModelsService.DEFAULT_SIZE_PATTERN + dimension/aspect rules. */
function validateDefaultSize(value: string): string | null {
  const v = value.trim()
  if (v === '') return null
  if (!/^\d{3,4}x\d{3,4}$/.test(v)) {
    return 'defaultSize must look like "1024x1024" (3-4 digits per side)'
  }
  const [w, h] = v.split('x').map((n) => parseInt(n, 10))
  if (w < 256 || w > 4096 || h < 256 || h > 4096) {
    return 'size dimensions must be between 256 and 4096'
  }
  // Integer comparison, the gateway's 1:8..8:1 bounds with no float rounding.
  if (w > h * 8 || h > w * 8) {
    return 'size aspect ratio must be within 1:8..8:1'
  }
  return null
}

/** defaultParams is a free-form JSON OBJECT (or empty = none). */
function validateJsonParams(value: string): string | null {
  const v = value.trim()
  if (v === '') return null
  let parsed: unknown
  try {
    parsed = JSON.parse(v)
  } catch {
    return 'must be valid JSON'
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return 'must be a JSON object, like {"style":"photographic"}'
  }
  return null
}

function validateCredits(text: string, unit: string): string | null {
  const v = Number(text.trim())
  if (text.trim() === '' || !Number.isFinite(v) || v <= 0) {
    return `credits per ${unit} must be a positive number — a zero-priced model bills nothing while the upstream still charges`
  }
  if (v > MAX_MEDIA_CREDITS_PER_UNIT) {
    return `credits per ${unit} must be at most ${MAX_MEDIA_CREDITS_PER_UNIT.toLocaleString()}`
  }
  return null
}

function validateCostUsd(text: string): string | null {
  const v = text.trim()
  if (v === '') return null // → 0, the stored default ("buy price unknown")
  const usd = Number(v)
  if (!Number.isFinite(usd) || usd < 0) {
    return 'buy price must be a non-negative dollar amount'
  }
  const micro = Math.round(usd * MICRO_CENTS_PER_USD)
  if (!Number.isInteger(micro) || micro > MAX_COST_MICRO_CENTS) {
    return `buy price exceeds the stored ceiling (${MAX_COST_MICRO_CENTS.toLocaleString()} micro-cents = $21.47483647)`
  }
  return null
}

function validateSortOrder(n: number): string | null {
  if (!Number.isInteger(n) || n < 0 || n > MAX_MEDIA_SORT_ORDER) {
    return `sortOrder must be an integer between 0 and ${MAX_MEDIA_SORT_ORDER.toLocaleString()}`
  }
  return null
}

function validateProviderSelection(providerId: number): string | null {
  if (!providerId) return 'a provider is required: the model must name the upstream that serves it'
  return null
}

function validateText(value: string, field: string, maxLength: number): string | null {
  if (value.trim() === '') return `${field} is required`
  if (value.length > maxLength) return `${field} must be at most ${maxLength} characters`
  return null
}

/** The reason a dialog submit failed, worded for the operator. */
function collisionAwareError(res: Response, message: string): string {
  // The backend refuses a code that already exists in the image, video OR media
  // catalog (400/409 depending on which layer caught it) with a full explanation.
  // Surface it verbatim — a generic toast would throw away the guidance.
  if (res.status === 409 || /already exists|distinct code/i.test(message)) {
    return `Code collision (${res.status}): ${message}`
  }
  return message
}

// =============================================================================
// Page
// =============================================================================

type TabId = 'images' | 'video' | 'ocr'

interface ImageDraft {
  code: string
  label: string
  providerId: number
  upstreamModelId: string
  creditsPerImage: string
  costUsdPerImage: string
  discountPercent: number
  maxImagesPerRequest: number
  defaultSize: string
  defaultParams: string
  allowedPlanCodes: string[]
  sortOrder: number
  enabled: boolean
}

interface VideoDraft {
  code: string
  label: string
  providerId: number
  upstreamModelId: string
  creditsPerSecond: string
  costUsdPerSecond: string
  discountPercent: number
  defaultResolution: VideoResolution
  defaultDurationSeconds: number
  maxDurationSeconds: number
  defaultParams: string
  capabilities: VideoModelCapability[]
  allowedPlanCodes: string[]
  sortOrder: number
  enabled: boolean
}

/**
 * A row the operator asked to probe. The gateway resolves the provider KIND from
 * the saved provider row, so the body is the same for image and video:
 * `{ providerId, modelCode }` — kind/baseUrl/key material are never sent, they
 * are read from the configuration the probe is meant to verify.
 */
interface MediaProbeTarget {
  kind: 'image' | 'video'
  providerId: number
  code: string
  /** Display name for the cost warning; never sent to the gateway. */
  providerName: string
}

const BLANK_IMAGE: ImageDraft = {
  code: '',
  label: '',
  providerId: 0,
  upstreamModelId: '',
  creditsPerImage: '5',
  costUsdPerImage: '',
  discountPercent: 0,
  maxImagesPerRequest: 1,
  defaultSize: '',
  defaultParams: '',
  allowedPlanCodes: [],
  sortOrder: 0,
  enabled: true,
}

const BLANK_VIDEO: VideoDraft = {
  code: '',
  label: '',
  providerId: 0,
  upstreamModelId: '',
  creditsPerSecond: '2',
  costUsdPerSecond: '',
  discountPercent: 0,
  defaultResolution: '720P',
  defaultDurationSeconds: 5,
  maxDurationSeconds: 10,
  defaultParams: '',
  capabilities: ['text2video'],
  allowedPlanCodes: [],
  sortOrder: 0,
  enabled: true,
}

function imageToDraft(m: ImageModel): ImageDraft {
  return {
    code: m.code,
    label: m.label,
    providerId: m.providerId,
    upstreamModelId: m.upstreamModelId,
    creditsPerImage: String(m.creditsPerImage),
    costUsdPerImage: microCentsToUsdText(m.costPerImageMicroCents),
    discountPercent: normalizeDiscountPercent(m.discountPercent),
    maxImagesPerRequest: m.maxImagesPerRequest,
    defaultSize: m.defaultSize ?? '',
    defaultParams: m.defaultParams ? JSON.stringify(m.defaultParams) : '',
    allowedPlanCodes: m.allowedPlanCodes ?? [],
    sortOrder: m.sortOrder,
    enabled: m.enabled,
  }
}

function videoToDraft(m: VideoModel): VideoDraft {
  return {
    code: m.code,
    label: m.label,
    providerId: m.providerId,
    upstreamModelId: m.upstreamModelId,
    creditsPerSecond: String(m.creditsPerSecond),
    costUsdPerSecond: microCentsToUsdText(m.costPerSecondMicroCents),
    discountPercent: normalizeDiscountPercent(m.discountPercent),
    defaultResolution: m.defaultResolution,
    defaultDurationSeconds: m.defaultDurationSeconds,
    maxDurationSeconds: m.maxDurationSeconds,
    defaultParams: m.defaultParams ? JSON.stringify(m.defaultParams) : '',
    capabilities: m.capabilities && m.capabilities.length > 0 ? m.capabilities : ['text2video'],
    allowedPlanCodes: m.allowedPlanCodes ?? [],
    sortOrder: m.sortOrder,
    enabled: m.enabled,
  }
}

export default function MediaPage() {
  const { apiFetch, token, can } = useAdmin()
  const canViewMedia = can('media.view')
  const canEditMedia = can('media.edit')
  const canViewProviders = can('providers.view')
  const canViewPlans = can('plans.view')
  const [tab, setTab] = useState<TabId>('images')
  const [providers, setProviders] = useState<Provider[]>([])
  const [images, setImages] = useState<ImageModel[]>([])
  const [videos, setVideos] = useState<VideoModel[]>([])
  const [ocrModels, setOcrModels] = useState<OcrModel[]>([])
  const [ocrLoadError, setOcrLoadError] = useState('')
  /** Plan codes for the "Allowed Plans" picker, derived from the plan catalogue. */
  const [planCodes, setPlanCodes] = useState<string[]>([])
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<Record<string, boolean>>({})
  const [imageDialog, setImageDialog] = useState<{ draft: ImageDraft; editing: ImageModel | null } | null>(null)
  const [videoDialog, setVideoDialog] = useState<{ draft: VideoDraft; editing: VideoModel | null } | null>(null)
  const [ocrDialog, setOcrDialog] = useState<OcrModel | null>(null)
  const [delImage, setDelImage] = useState<ImageModel | null>(null)
  const [delVideo, setDelVideo] = useState<VideoModel | null>(null)
  /** A media probe whose cost warning the operator has not confirmed yet. */
  const [pendingTest, setPendingTest] = useState<MediaProbeTarget | null>(null)
  /** The last finished probe, kept with its kind so the dialog footnotes the right cost. */
  const [testResult, setTestResult] = useState<{ kind: 'image' | 'video'; result: ProviderTestResult } | null>(null)

  const refresh = useCallback(async () => {
    const [pRes, iRes, vRes, oRes, plRes] = await Promise.all([
      canViewProviders ? apiFetch('/admin/providers') : Promise.resolve(null),
      apiFetch('/admin/image-models'),
      apiFetch('/admin/video-models'),
      canViewMedia ? apiFetch('/admin/ocr-models') : Promise.resolve(null),
      canViewPlans ? apiFetch('/admin/plans') : Promise.resolve(null),
    ])
    const errors: string[] = []
    if (pRes) {
      if (pRes.ok) setProviders((await pRes.json()) as Provider[])
      else errors.push(`providers: ${await errorText(pRes)}`)
    }
    if (iRes.ok) setImages((await iRes.json()) as ImageModel[])
    else errors.push(`image models: ${await errorText(iRes)}`)
    if (vRes.ok) setVideos((await vRes.json()) as VideoModel[])
    else errors.push(`video models: ${await errorText(vRes)}`)
    if (oRes) {
      if (oRes.ok) {
        setOcrModels((await oRes.json()) as OcrModel[])
        setOcrLoadError('')
      } else {
        setOcrModels([])
        setOcrLoadError(`OCR models unavailable: ${await errorText(oRes)}`)
      }
    } else {
      setOcrModels([])
      setOcrLoadError('You need media.view permission to view OCR models.')
    }
    if (plRes?.ok) {
      const plans = readPlanList(await plRes.json())
      plans.sort((a, b) => {
        const aTier = Number.isFinite(a.tier)
        const bTier = Number.isFinite(b.tier)
        if (aTier && bTier) return a.tier - b.tier
        if (aTier !== bTier) return aTier ? -1 : 1
        return a.priceCents - b.priceCents
      })
      setPlanCodes(plans.map((p) => p.code))
    }
    setLoadError(errors.length ? `Failed to load ${errors.join(' / ')}` : '')
    setLoaded(true)
  }, [apiFetch, canViewMedia, canViewProviders, canViewPlans])

  useEffect(() => {
    if (token) void refresh()
  }, [token, refresh])

  function say(id: string, text: string) {
    setMsg((x) => ({ ...x, [id]: text }))
  }
  function working(id: string, v: boolean) {
    setBusy((x) => ({ ...x, [id]: v }))
  }

  const imageProviders = useMemo(
    () => providers.filter((p) => (p.kind ?? 'llm') === 'image'),
    [providers],
  )
  const videoProviders = useMemo(
    () => providers.filter((p) => (p.kind ?? 'llm') === 'video'),
    [providers],
  )

  /**
   * A price or catalog change must reach the gateway NOW, not on its 30s timer
   * — same convention as the providers page. Best effort: a failure only
   * delays propagation by seconds, never loses it.
   */
  async function afterWrite() {
    await notifyGatewayConfigChanged(token, 'models')
    await refresh()
  }

  async function toggleImage(m: ImageModel) {
    working(`img:${m.code}`, true)
    const res = await apiFetch(`/admin/image-models/${m.code}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: !m.enabled }),
    })
    say(`img:${m.code}`, res.ok ? '' : await errorText(res))
    working(`img:${m.code}`, false)
    await afterWrite()
  }

  async function toggleVideo(m: VideoModel) {
    working(`vid:${m.code}`, true)
    const res = await apiFetch(`/admin/video-models/${m.code}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: !m.enabled }),
    })
    say(`vid:${m.code}`, res.ok ? '' : await errorText(res))
    working(`vid:${m.code}`, false)
    await afterWrite()
  }

  async function removeImage(m: ImageModel) {
    const res = await apiFetch(`/admin/image-models/${m.code}`, { method: 'DELETE' })
    setDelImage(null)
    if (!res.ok) say(`img:${m.code}`, await errorText(res))
    await afterWrite()
  }

  async function removeVideo(m: VideoModel) {
    const res = await apiFetch(`/admin/video-models/${m.code}`, { method: 'DELETE' })
    setDelVideo(null)
    if (!res.ok) say(`vid:${m.code}`, await errorText(res))
    await afterWrite()
  }

  // --- live probe (POST /v1/_provider-test) ----------------------------------
  // Media probes are NOT free: the gateway generates one real image / one real
  // 1-second 480P video at the provider's cost (no Rayu credits, no ledger row).
  // So Test opens with a cost confirm first, and only the confirm button fires.

  function askTestImage(m: ImageModel) {
    setPendingTest({
      kind: 'image',
      providerId: m.providerId,
      code: m.code,
      providerName: m.provider?.label ?? m.provider?.name ?? `#${m.providerId}`,
    })
  }

  function askTestVideo(m: VideoModel) {
    setPendingTest({
      kind: 'video',
      providerId: m.providerId,
      code: m.code,
      providerName: m.provider?.label ?? m.provider?.name ?? `#${m.providerId}`,
    })
  }

  async function runMediaTest(t: MediaProbeTarget) {
    setPendingTest(null)
    if (!token) {
      say(`test:${t.code}`, 'Not signed in — cannot test from here.')
      return
    }
    working(`test:${t.code}`, true)
    say(`test:${t.code}`, '')
    try {
      // The gateway branches on the PROVIDER's kind (image/video) from the saved
      // row; the body only names the provider and this model's Rayu code.
      const outcome = await requestProviderTest(token, { providerId: t.providerId, modelCode: t.code })
      if (outcome.status === 'http-error') {
        say(`test:${t.code}`, `Test failed: ${outcome.detail}`)
        setTestResult({ kind: t.kind, result: failedTestResult(outcome.detail) })
        return
      }
      if (outcome.status === 'unreachable') {
        say(`test:${t.code}`, 'Gateway unreachable — cannot test from here.')
        return
      }
      setTestResult({ kind: t.kind, result: outcome.result })
    } finally {
      working(`test:${t.code}`, false)
    }
  }

  if (!loaded) return <CardSkeleton rows={6} />

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Media Catalogs"
        subtitle="Hosted image, video, and OCR models. Image/video prices are per image or per SECOND; OCR discounts apply to per-page or per-token rates."
        actions={
          <>
            <Link
              href="/admin/audio"
              className="btn-ghost inline-flex items-center gap-1.5 text-xs border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
            >
              <AudioLines className="w-3.5 h-3.5" />
              <span>TTS &amp; STT Models →</span>
            </Link>
            <button className="btn-ghost inline-flex items-center gap-1.5 text-xs" onClick={() => void refresh()}>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload</span>
            </button>
          </>
        }
      />

      {loadError && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span>{loadError}</span>
        </div>
      )}

      <Tabs
        tabs={[
          { id: 'images', label: 'Images', badge: images.length },
          { id: 'video', label: 'Video', badge: videos.length },
          { id: 'ocr', label: 'OCR', badge: ocrModels.length },
        ]}
        active={tab}
        onChange={(id) => setTab(id as TabId)}
      />

      {tab === 'images' ? (
        <ImageCatalogTab
          images={images}
          providers={imageProviders}
          msg={msg}
          busy={busy}
          canEdit={canEditMedia}
          onCreate={() => setImageDialog({ draft: BLANK_IMAGE, editing: null })}
          onEdit={(m) => setImageDialog({ draft: imageToDraft(m), editing: m })}
          onDelete={(m) => setDelImage(m)}
          onToggle={toggleImage}
          onTest={askTestImage}
        />
      ) : tab === 'video' ? (
        <VideoCatalogTab
          videos={videos}
          providers={videoProviders}
          msg={msg}
          busy={busy}
          canEdit={canEditMedia}
          onCreate={() => setVideoDialog({ draft: BLANK_VIDEO, editing: null })}
          onEdit={(m) => setVideoDialog({ draft: videoToDraft(m), editing: m })}
          onDelete={(m) => setDelVideo(m)}
          onToggle={toggleVideo}
          onTest={askTestVideo}
        />
      ) : (
        <OcrCatalogTab
          models={ocrModels}
          loadError={ocrLoadError}
          msg={msg}
          canEdit={canEditMedia}
          onEditDiscount={(m) => setOcrDialog(m)}
        />
      )}

      {ocrDialog && (
        <OcrDiscountDialog
          apiFetch={apiFetch}
          model={ocrDialog}
          onClose={() => setOcrDialog(null)}
          onSaved={async (what) => {
            setOcrDialog(null)
            await afterWrite()
            setMsg((x) => ({ ...x, 'dialog:ocr': `${what} saved.` }))
          }}
        />
      )}

      {imageDialog && (
        <ImageModelDialog
          apiFetch={apiFetch}
          state={imageDialog}
          providers={imageProviders}
          planCodes={planCodes}
          onClose={() => setImageDialog(null)}
          onSaved={async (what) => {
            setImageDialog(null)
            await afterWrite()
            setMsg((x) => ({ ...x, 'dialog:images': `${what} saved.` }))
          }}
        />
      )}
      {videoDialog && (
        <VideoModelDialog
          apiFetch={apiFetch}
          state={videoDialog}
          providers={videoProviders}
          planCodes={planCodes}
          onClose={() => setVideoDialog(null)}
          onSaved={async (what) => {
            setVideoDialog(null)
            await afterWrite()
            setMsg((x) => ({ ...x, 'dialog:video': `${what} saved.` }))
          }}
        />
      )}

      <ConfirmDialog
        open={!!delImage}
        title="Delete image model?"
        message={`Remove hosted image model "${delImage?.code}". Users and plans that rely on it will no longer be able to generate with it.`}
        confirmLabel="Delete Model"
        tone="danger"
        onConfirm={() => delImage && removeImage(delImage)}
        onCancel={() => setDelImage(null)}
      />
      <ConfirmDialog
        open={!!delVideo}
        title="Delete video model?"
        message={`Remove hosted video model "${delVideo?.code}". Users and plans that rely on it will no longer be able to generate with it.`}
        confirmLabel="Delete Model"
        tone="danger"
        onConfirm={() => delVideo && removeVideo(delVideo)}
        onCancel={() => setDelVideo(null)}
      />

      {/* Cost warning first: a media probe is a REAL billed call upstream. */}
      <ConfirmDialog
        open={!!pendingTest}
        title={
          pendingTest?.kind === 'video'
            ? 'Run a real video generation?'
            : 'Run a real image generation?'
        }
        message={
          pendingTest
            ? `Testing "${pendingTest.code}" on ${pendingTest.providerName}. ${
                pendingTest.kind === 'video' ? VIDEO_TEST_COST_NOTE : IMAGE_TEST_COST_NOTE
              }`
            : ''
        }
        confirmLabel={
          pendingTest?.kind === 'video' ? 'Generate 480P Clip & Test' : 'Generate Test Image'
        }
        tone="danger"
        onConfirm={() => pendingTest && void runMediaTest(pendingTest)}
        onCancel={() => setPendingTest(null)}
      />

      {/* Same result modal as the Providers page; footnoted with this probe's cost. */}
      <ProviderTestResultDialog
        result={testResult?.result ?? null}
        footnote={
          testResult?.kind === 'video' ? VIDEO_TEST_COST_NOTE : IMAGE_TEST_COST_NOTE
        }
        onClose={() => setTestResult(null)}
      />
    </div>
  )
}

// =============================================================================
// Shared table/form pieces
// =============================================================================

function NoProvidersHint({
  kind,
  formats,
}: {
  kind: 'image' | 'video' | 'audio'
  formats: readonly string[]
}) {
  return (
    <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200 flex items-start gap-2.5">
      <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
      <div>
        No <strong>{PROVIDER_KIND_LABELS[kind].toLowerCase()}</strong> providers exist yet (accepted formats:{' '}
        {formats.join(', ')}). Create one on the{' '}
        <Link href="/admin/providers" className="underline underline-offset-2 text-amber-100">
          Providers
        </Link>{' '}
        page with kind &quot;{kind}&quot; first — a {kind} model must route through a matching provider.
      </div>
    </div>
  )
}

function EnabledToggle({
  on,
  disabled,
  onChange,
}: {
  on: boolean
  disabled: boolean
  onChange: () => void
}) {
  return (
    <input
      type="checkbox"
      className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
      checked={on}
      disabled={disabled}
      onChange={onChange}
    />
  )
}

function PlanScopeChips({ codes }: { codes: string[] | null | undefined }) {
  if (!codes || codes.length === 0) {
    return <span className="text-slate-400">All plans</span>
  }
  return (
    <span className="flex items-center gap-1 flex-wrap">
      {codes.map((c) => (
        <span
          key={c}
          className="px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-sky-300 font-mono text-[10px]"
        >
          {c}
        </span>
      ))}
    </span>
  )
}

function PlanScopeField({
  value,
  codes,
  onChange,
}: {
  value: string[]
  /** Every plan code, in ladder order, read from GET /admin/plans. */
  codes: string[]
  onChange: (next: string[]) => void
}) {
  return (
    <div>
      <span className="admin-field-label">Allowed Plans (empty = every plan)</span>
      <div className="flex items-center gap-2 flex-wrap mt-1">
        {codes.map((code) => {
          const on = value.includes(code)
          return (
            <button
              key={code}
              type="button"
              onClick={() => onChange(on ? value.filter((c) => c !== code) : [...value, code])}
              className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-medium border transition-all cursor-pointer ${
                on
                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                  : 'bg-white/5 text-slate-400 border-white/10 hover:border-white/20'
              }`}
            >
              {code}
            </button>
          )
        })}
      </div>
      <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">
        Empty means every plan; actual access is still gated by the feature flag.
      </p>
    </div>
  )
}

/**
 * The CUSTOMER-facing credit price — the most prominent field on the form, and
 * deliberately the first one under the identity block.
 */
function CreditsField({
  label,
  hint,
  value,
  error,
  onChange,
}: {
  label: string
  hint: string
  value: string
  error?: string
  onChange: (v: string) => void
}) {
  return (
    <div className="p-3.5 rounded-xl bg-[rgba(137,94,246,0.05)] border border-[rgba(137,94,246,0.25)]">
      <Field label={label}>
        <input
          type="number"
          min={0}
          step={0.01}
          className="admin-input w-full font-mono text-base font-bold text-[var(--green)]"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </Field>
      <p className="text-[10px] text-slate-400 mt-1 mb-0 font-sans">{hint}</p>
      {error && <FieldError text={error} />}
    </div>
  )
}

/**
 * The BUY price: a dollars-per-unit input with the stored micro-cents value
 * shown live underneath, because the column is micro-cents (1e-8 USD) and an
 * operator must be able to see what will actually land in the database.
 */
function CostUsdField({
  label,
  unit,
  value,
  error,
  onChange,
}: {
  label: string
  unit: string
  value: string
  error?: string
  onChange: (v: string) => void
}) {
  const micro = usdTextToMicroCents(value)
  return (
    <div>
      <Field label={label}>
        <div className="relative">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">$</span>
          <input
            type="number"
            min={0}
            step={0.0001}
            className="admin-input w-full font-mono text-xs pl-6"
            placeholder="0.14000000"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      </Field>
      <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">
        stored as cost per {unit} in micro-cents:{' '}
        <span className="text-slate-300">
          {micro === null ? '0 (unset)' : micro.toLocaleString(undefined, { maximumFractionDigits: 0 })}
        </span>{' '}
        — 1 USD = 100,000,000 µ¢, so $0.14 = 14,000,000. Blank or 0 = no recorded cost.
      </p>
      {error && <FieldError text={error} />}
    </div>
  )
}

function FieldError({ text }: { text?: string }) {
  if (!text) return null
  return (
    <div className="text-[11px] font-mono text-rose-400 mt-1 flex items-start gap-1.5">
      <X className="w-3 h-3 flex-shrink-0 mt-0.5" />
      <span>{text}</span>
    </div>
  )
}

function DialogShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string
  subtitle: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" style={{ maxWidth: 880, maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-1">
          <div>
            <h3 style={{ marginTop: 0 }}>{title}</h3>
            <p className="text-xs text-slate-400 m-0">{subtitle}</p>
          </div>
          <button className="p-1.5 rounded-md hover:bg-white/10 text-slate-400" onClick={onClose} aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function CodeField({
  value,
  editing,
  error,
  onChange,
}: {
  value: string
  editing: boolean
  error?: string
  onChange: (v: string) => void
}) {
  return (
    <div>
      <Field label="Code (unique, immutable after create)">
        <input
          className="admin-input w-full font-mono text-xs"
          placeholder="rayu-wan2.7-image"
          value={value}
          disabled={editing}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '-'))}
        />
      </Field>
      {editing ? (
        <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">
          The code is what callers request; delete the row and recreate it to rename.
        </p>
      ) : null}
      <FieldError text={error} />
    </div>
  )
}

function ProviderSelectField({
  value,
  providers,
  kind,
  error,
  onChange,
}: {
  value: number
  providers: Provider[]
  kind: 'image' | 'video' | 'audio'
  error?: string
  onChange: (id: number) => void
}) {
  return (
    <div>
      <Field label={`Provider (${kind}-kind only)`}>
        <select
          className="admin-select w-full text-xs"
          value={value || ''}
          onChange={(e) => onChange(Number(e.target.value))}
        >
          <option value="" disabled>
            Select a provider…
          </option>
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label} · {PROVIDER_FORMAT_LABELS[p.format]}
              {p.enabled ? '' : ' (disabled)'}
            </option>
          ))}
        </select>
      </Field>
      <FieldError text={error} />
    </div>
  )
}

function ParamsField({
  value,
  error,
  onChange,
}: {
  value: string
  error?: string
  onChange: (v: string) => void
}) {
  return (
    <div>
      <Field label="Default Parameters (JSON, blank = none)">
        <textarea
          className="admin-input w-full min-h-20 font-mono text-xs resize-y"
          placeholder='{"prompt_extend": true}'
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </Field>
      <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">Sent upstream whenever the caller omits the value.</p>
      <FieldError text={error} />
    </div>
  )
}

function ServerErrorBanner({ text }: { text: string }) {
  if (!text) return null
  return (
    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-start gap-2.5 font-mono">
      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
      <span className="break-words">{text}</span>
    </div>
  )
}

function IntField({
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  error,
  onChange,
}: {
  label: string
  hint?: string
  value: number
  min: number
  max: number
  step?: number
  error?: string
  onChange: (v: number) => void
}) {
  return (
    <div>
      <Field label={label}>
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          className="admin-input w-full font-mono text-xs"
          value={Number.isFinite(value) ? value : ''}
          onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
        />
      </Field>
      {hint && <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">{hint}</p>}
      <FieldError text={error} />
    </div>
  )
}

// =============================================================================
// Images tab
// =============================================================================

function ImageCatalogTab({
  images,
  providers,
  msg,
  busy,
  canEdit,
  onCreate,
  onEdit,
  onDelete,
  onToggle,
  onTest,
}: {
  images: ImageModel[]
  providers: Provider[]
  msg: Record<string, string>
  busy: Record<string, boolean>
  canEdit: boolean
  onCreate: () => void
  onEdit: (m: ImageModel) => void
  onDelete: (m: ImageModel) => void
  onToggle: (m: ImageModel) => void
  onTest: (m: ImageModel) => void
}) {
  return (
    <Panel
      title="Image Models"
      subtitle="Billed per generated image at POST /v1/images/generations. Credits/image is what the customer pays."
      right={
        canEdit ? (
          <button
            className="btn-primary inline-flex items-center gap-1.5 text-xs py-2 px-3.5"
            onClick={onCreate}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Image Model</span>
          </button>
        ) : undefined
      }
    >
      <div className="mb-3 flex items-center gap-2 flex-wrap text-xs text-slate-400 font-mono">
        <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
        <span>{providers.length} image-kind {providers.length === 1 ? 'provider' : 'providers'} available</span>
        <MsgLine text={msg['dialog:images']} />
      </div>
      {providers.length === 0 && (
        <div className="mb-4">
          <NoProvidersHint kind="image" formats={['openai_images', 'dashscope_multimodal']} />
        </div>
      )}

      {images.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-xs font-mono text-slate-400 flex items-center gap-2">
          <Info className="w-4 h-4 text-sky-400 flex-shrink-0" />
          <span>No hosted image models yet. The first one needs an image-kind provider (see Providers page).</span>
        </div>
      ) : (
        <div className="table-scroll au-stage au-table-wrap border border-white/10 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                <th className="py-2.5 px-3 w-10 text-center">Live</th>
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Customer Name</th>
                <th className="py-2.5 px-3">Provider</th>
                <th className="py-2.5 px-3">Upstream Model ID</th>
                <th className="py-2.5 px-2.5 text-right">Credits / image</th>
                <th className="py-2.5 px-2.5 text-right">Buy / image</th>
                <th className="py-2.5 px-3">Plans</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {images.map((m) => (
                <tr key={m.code} className="hover:bg-white/[0.02] transition-colors align-top">
                  <td className="py-2 px-3 text-center">
                    <EnabledToggle on={m.enabled} disabled={!canEdit || !!busy[`img:${m.code}`]} onChange={() => onToggle(m)} />
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-emerald-400 font-semibold">{m.code}</span>
                      <ModelDiscountBadge discountPercent={m.discountPercent} />
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      n≤{m.maxImagesPerRequest} · {m.defaultSize ?? 'upstream size'}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-slate-200">{m.label}</td>
                  <td className="py-2 px-3">
                    <div className="text-slate-300 font-mono">{m.provider?.label ?? m.provider?.name ?? `#${m.providerId}`}</div>
                    {m.provider && (
                      <div className="text-[10px] text-slate-500 font-mono">{PROVIDER_FORMAT_LABELS[m.provider.format]}</div>
                    )}
                  </td>
                  <td className="py-2 px-3 font-mono text-slate-300">{m.upstreamModelId}</td>
                  <td className="py-2 px-2.5 text-right">
                    <div className="font-mono text-[var(--green)] font-bold text-sm">{fmtCredits(m.creditsPerImage)}</div>
                    {normalizeDiscountPercent(m.discountPercent) > 0 && (
                      <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                        {normalizeDiscountPercent(m.discountPercent) === 100
                          ? 'eff free (0 cr)'
                          : `eff ${fmtCredits(applyDiscountPreview(m.creditsPerImage, m.discountPercent))}`}
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-2.5 text-right">
                    <div className="font-mono text-slate-200">{fmtUsd(m.costPerImageMicroCents)}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{fmtMicroCents(m.costPerImageMicroCents)} µ¢</div>
                  </td>
                  <td className="py-2 px-3">
                    <PlanScopeChips codes={m.allowedPlanCodes} />
                  </td>
                  <td className="py-2 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        onClick={() => onTest(m)}
                        disabled={!!busy[`test:${m.code}`]}
                        title="Live test — generates one REAL image at the provider's cost (no Rayu credits)"
                      >
                        <Play className="w-3 h-3" />
                        <span>{busy[`test:${m.code}`] ? 'Testing…' : 'Test'}</span>
                      </button>
                      {canEdit && (
                        <>
                          <button
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                            onClick={() => onEdit(m)}
                            title="Edit"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors"
                            onClick={() => onDelete(m)}
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                    <MsgLine text={msg[`img:${m.code}`]} block />
                    <MsgLine text={msg[`test:${m.code}`]} block />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  )
}

// =============================================================================
// Video tab
// =============================================================================

function VideoCatalogTab({
  videos,
  providers,
  msg,
  busy,
  canEdit,
  onCreate,
  onEdit,
  onDelete,
  onToggle,
  onTest,
}: {
  videos: VideoModel[]
  providers: Provider[]
  msg: Record<string, string>
  busy: Record<string, boolean>
  canEdit: boolean
  onCreate: () => void
  onEdit: (m: VideoModel) => void
  onDelete: (m: VideoModel) => void
  onToggle: (m: VideoModel) => void
  onTest: (m: VideoModel) => void
}) {
  return (
    <Panel
      title="Video Models"
      subtitle="Async submit-and-poll tasks billed per generated SECOND. One row per resolution tier (480P/720P/1080P)."
      right={
        canEdit ? (
          <button
            className="btn-primary inline-flex items-center gap-1.5 text-xs py-2 px-3.5"
            onClick={onCreate}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Video Model</span>
          </button>
        ) : undefined
      }
    >
      <div className="mb-3 flex items-center gap-2 flex-wrap text-xs text-slate-400 font-mono">
        <VideoIcon className="w-3.5 h-3.5 text-emerald-400" />
        <span>{providers.length} video-kind {providers.length === 1 ? 'provider' : 'providers'} available</span>
        <MsgLine text={msg['dialog:video']} />
      </div>
      {providers.length === 0 && (
        <div className="mb-4">
          <NoProvidersHint kind="video" formats={['dashscope_video']} />
        </div>
      )}

      {videos.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-xs font-mono text-slate-400 flex items-center gap-2">
          <Info className="w-4 h-4 text-sky-400 flex-shrink-0" />
          <span>No hosted video models yet. The first one needs a video-kind provider (see Providers page).</span>
        </div>
      ) : (
        <div className="table-scroll au-stage au-table-wrap border border-white/10 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                <th className="py-2.5 px-3 w-10 text-center">Live</th>
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Customer Name</th>
                <th className="py-2.5 px-3">Provider</th>
                <th className="py-2.5 px-3">Upstream Model ID</th>
                <th className="py-2.5 px-2.5 text-right">Credits / sec</th>
                <th className="py-2.5 px-3">Default clip</th>
                <th className="py-2.5 px-2.5 text-right">Buy / sec</th>
                <th className="py-2.5 px-3">Plans</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {videos.map((m) => (
                <tr key={m.code} className="hover:bg-white/[0.02] transition-colors align-top">
                  <td className="py-2 px-3 text-center">
                    <EnabledToggle on={m.enabled} disabled={!canEdit || !!busy[`vid:${m.code}`]} onChange={() => onToggle(m)} />
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-emerald-400 font-semibold">{m.code}</span>
                      <ModelDiscountBadge discountPercent={m.discountPercent} />
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      {(m.capabilities && m.capabilities.length ? m.capabilities : ['text2video']).join(' + ')}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-slate-200">{m.label}</td>
                  <td className="py-2 px-3">
                    <div className="text-slate-300 font-mono">{m.provider?.label ?? m.provider?.name ?? `#${m.providerId}`}</div>
                    {m.provider && (
                      <div className="text-[10px] text-slate-500 font-mono">{PROVIDER_FORMAT_LABELS[m.provider.format]}</div>
                    )}
                  </td>
                  <td className="py-2 px-3 font-mono text-slate-300">{m.upstreamModelId}</td>
                  <td className="py-2 px-2.5 text-right">
                    <div className="font-mono text-[var(--green)] font-bold text-sm">{fmtCredits(m.creditsPerSecond)}</div>
                    {/* Real-world cost line: a rate alone hides what a clip costs. */}
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      ≈ {fmtCredits(m.creditsPerSecond * m.defaultDurationSeconds)} / {m.defaultDurationSeconds}s clip
                    </div>
                    {normalizeDiscountPercent(m.discountPercent) > 0 && (
                      <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                        {normalizeDiscountPercent(m.discountPercent) === 100
                          ? 'eff free (0 cr)'
                          : `eff ${fmtCredits(applyDiscountPreview(m.creditsPerSecond, m.discountPercent))}/s`}
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-3">
                    <div className="font-mono text-slate-300">
                      {m.defaultResolution} · {m.defaultDurationSeconds}s
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">max {m.maxDurationSeconds}s</div>
                  </td>
                  <td className="py-2 px-2.5 text-right">
                    <div className="font-mono text-slate-200">{fmtUsd(m.costPerSecondMicroCents)}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{fmtMicroCents(m.costPerSecondMicroCents)} µ¢</div>
                  </td>
                  <td className="py-2 px-3">
                    <PlanScopeChips codes={m.allowedPlanCodes} />
                  </td>
                  <td className="py-2 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        onClick={() => onTest(m)}
                        disabled={!!busy[`test:${m.code}`]}
                        title="Live test — renders one REAL 1-second 480P video at the provider's cost; can take minutes (no Rayu credits)"
                      >
                        <Play className="w-3 h-3" />
                        <span>{busy[`test:${m.code}`] ? 'Rendering…' : 'Test'}</span>
                      </button>
                      {canEdit && (
                        <>
                          <button
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                            onClick={() => onEdit(m)}
                            title="Edit"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors"
                            onClick={() => onDelete(m)}
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                    <MsgLine text={msg[`vid:${m.code}`]} block />
                    <MsgLine text={msg[`test:${m.code}`]} block />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  )
}

function MsgLine({ text, block }: { text?: string; block?: boolean }) {
  if (!text) return null
  const bad = /error|fail|collision|already exists|must|required/i.test(text)
  return (
    <div
      className={`${block ? 'mt-1.5' : ''} text-[11px] font-mono ${
        bad ? 'text-rose-400' : 'text-emerald-400'
      }`}
    >
      {text}
    </div>
  )
}

// =============================================================================
// Image model dialog
// =============================================================================

type FieldErrors = Record<string, string>

function validateImageDraft(draft: ImageDraft, editing: boolean): FieldErrors {
  const errs: FieldErrors = {}
  if (!editing) {
    const code = validateText(draft.code, 'code', 64)
    if (code) errs.code = code
  }
  const label = validateText(draft.label, 'label', 128)
  if (label) errs.label = label
  const provider = validateProviderSelection(draft.providerId)
  if (provider) errs.providerId = provider
  const upstream = validateText(draft.upstreamModelId, 'upstreamModelId', 128)
  if (upstream) errs.upstreamModelId = upstream
  const credits = validateCredits(draft.creditsPerImage, 'image')
  if (credits) errs.creditsPerImage = credits
  const cost = validateCostUsd(draft.costUsdPerImage)
  if (cost) errs.cost = cost
  const discount = validateDiscountPercent(draft.discountPercent)
  if (discount) errs.discountPercent = discount
  if (
    !Number.isInteger(draft.maxImagesPerRequest) ||
    draft.maxImagesPerRequest < 1 ||
    draft.maxImagesPerRequest > MAX_IMAGES_PER_REQUEST
  ) {
    errs.maxImagesPerRequest = `must be an integer between 1 and ${MAX_IMAGES_PER_REQUEST}`
  }
  const size = validateDefaultSize(draft.defaultSize)
  if (size) errs.defaultSize = size
  const params = validateJsonParams(draft.defaultParams)
  if (params) errs.defaultParams = params
  const sort = validateSortOrder(draft.sortOrder)
  if (sort) errs.sortOrder = sort
  return errs
}

function ImageModelDialog({
  apiFetch,
  state,
  providers,
  planCodes,
  onClose,
  onSaved,
}: {
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  state: { draft: ImageDraft; editing: ImageModel | null }
  providers: Provider[]
  planCodes: string[]
  onClose: () => void
  onSaved: (what: string) => Promise<void>
}) {
  const [draft, setDraft] = useState<ImageDraft>(state.draft)
  const [errs, setErrs] = useState<FieldErrors>({})
  const [serverError, setServerError] = useState('')
  const [working, setWorking] = useState(false)
  const editing = state.editing

  function patch(p: Partial<ImageDraft>) {
    setDraft((d) => ({ ...d, ...p }))
  }

  const costMicro = usdTextToMicroCents(draft.costUsdPerImage) ?? 0

  async function submit() {
    const errors = validateImageDraft(draft, !!editing)
    setErrs(errors)
    setServerError('')
    if (Object.keys(errors).length > 0) {
      setServerError('Fix the highlighted fields — nothing was saved.')
      return
    }
    setWorking(true)
    const body = {
      label: draft.label.trim(),
      providerId: draft.providerId,
      upstreamModelId: draft.upstreamModelId.trim(),
      creditsPerImage: Number(draft.creditsPerImage),
      costPerImageMicroCents: costMicro,
      discountPercent: draft.discountPercent,
      maxImagesPerRequest: draft.maxImagesPerRequest,
      defaultSize: draft.defaultSize.trim() === '' ? null : draft.defaultSize.trim(),
      defaultParams: draft.defaultParams.trim() === '' ? null : JSON.parse(draft.defaultParams),
      allowedPlanCodes: draft.allowedPlanCodes,
      sortOrder: draft.sortOrder,
      enabled: draft.enabled,
    }
    const res = editing
      ? await apiFetch(`/admin/image-models/${editing.code}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        })
      : await apiFetch('/admin/image-models', {
          method: 'POST',
          body: JSON.stringify({ ...body, code: draft.code.trim() }),
        })
    setWorking(false)
    if (!res.ok) {
      setServerError(collisionAwareError(res, await errorText(res)))
      return
    }
    await onSaved(editing ? `Image model "${editing.code}"` : `Image model "${draft.code.trim()}"`)
  }

  return (
    <DialogShell
      title={editing ? `Edit image model — ${editing.code}` : 'New hosted image model'}
      subtitle="Routed through an image-kind provider and billed per generated image."
      onClose={onClose}
    >
      <div className="space-y-4 mt-3">
        <ServerErrorBanner text={serverError} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <CodeField value={draft.code} editing={!!editing} error={errs.code} onChange={(v) => patch({ code: v })} />
          <div>
            <Field label="Customer Name (label)">
              <input
                className="admin-input w-full font-sans text-xs"
                placeholder="Wan 2.7 Image"
                value={draft.label}
                onChange={(e) => patch({ label: e.target.value })}
              />
            </Field>
            <FieldError text={errs.label} />
          </div>
          <ProviderSelectField
            value={draft.providerId}
            providers={providers}
            kind="image"
            error={errs.providerId}
            onChange={(id) => patch({ providerId: id })}
          />
          <div>
            <Field label="Upstream Model ID (sent verbatim)">
              <input
                className="admin-input w-full font-mono text-xs"
                placeholder="wan2.7-image"
                value={draft.upstreamModelId}
                onChange={(e) => patch({ upstreamModelId: e.target.value })}
              />
            </Field>
            <FieldError text={errs.upstreamModelId} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <CreditsField
            label="Credits per IMAGE (customer price)"
            hint="What a user is charged per generated image. Floats allowed — a realistic price can be a fraction of a credit."
            value={draft.creditsPerImage}
            error={errs.creditsPerImage}
            onChange={(v) => patch({ creditsPerImage: v })}
          />
          <CostUsdField
            label="Buy price per image (USD)"
            unit="image"
            value={draft.costUsdPerImage}
            error={errs.cost}
            onChange={(v) => patch({ costUsdPerImage: v })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
          <DiscountPercentField
            label="Discount (%)"
            value={draft.discountPercent}
            error={errs.discountPercent}
            onChange={(v) => patch({ discountPercent: v })}
          />
          {!validateDiscountPercent(draft.discountPercent) &&
            normalizeDiscountPercent(draft.discountPercent) > 0 &&
            Number(draft.creditsPerImage) > 0 && (
              <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-[11px] font-mono text-emerald-200">
                <div className="font-semibold text-emerald-300">
                  Effective preview ({normalizeDiscountPercent(draft.discountPercent)}% off)
                </div>
                <div className="mt-0.5">
                  {normalizeDiscountPercent(draft.discountPercent) === 100
                    ? '0 credits / image (free) — access, rate & concurrency limits still apply.'
                    : `≈ ${fmtCredits(applyDiscountPreview(Number(draft.creditsPerImage), draft.discountPercent))} credits / image`}
                </div>
              </div>
            )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <IntField
            label="Max images per request (n cap)"
            hint="Hard cap enforced by the gateway before any upstream call. 1–10. Wan 2.7 models accept at most 4."
            value={draft.maxImagesPerRequest}
            min={1}
            max={MAX_IMAGES_PER_REQUEST}
            error={errs.maxImagesPerRequest}
            onChange={(v) => patch({ maxImagesPerRequest: v })}
          />
          <div>
            <Field label="Default Size (optional)">
              <input
                className="admin-input w-full font-mono text-xs"
                placeholder="1024x1024"
                value={draft.defaultSize}
                onChange={(e) => patch({ defaultSize: e.target.value })}
              />
            </Field>
            <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">WxH, 256–4096 per side, aspect within 1:8..8:1. Blank = upstream decides.</p>
            <FieldError text={errs.defaultSize} />
          </div>
          <IntField
            label="Sort Order"
            hint="Display order; 0–100,000. The lowest-sorted model is the default the CLI and VS Code use for signed-in users."
            value={draft.sortOrder}
            min={0}
            max={MAX_MEDIA_SORT_ORDER}
            error={errs.sortOrder}
            onChange={(v) => patch({ sortOrder: v })}
          />
        </div>

        <ParamsField value={draft.defaultParams} error={errs.defaultParams} onChange={(v) => patch({ defaultParams: v })} />
        <PlanScopeField
          value={draft.allowedPlanCodes}
          codes={planCodes}
          onChange={(v) => patch({ allowedPlanCodes: v })}
        />

        <label className="flex items-center gap-2 cursor-pointer font-sans text-xs text-slate-300">
          <input
            type="checkbox"
            className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
            checked={draft.enabled}
            onChange={(e) => patch({ enabled: e.target.checked })}
          />
          <span>Enabled (visible to users immediately)</span>
        </label>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
          <button className="btn-ghost text-xs" onClick={onClose} disabled={working}>
            Cancel
          </button>
          <button className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4" disabled={working} onClick={submit}>
            <Check className="w-4 h-4" />
            <span>{working ? 'Saving…' : editing ? 'Save Changes' : 'Create Image Model'}</span>
          </button>
        </div>
      </div>
    </DialogShell>
  )
}

// =============================================================================
// Video model dialog
// =============================================================================

function validateVideoDraft(draft: VideoDraft, editing: boolean): FieldErrors {
  const errs: FieldErrors = {}
  if (!editing) {
    const code = validateText(draft.code, 'code', 64)
    if (code) errs.code = code
  }
  const label = validateText(draft.label, 'label', 128)
  if (label) errs.label = label
  const provider = validateProviderSelection(draft.providerId)
  if (provider) errs.providerId = provider
  const upstream = validateText(draft.upstreamModelId, 'upstreamModelId', 128)
  if (upstream) errs.upstreamModelId = upstream
  const credits = validateCredits(draft.creditsPerSecond, 'second')
  if (credits) errs.creditsPerSecond = credits
  const cost = validateCostUsd(draft.costUsdPerSecond)
  if (cost) errs.cost = cost
  const discount = validateDiscountPercent(draft.discountPercent)
  if (discount) errs.discountPercent = discount
  if (!(VIDEO_RESOLUTIONS as readonly string[]).includes(draft.defaultResolution)) {
    errs.defaultResolution = `must be one of: ${VIDEO_RESOLUTIONS.join(', ')}`
  }
  if (
    !Number.isInteger(draft.defaultDurationSeconds) ||
    draft.defaultDurationSeconds < MIN_DURATION_SECONDS ||
    draft.defaultDurationSeconds > MAX_DURATION_SECONDS
  ) {
    errs.defaultDurationSeconds = `must be an integer between ${MIN_DURATION_SECONDS} and ${MAX_DURATION_SECONDS}`
  }
  if (
    !Number.isInteger(draft.maxDurationSeconds) ||
    draft.maxDurationSeconds < MIN_DURATION_SECONDS ||
    draft.maxDurationSeconds > MAX_DURATION_SECONDS
  ) {
    errs.maxDurationSeconds = `must be an integer between ${MIN_DURATION_SECONDS} and ${MAX_DURATION_SECONDS}`
  }
  if (
    !errs.defaultDurationSeconds &&
    !errs.maxDurationSeconds &&
    draft.defaultDurationSeconds > draft.maxDurationSeconds
  ) {
    errs.defaultDurationSeconds = 'default clip length must not exceed the maximum'
  }
  if (draft.capabilities.length === 0) {
    errs.capabilities =
      'capabilities must not be empty: a model with no input mode is billed and enabled but invisible to the CLI'
  }
  const params = validateJsonParams(draft.defaultParams)
  if (params) errs.defaultParams = params
  const sort = validateSortOrder(draft.sortOrder)
  if (sort) errs.sortOrder = sort
  return errs
}

function VideoModelDialog({
  apiFetch,
  state,
  providers,
  planCodes,
  onClose,
  onSaved,
}: {
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  state: { draft: VideoDraft; editing: VideoModel | null }
  providers: Provider[]
  planCodes: string[]
  onClose: () => void
  onSaved: (what: string) => Promise<void>
}) {
  const [draft, setDraft] = useState<VideoDraft>(state.draft)
  const [errs, setErrs] = useState<FieldErrors>({})
  const [serverError, setServerError] = useState('')
  const [working, setWorking] = useState(false)
  const editing = state.editing

  function patch(p: Partial<VideoDraft>) {
    setDraft((d) => ({ ...d, ...p }))
  }

  const costMicro = usdTextToMicroCents(draft.costUsdPerSecond) ?? 0
  const credits = Number(draft.creditsPerSecond)
  const clipCredits =
    Number.isFinite(credits) && credits > 0 && Number.isFinite(draft.defaultDurationSeconds)
      ? credits * draft.defaultDurationSeconds
      : null

  async function submit() {
    const errors = validateVideoDraft(draft, !!editing)
    setErrs(errors)
    setServerError('')
    if (Object.keys(errors).length > 0) {
      setServerError('Fix the highlighted fields — nothing was saved.')
      return
    }
    setWorking(true)
    const body = {
      label: draft.label.trim(),
      providerId: draft.providerId,
      upstreamModelId: draft.upstreamModelId.trim(),
      creditsPerSecond: Number(draft.creditsPerSecond),
      costPerSecondMicroCents: costMicro,
      discountPercent: draft.discountPercent,
      defaultResolution: draft.defaultResolution,
      defaultDurationSeconds: draft.defaultDurationSeconds,
      maxDurationSeconds: draft.maxDurationSeconds,
      defaultParams: draft.defaultParams.trim() === '' ? null : JSON.parse(draft.defaultParams),
      capabilities: draft.capabilities,
      allowedPlanCodes: draft.allowedPlanCodes,
      sortOrder: draft.sortOrder,
      enabled: draft.enabled,
    }
    const res = editing
      ? await apiFetch(`/admin/video-models/${editing.code}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        })
      : await apiFetch('/admin/video-models', {
          method: 'POST',
          body: JSON.stringify({ ...body, code: draft.code.trim() }),
        })
    setWorking(false)
    if (!res.ok) {
      setServerError(collisionAwareError(res, await errorText(res)))
      return
    }
    await onSaved(editing ? `Video model "${editing.code}"` : `Video model "${draft.code.trim()}"`)
  }

  return (
    <DialogShell
      title={editing ? `Edit video model — ${editing.code}` : 'New hosted video model'}
      subtitle="Async DashScope-style task, billed per generated second. One row per resolution tier."
      onClose={onClose}
    >
      <div className="space-y-4 mt-3">
        <ServerErrorBanner text={serverError} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <CodeField value={draft.code} editing={!!editing} error={errs.code} onChange={(v) => patch({ code: v })} />
          <div>
            <Field label="Customer Name (label)">
              <input
                className="admin-input w-full font-sans text-xs"
                placeholder="Wan 3 Video 720P"
                value={draft.label}
                onChange={(e) => patch({ label: e.target.value })}
              />
            </Field>
            <FieldError text={errs.label} />
          </div>
          <ProviderSelectField
            value={draft.providerId}
            providers={providers}
            kind="video"
            error={errs.providerId}
            onChange={(id) => patch({ providerId: id })}
          />
          <div>
            <Field label="Upstream Model ID (sent verbatim)">
              <input
                className="admin-input w-full font-mono text-xs"
                placeholder="wan3.0-video"
                value={draft.upstreamModelId}
                onChange={(e) => patch({ upstreamModelId: e.target.value })}
              />
            </Field>
            <FieldError text={errs.upstreamModelId} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <CreditsField
              label="Credits per SECOND (customer price)"
              hint="What a user is charged for every generated second of video."
              value={draft.creditsPerSecond}
              error={errs.creditsPerSecond}
              onChange={(v) => patch({ creditsPerSecond: v })}
            />
            {/* The real-world cost, not just the rate. */}
            <p className="text-[11px] text-slate-300 mt-1.5 mb-0 font-mono flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-[var(--green)]" />
              {clipCredits !== null ? (
                <span>
                  ≈ <strong className="text-[var(--green)]">{fmtCredits(clipCredits)} credits</strong> per{' '}
                  {draft.defaultDurationSeconds}s clip at {draft.defaultResolution}
                </span>
              ) : (
                <span>Enter a positive credits/second to see the per-clip cost.</span>
              )}
            </p>
          </div>
          <CostUsdField
            label="Buy price per second (USD)"
            unit="second"
            value={draft.costUsdPerSecond}
            error={errs.cost}
            onChange={(v) => patch({ costUsdPerSecond: v })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
          <DiscountPercentField
            label="Discount (%)"
            value={draft.discountPercent}
            error={errs.discountPercent}
            onChange={(v) => patch({ discountPercent: v })}
          />
          {!validateDiscountPercent(draft.discountPercent) &&
            normalizeDiscountPercent(draft.discountPercent) > 0 &&
            clipCredits !== null && (
              <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-[11px] font-mono text-emerald-200">
                <div className="font-semibold text-emerald-300">
                  Effective preview ({normalizeDiscountPercent(draft.discountPercent)}% off)
                </div>
                <div className="mt-0.5">
                  {normalizeDiscountPercent(draft.discountPercent) === 100
                    ? '0 credits / second (free) — access, rate & concurrency limits still apply.'
                    : `≈ ${fmtCredits(applyDiscountPreview(credits, draft.discountPercent))} credits/s (${fmtCredits(applyDiscountPreview(clipCredits, draft.discountPercent))} per ${draft.defaultDurationSeconds}s clip)`}
                </div>
              </div>
            )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <Field label="Default Resolution">
              <select
                className="admin-select w-full text-xs"
                value={draft.defaultResolution}
                onChange={(e) => patch({ defaultResolution: e.target.value as VideoResolution })}
              >
                {VIDEO_RESOLUTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </Field>
            <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">DashScope prices each tier separately — add one row per tier.</p>
            <FieldError text={errs.defaultResolution} />
          </div>
          <IntField
            label="Default Duration (seconds)"
            hint="1–30; the clip length applied when the caller omits one."
            value={draft.defaultDurationSeconds}
            min={MIN_DURATION_SECONDS}
            max={MAX_DURATION_SECONDS}
            error={errs.defaultDurationSeconds}
            onChange={(v) => patch({ defaultDurationSeconds: v })}
          />
          <IntField
            label="Max Duration (seconds)"
            hint="1–30; must be ≥ the default."
            value={draft.maxDurationSeconds}
            min={MIN_DURATION_SECONDS}
            max={MAX_DURATION_SECONDS}
            error={errs.maxDurationSeconds}
            onChange={(v) => patch({ maxDurationSeconds: v })}
          />
        </div>

        <div>
          <span className="admin-field-label">Capabilities (input modes) — at least one required</span>
          <div className="flex items-center gap-2 flex-wrap mt-1">
            {VIDEO_MODEL_CAPABILITIES.map((cap) => {
              const on = draft.capabilities.includes(cap)
              return (
                <button
                  key={cap}
                  type="button"
                  onClick={() =>
                    patch({
                      capabilities: on
                        ? draft.capabilities.filter((c) => c !== cap)
                        : [...draft.capabilities, cap],
                    })
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-medium border transition-all cursor-pointer ${
                    on
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-[0_0_10px_rgba(137,94,246,0.15)]'
                      : 'bg-white/5 text-slate-400 border-white/10 hover:border-white/20'
                  }`}
                >
                  {cap}
                </button>
              )
            })}
          </div>
          <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono flex items-center gap-1">
            <MonitorPlay className="w-3 h-3" />
            image2video models accept reference images; the CLI only offers entries that declare at least one mode.
          </p>
          <FieldError text={errs.capabilities} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <ParamsField value={draft.defaultParams} error={errs.defaultParams} onChange={(v) => patch({ defaultParams: v })} />
          <IntField
            label="Sort Order"
            hint="Display order; 0–100,000. The lowest-sorted model is the default the CLI and VS Code use for signed-in users."
            value={draft.sortOrder}
            min={0}
            max={MAX_MEDIA_SORT_ORDER}
            error={errs.sortOrder}
            onChange={(v) => patch({ sortOrder: v })}
          />
        </div>

        <PlanScopeField
          value={draft.allowedPlanCodes}
          codes={planCodes}
          onChange={(v) => patch({ allowedPlanCodes: v })}
        />

        <label className="flex items-center gap-2 cursor-pointer font-sans text-xs text-slate-300">
          <input
            type="checkbox"
            className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
            checked={draft.enabled}
            onChange={(e) => patch({ enabled: e.target.checked })}
          />
          <span>Enabled (visible to users immediately)</span>
        </label>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
          <button className="btn-ghost text-xs" onClick={onClose} disabled={working}>
            Cancel
          </button>
          <button className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4" disabled={working} onClick={submit}>
            <Check className="w-4 h-4" />
            <span>{working ? 'Saving…' : editing ? 'Save Changes' : 'Create Video Model'}</span>
          </button>
        </div>
      </div>
    </DialogShell>
  )
}

// =============================================================================
// OCR tab (read-only list + discount-only edit)
// =============================================================================

function OcrCatalogTab({
  models,
  loadError,
  msg,
  canEdit,
  onEditDiscount,
}: {
  models: OcrModel[]
  loadError: string
  msg: Record<string, string>
  canEdit: boolean
  onEditDiscount: (m: OcrModel) => void
}) {
  return (
    <Panel
      title="OCR Models"
      subtitle="Document extraction models proxied at POST /v1/ocr (per page or per token). Base rates stay intact; edit discount percentages here."
    >
      <div className="mb-3 flex items-center gap-2 flex-wrap text-xs text-slate-400 font-mono">
        <span>{models.length} OCR {models.length === 1 ? 'model' : 'models'} loaded</span>
        <MsgLine text={msg['dialog:ocr']} />
      </div>

      {loadError ? (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-400" />
          <span>{loadError}</span>
        </div>
      ) : models.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-xs font-mono text-slate-400 flex items-center gap-2">
          <Info className="w-4 h-4 text-sky-400 flex-shrink-0" />
          <span>No hosted OCR models are configured yet.</span>
        </div>
      ) : (
        <div className="table-scroll au-stage au-table-wrap border border-white/10 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                <th className="py-2.5 px-3 w-12 text-center">Live</th>
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Customer Name</th>
                <th className="py-2.5 px-3">Provider</th>
                <th className="py-2.5 px-3">Upstream Model ID</th>
                <th className="py-2.5 px-2.5 text-right">Credits</th>
                <th className="py-2.5 px-3">Plans</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {models.map((m) => {
                const discount = normalizeDiscountPercent(m.discountPercent)
                const isPage = m.billingUnit === 'page'
                return (
                  <tr key={m.code} className="hover:bg-white/[0.02] transition-colors align-top">
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${
                          m.enabled ? 'bg-emerald-400' : 'bg-slate-600'
                        }`}
                        title={m.enabled ? 'Enabled' : 'Disabled'}
                      />
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-emerald-400 font-semibold">{m.code}</span>
                        <ModelDiscountBadge discountPercent={discount} />
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        {isPage ? 'per page' : 'per token'}
                      </div>
                    </td>
                    <td className="py-2 px-3 text-slate-200">{m.label}</td>
                    <td className="py-2 px-3">
                      <div className="text-slate-300 font-mono">
                        {m.provider?.label ?? m.provider?.name ?? `#${m.providerId}`}
                      </div>
                      {m.provider && (
                        <div className="text-[10px] text-slate-500 font-mono">
                          {PROVIDER_FORMAT_LABELS[m.provider.format]}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-300">{m.upstreamModelId}</td>
                    <td className="py-2 px-2.5 text-right font-mono whitespace-nowrap">
                      {isPage ? (
                        <>
                          <div className="text-[var(--green)] font-bold text-sm">
                            {fmtCredits(m.creditsPerPage)} / page
                          </div>
                          {discount > 0 && (
                            <div className="text-[10px] text-emerald-400 mt-0.5">
                              {discount === 100
                                ? 'eff free (0 cr)'
                                : `eff ${fmtCredits(applyDiscountPreview(m.creditsPerPage, discount))} / page`}
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="text-[var(--green)] font-bold">
                            {fmtCredits(m.inputCreditsPer1M)} · {fmtCredits(m.outputCreditsPer1M)} / 1M
                          </div>
                          {m.cacheReadCreditsPer1M != null && (
                            <div className="text-[10px] text-slate-500">
                              cache {fmtCredits(m.cacheReadCreditsPer1M)}
                            </div>
                          )}
                          {discount > 0 && (
                            <div className="text-[10px] text-emerald-400 mt-0.5">
                              {discount === 100
                                ? 'eff free (0 cr)'
                                : `eff ${fmtCredits(applyDiscountPreview(m.inputCreditsPer1M, discount))} · ${fmtCredits(applyDiscountPreview(m.outputCreditsPer1M, discount))} / 1M`}
                            </div>
                          )}
                        </>
                      )}
                    </td>
                    <td className="py-2 px-3">
                      <PlanScopeChips codes={m.allowedPlanCodes} />
                    </td>
                    <td className="py-2 px-3 text-right">
                      {canEdit && (
                        <button
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                          onClick={() => onEditDiscount(m)}
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit discount</span>
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  )
}

function OcrDiscountDialog({
  apiFetch,
  model,
  onClose,
  onSaved,
}: {
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  model: OcrModel
  onClose: () => void
  onSaved: (what: string) => Promise<void>
}) {
  const [discountPercent, setDiscountPercent] = useState<number>(
    normalizeDiscountPercent(model.discountPercent),
  )
  const [serverError, setServerError] = useState('')
  const [working, setWorking] = useState(false)
  const validationError = validateDiscountPercent(discountPercent)
  const effectiveDiscount = normalizeDiscountPercent(discountPercent)
  const isPage = model.billingUnit === 'page'

  async function submit() {
    setServerError('')
    if (validationError) {
      setServerError('Fix the highlighted fields — nothing was saved.')
      return
    }
    setWorking(true)
    const res = await apiFetch(`/admin/ocr-models/${encodeURIComponent(model.code)}`, {
      method: 'PATCH',
      body: JSON.stringify({ discountPercent }),
    })
    setWorking(false)
    if (!res.ok) {
      setServerError(await errorText(res))
      return
    }
    await onSaved(`OCR model "${model.code}" discount`)
  }

  return (
    <DialogShell
      title={`Edit OCR discount — ${model.code}`}
      subtitle={`${model.label} · ${isPage ? 'Billed per page' : 'Billed per token'}. Only discountPercent is updated; base rates remain unchanged.`}
      onClose={onClose}
    >
      <div className="space-y-4 mt-3">
        <ServerErrorBanner text={serverError} />

        <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs font-mono text-slate-300">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
            Stored base rate
          </div>
          {isPage ? (
            <div>{fmtCredits(model.creditsPerPage)} credits / page</div>
          ) : (
            <div>
              in {fmtCredits(model.inputCreditsPer1M)} · out {fmtCredits(model.outputCreditsPer1M)}
              {model.cacheReadCreditsPer1M != null
                ? ` · cache ${fmtCredits(model.cacheReadCreditsPer1M)}`
                : ''}{' '}
              credits / 1M tokens
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
          <DiscountPercentField
            label="Discount (%)"
            value={discountPercent}
            error={validationError}
            onChange={setDiscountPercent}
          />
          {!validationError && effectiveDiscount > 0 && (
            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-[11px] font-mono text-emerald-200">
              <div className="font-semibold text-emerald-300">
                Effective preview ({effectiveDiscount}% off)
              </div>
              {effectiveDiscount === 100 ? (
                <div className="mt-0.5">
                  0 credits (free) — access, rate &amp; concurrency limits still apply.
                </div>
              ) : isPage ? (
                <div className="mt-0.5">
                  ≈ {fmtCredits(applyDiscountPreview(model.creditsPerPage, effectiveDiscount))}{' '}
                  credits / page
                </div>
              ) : (
                <div className="mt-0.5">
                  in {fmtCredits(applyDiscountPreview(model.inputCreditsPer1M, effectiveDiscount))} ·
                  out {fmtCredits(applyDiscountPreview(model.outputCreditsPer1M, effectiveDiscount))}
                  {model.cacheReadCreditsPer1M != null
                    ? ` · cache ${fmtCredits(applyDiscountPreview(model.cacheReadCreditsPer1M, effectiveDiscount))}`
                    : ''}{' '}
                  cr/1M
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
          <button className="btn-ghost text-xs" onClick={onClose} disabled={working}>
            Cancel
          </button>
          <button
            className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4 disabled:opacity-50"
            disabled={working || Boolean(validationError)}
            onClick={submit}
          >
            <Check className="w-4 h-4" />
            <span>{working ? 'Saving…' : 'Save Discount'}</span>
          </button>
        </div>
      </div>
    </DialogShell>
  )
}
