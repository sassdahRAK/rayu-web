'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CardSkeleton,
  ConfirmDialog,
  Field,
  Panel,
  SectionHeader,
} from '@/components/admin/ui'
import { gatewayUrl } from '@/lib/config'
import { notifyGatewayConfigChanged, type ConfigChangeReason } from '@/lib/gatewayNotify'
import { formatContextWindow, parseContextWindow } from '../../contextWindow'
import { nameLeaksProvider } from '../../providerName'
import { useAdmin } from '../../AdminProvider'
import {
  HostedModel,
  PROVIDER_AUTH_SCHEMES,
  PROVIDER_FORMAT_LABELS,
  PROVIDER_FORMATS_BY_KIND,
  PROVIDER_KIND_LABELS,
  PROVIDER_KINDS,
  Provider,
  ProviderAuthScheme,
  ProviderFormat,
  ProviderHealth,
  ProviderKeyView,
  ProviderKind,
  ProviderTestResult,
} from '../../types'
import {
  ProviderTestResultDialog,
  StageChecks,
  TestSubject,
  failedTestResult,
  requestProviderTest,
} from '../../providerTest'
import {
  Server,
  KeyRound,
  Cpu,
  Layers,
  Settings,
  Check,
  X,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Play,
  RefreshCw,
  Trash2,
  Plus,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  Info,
  ShieldCheck,
  Sparkles,
  Eye,
  EyeOff,
  Zap,
  Globe,
  Sliders,
  HelpCircle,
} from 'lucide-react'

type ProviderDraft = Omit<Provider, 'id' | 'modelCount'>

const BLANK_PROVIDER: ProviderDraft = {
  name: '',
  label: '',
  kind: 'llm',
  format: 'openai_chat',
  baseUrl: '',
  endpointPath: null,
  authScheme: 'bearer',
  supportsReasoning: false,
  supportsImage: false,
  enabled: true,
}

/** The kind a row carries once the backend has one, defaulting for pre-kind data. */
function providerKind(p: Pick<Provider, 'kind'>): ProviderKind {
  return p.kind ?? 'llm'
}

// Mirrors the backend's FORMAT_DEFAULTS so the form previews what the server will
// fill in when the path/auth fields are left blank.
const FORMAT_DEFAULTS: Record<
  ProviderFormat,
  { endpointPath: string | null; authScheme: ProviderAuthScheme }
> = {
  anthropic_messages: { endpointPath: '/anthropic/v1/messages', authScheme: 'x_api_key' },
  openai_chat: { endpointPath: '/v1/chat/completions', authScheme: 'bearer' },
  openai_responses: { endpointPath: '/v1/responses', authScheme: 'bearer' },
  genai: { endpointPath: null, authScheme: 'x_goog_api_key' },
  bedrock_anthropic: { endpointPath: '/model/{model}/invoke', authScheme: 'bearer' },
  // Kiro / AWS CodeWhisperer: the base URL carries the region and the path is
  // the account root. The gateway adapter owns the wire protocol and headers.
  'kiro-provider': { endpointPath: '/', authScheme: 'bearer' },
  // Both OCR formats reuse their provider's CHAT endpoint — the OCR-ness is in
  // the request body, not the URL.
  ocr_openai_chat: { endpointPath: '/v1/chat/completions', authScheme: 'bearer' },
  ocr_anthropic_messages: { endpointPath: '/v1/messages', authScheme: 'x_api_key' },
  stt_openai_multipart: { endpointPath: '/v1/audio/transcriptions', authScheme: 'bearer' },
  tts_openai_speech: { endpointPath: '/v1/audio/speech', authScheme: 'bearer' },
  realtime_openai_ws: { endpointPath: '/v1/realtime', authScheme: 'bearer' },
  openai_images: { endpointPath: '/v1/images/generations', authScheme: 'bearer' },
  dashscope_multimodal: {
    endpointPath: '/api/v1/services/aigc/multimodal-generation/generation',
    authScheme: 'bearer',
  },
  dashscope_video: {
    endpointPath: '/api/v1/services/aigc/video-generation/video-synthesis',
    authScheme: 'bearer',
  },
}

interface ModelDraft {
  upstreamModelId: string
  code: string
  codeOverridden: boolean
  label: string
  description: string
  contextWindow: number | null
  creditMultiplier: number
  outputCreditMultiplier: number
  cacheReadCreditMultiplier: number
  cacheWriteCreditMultiplier: number
  supportsReasoning: boolean
  supportsImage: boolean
  supportsTools: boolean
}

function draftCode(d: ModelDraft): string {
  return (d.codeOverridden ? d.code : codeFromModelId(d.upstreamModelId)).trim()
}

function blankModel(p?: Provider): ModelDraft {
  return {
    upstreamModelId: '',
    code: '',
    codeOverridden: false,
    label: '',
    description: '',
    contextWindow: null,
    creditMultiplier: 1,
    outputCreditMultiplier: 1,
    cacheReadCreditMultiplier: 0.1,
    cacheWriteCreditMultiplier: 1,
    supportsReasoning: p?.supportsReasoning ?? false,
    supportsImage: p?.supportsImage ?? false,
    supportsTools: true,
  }
}

function codeFromModelId(modelId: string): string {
  return modelId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
}

const FORMAT_REQUIREMENTS: Record<ProviderFormat, string> = {
  anthropic_messages:
    'One fixed URL that accepts an Anthropic Messages POST, with the model in the request BODY ' +
    '(e.g. https://api.deepseek.com + /anthropic/v1/messages). Providers whose Anthropic endpoint ' +
    'puts the model in the PATH — notably AWS Bedrock (/model/{id}/invoke) — cannot be used with ' +
    'this format.',
  openai_chat:
    'Standard /v1/chat/completions POST with the model in the request body. Supports OpenAI, ' +
    'Groq, OpenRouter, Together, Mistral, and any OpenAI-compatible proxy.',
  openai_responses:
    'The /v1/responses format (OpenAI 2024+). Distinct from chat completions; use only for ' +
    'providers explicitly documented as supporting the Responses API.',
  genai:
    'Google Gemini GenAI REST endpoint. The model is embedded in the URL path by the adapter; ' +
    'leave endpoint path blank. API key is sent in the x-goog-api-key header.',
  bedrock_anthropic:
    'AWS Bedrock runtime invoke endpoint. The path must contain {model}, which the adapter ' +
    'replaces with the model id (e.g. /model/{model}/invoke). Note: Bedrock requires an ARN or ' +
    'foundation model identifier; bare foundation id may be refused if throughput isn\'t configured.',
  'kiro-provider':
    'Kiro (AWS CodeWhisperer) hosted endpoint. The Base URL carries the AWS region ' +
    '(https://q.<region>.amazonaws.com) and the endpoint path is fixed to /. Only a ksk_… API ' +
    'key is required — enter it in the API-key step. The gateway adapter builds the request path ' +
    'and all headers; there is no OAuth or browser sign-in.',
  ocr_openai_chat:
    'Any host speaking /v1/chat/completions with an image_url content part (DeepSeek-OCR, ' +
    'GLM-4.6V, Qwen-VL, Grok vision, vLLM, Ollama...). The extraction lives in the request ' +
    'body — the endpoint is the ordinary chat one.',
  ocr_anthropic_messages:
    'Any host speaking Anthropic Messages with an image content block. Same chat-shaped body, ' +
    'served at the /v1/messages endpoint with x-api-key auth.',
  stt_openai_multipart:
    'OpenAI-compatible POST /v1/audio/transcriptions (multipart upload). Covers OpenAI, xAI and ' +
    'Groq transcription and any compatible host. stream=true yields SSE transcript deltas.',
  tts_openai_speech:
    'OpenAI-compatible POST /v1/audio/speech returning raw audio bytes. Covers OpenAI TTS and ' +
    'xAI grok-tts.',
  realtime_openai_ws:
    'The OpenAI Realtime WebSocket surface (/v1/realtime). Live bidirectional audio; the ' +
    'gateway upgrades the connection itself.',
  openai_images:
    'OpenAI-compatible POST /v1/images/generations — synchronous JSON in/out with the result in ' +
    'data[].url or data[].b64_json. Covers OpenAI, Together, Qwen Cloud compatible-mode, and any ' +
    'host implementing that surface. Generate-only.',
  dashscope_multimodal:
    'Alibaba DashScope multimodal-generation surface: synchronous POST with the image result at ' +
    'output.choices[0].message.content. Supports BOTH generation and editing (reference images ' + 'in the message content). Used by the Qwen Token Plan image models.',
  dashscope_video:
    'Alibaba DashScope AIGC video-synthesis task API: POST creates a task (X-DashScope-Async: ' +
    'enable), then GET /api/v1/tasks/{task_id} is polled until SUCCEEDED. Used by the Qwen ' +
    'Token Plan video models.',
}

export default function ProvidersPage() {
  const { apiFetch, token } = useAdmin()
  const [providers, setProviders] = useState<Provider[]>([])
  const [keys, setKeys] = useState<Record<number, ProviderKeyView[]>>({})
  const [models, setModels] = useState<HostedModel[]>([])
  const [health, setHealth] = useState<Record<number, ProviderHealth>>({})
  const [healthError, setHealthError] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<Record<string, boolean>>({})
  const [tests, setTests] = useState<Record<string, ProviderTestResult>>({})
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [newKey, setNewKey] = useState<Record<number, { key: string; label: string }>>({})
  const [replaceOpen, setReplaceOpen] = useState<Record<number, boolean>>({})
  const [replaceSecret, setReplaceSecret] = useState<Record<number, string>>({})
  const [modelDraft, setModelDraft] = useState<Record<number, ModelDraft>>({})
  const [delProvider, setDelProvider] = useState<Provider | null>(null)
  const [delKey, setDelKey] = useState<{ provider: Provider; key: ProviderKeyView } | null>(null)
  const [delModel, setDelModel] = useState<HostedModel | null>(null)
  const [testModal, setTestModal] = useState<ProviderTestResult | null>(null)

  const reload = useCallback(async (reason: ConfigChangeReason = 'manual') => {
    await notifyGatewayConfigChanged(token, reason)

    const [pRes, mRes] = await Promise.all([apiFetch('/admin/providers'), apiFetch('/admin/models')])
    let list: Provider[] = []
    if (pRes.ok) {
      list = (await pRes.json()) as Provider[]
      setProviders(list)
    }
    if (mRes.ok) setModels((await mRes.json()) as HostedModel[])
    setLoaded(true)

    const entries = await Promise.all(
      list.map(async (p) => {
        const res = await apiFetch(`/admin/providers/${p.name}/keys`)
        return [p.id, res.ok ? ((await res.json()) as ProviderKeyView[]) : []] as const
      }),
    )
    setKeys(Object.fromEntries(entries))

    if (!token) return
    try {
      const h = await fetch(gatewayUrl('/v1/_provider-health'), {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!h.ok) {
        setHealthError(`Gateway health unavailable (${h.status})`)
        return
      }
      const data = (await h.json()) as { providers: ProviderHealth[] }
      setHealth(Object.fromEntries(data.providers.map((p) => [p.providerId, p])))
      setHealthError('')
    } catch {
      setHealthError('Gateway unreachable — live key status unknown')
    }
  }, [apiFetch, token])

  useEffect(() => {
    if (token) void reload()
  }, [token, reload])

  const modelsFor = useMemo(() => {
    const out = new Map<number, HostedModel[]>()
    for (const m of models) {
      const list = out.get(m.providerId) ?? []
      list.push(m)
      out.set(m.providerId, list)
    }
    return out
  }, [models])

  function working(id: string, v: boolean) {
    setBusy((x) => ({ ...x, [id]: v }))
  }
  function say(id: string, text: string) {
    setMsg((x) => ({ ...x, [id]: text }))
  }
  function patchProvider(name: string, patch: Partial<Provider>) {
    setProviders((prev) => prev.map((p) => (p.name === name ? { ...p, ...patch } : p)))
  }
  function patchModel(code: string, patch: Partial<HostedModel>) {
    setModels((prev) => prev.map((m) => (m.code === code ? { ...m, ...patch } : m)))
  }
  function draftFor(p: Provider): ModelDraft {
    return modelDraft[p.id] ?? blankModel(p)
  }
  function patchDraft(p: Provider, patch: Partial<ModelDraft>) {
    setModelDraft((prev) => ({ ...prev, [p.id]: { ...draftFor(p), ...patch } }))
  }

  async function runTest(
    subject: string,
    body: TestSubject,
  ): Promise<ProviderTestResult | null> {
    if (!token) return null
    working(subject, true)
    try {
      const outcome = await requestProviderTest(token, body)
      if (outcome.status === 'http-error') {
        say(subject, `Test failed: ${outcome.detail}`)
        setTestModal(failedTestResult(outcome.detail))
        return null
      }
      if (outcome.status === 'unreachable') {
        say(subject, 'Gateway unreachable — cannot test from here.')
        return null
      }
      setTests((t) => ({ ...t, [subject]: outcome.result }))
      setTestModal(outcome.result)
      say(subject, '')
      return outcome.result
    } finally {
      working(subject, false)
    }
  }

  async function saveProvider(p: Provider) {
    working(`prov:${p.name}`, true)
    const res = await apiFetch(`/admin/providers/${p.name}`, {
      method: 'PATCH',
      body: JSON.stringify({
        label: p.label,
        // The backend re-validates the (kind, format) pair on write and refuses
        // a mismatch with a 400; the form keeps them consistent so that can
        // never fire from here.
        kind: providerKind(p),
        format: p.format,
        baseUrl: p.baseUrl,
        endpointPath: p.endpointPath === '' ? null : p.endpointPath,
        authScheme: p.authScheme,
        supportsReasoning: p.supportsReasoning,
        supportsImage: p.supportsImage,
        enabled: p.enabled,
      }),
    })
    say(`prov:${p.name}`, res.ok ? 'Saved.' : await errorText(res))
    working(`prov:${p.name}`, false)
    if (res.ok) await reload('providers')
  }

  async function removeProvider(p: Provider) {
    const res = await apiFetch(`/admin/providers/${p.name}`, { method: 'DELETE' })
    setDelProvider(null)
    if (!res.ok) say(`prov:${p.name}`, await errorText(res))
    await reload('providers')
  }

  async function addKey(p: Provider) {
    const draft = newKey[p.id] ?? { key: '', label: '' }
    if (!draft.key.trim()) return
    working(`newkey:${p.id}`, true)
    const res = await apiFetch(`/admin/providers/${p.name}/keys`, {
      method: 'POST',
      body: JSON.stringify({ key: draft.key.trim(), label: draft.label.trim() || undefined }),
    })
    if (!res.ok) {
      say(`newkey:${p.id}`, await errorText(res))
      working(`newkey:${p.id}`, false)
      return
    }
    const created = (await res.json()) as ProviderKeyView
    setNewKey((x) => ({ ...x, [p.id]: { key: '', label: '' } }))
    say(`newkey:${p.id}`, 'Key added.')
    working(`newkey:${p.id}`, false)
    await reload('keys')
    await runTest(`key:${created.id}`, { providerId: p.id, apiKeyId: created.id })
  }

  async function replaceKey(p: Provider, k: ProviderKeyView) {
    const secret = (replaceSecret[k.id] ?? '').trim()
    if (!secret) return
    working(`key:${k.id}`, true)
    const res = await apiFetch(`/admin/providers/${p.name}/keys/${k.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ key: secret }),
    })
    say(`key:${k.id}`, res.ok ? 'Replaced.' : await errorText(res))
    setReplaceSecret((x) => ({ ...x, [k.id]: '' }))
    setReplaceOpen((x) => ({ ...x, [k.id]: false }))
    working(`key:${k.id}`, false)
    if (res.ok) {
      await reload('keys')
      await runTest(`key:${k.id}`, { providerId: p.id, apiKeyId: k.id })
    }
  }

  async function toggleKey(p: Provider, k: ProviderKeyView) {
    working(`key:${k.id}`, true)
    const res = await apiFetch(`/admin/providers/${p.name}/keys/${k.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: !k.enabled }),
    })
    if (!res.ok) say(`key:${k.id}`, await errorText(res))
    working(`key:${k.id}`, false)
    await reload('keys')
  }

  async function removeKey(p: Provider, k: ProviderKeyView) {
    const res = await apiFetch(`/admin/providers/${p.name}/keys/${k.id}`, { method: 'DELETE' })
    setDelKey(null)
    if (!res.ok) say(`key:${k.id}`, await errorText(res))
    await reload('keys')
  }

  async function addModel(p: Provider) {
    const d = draftFor(p)
    const code = (d.codeOverridden ? d.code : codeFromModelId(d.upstreamModelId)).trim()
    if (!d.upstreamModelId.trim() || !code) return
    working(`newmodel:${p.id}`, true)
    const res = await apiFetch('/admin/models', {
      method: 'POST',
      body: JSON.stringify({
        code,
        label: d.label.trim() || d.upstreamModelId.trim(),
        description: d.description.trim() || null,
        providerId: p.id,
        upstreamModelId: d.upstreamModelId.trim(),
        contextWindow: d.contextWindow,
        creditMultiplier: d.creditMultiplier,
        outputCreditMultiplier: d.outputCreditMultiplier,
        cacheReadCreditMultiplier: d.cacheReadCreditMultiplier,
        cacheWriteCreditMultiplier: d.cacheWriteCreditMultiplier,
        supportsReasoning: d.supportsReasoning,
        supportsImage: d.supportsImage,
        supportsTools: d.supportsTools,
        enabled: false,
      }),
    })
    if (!res.ok) {
      say(`newmodel:${p.id}`, await errorText(res))
      working(`newmodel:${p.id}`, false)
      return
    }
    setModelDraft((x) => ({ ...x, [p.id]: blankModel(p) }))
    working(`newmodel:${p.id}`, false)
    await reload('models')

    const result = await runTest(`model:${code}`, { providerId: p.id, modelCode: code })
    if (result?.ok) {
      await apiFetch(`/admin/models/${code}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: true }),
      })
      say(`newmodel:${p.id}`, 'Model added, tested, and enabled.')
      await reload('models')
    } else {
      say(
        `newmodel:${p.id}`,
        `Saved, but test failed (${result?.classification ?? 'unknown'}). Kept disabled.`,
      )
    }
  }

  async function saveModel(m: HostedModel) {
    working(`model:${m.code}`, true)
    const res = await apiFetch(`/admin/models/${m.code}`, {
      method: 'PATCH',
      body: JSON.stringify({
        label: m.label,
        description: m.description?.trim() || null,
        upstreamModelId: m.upstreamModelId,
        contextWindow: m.contextWindow,
        creditMultiplier: m.creditMultiplier,
        outputCreditMultiplier: m.outputCreditMultiplier,
        cacheReadCreditMultiplier: m.cacheReadCreditMultiplier,
        cacheWriteCreditMultiplier: m.cacheWriteCreditMultiplier,
        supportsReasoning: m.supportsReasoning,
        supportsImage: m.supportsImage,
        supportsTools: m.supportsTools,
        enabled: m.enabled,
      }),
    })
    say(`model:${m.code}`, res.ok ? 'Saved.' : await errorText(res))
    working(`model:${m.code}`, false)
    if (res.ok) await reload('models')
  }

  async function removeModel(m: HostedModel) {
    const res = await apiFetch(`/admin/models/${m.code}`, { method: 'DELETE' })
    setDelModel(null)
    if (!res.ok) say(`model:${m.code}`, await errorText(res))
    await reload('models')
  }

  async function moveModel(code: string, direction: -1 | 1) {
    const allCodes = models.map((m) => m.code)
    const idx = allCodes.indexOf(code)
    if (idx < 0) return
    const target = idx + direction
    if (target < 0 || target >= allCodes.length) return
    const [moved] = allCodes.splice(idx, 1)
    allCodes.splice(target, 0, moved)
    setModels((prev) => {
      const byCode = new Map(prev.map((m) => [m.code, m]))
      return allCodes.map((c) => byCode.get(c)!).filter(Boolean)
    })
    const res = await apiFetch('/admin/models/reorder', {
      method: 'PUT',
      body: JSON.stringify({ codes: allCodes }),
    })
    if (res.ok) await reload('models')
  }

  if (!loaded) return <CardSkeleton rows={5} />

  return (
    <div className="space-y-6">
      <SectionHeader
        title="AI Providers & Models"
        subtitle="Manage upstream model providers, encrypted credentials, and model pricing tiers. Every key and model is verified via live 1-token gateway tests without deducting credits."
      />

      {healthError && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span>{healthError}</span>
        </div>
      )}

      <div className="flex flex-col gap-6">
        {providers.map((p) => {
          const h = health[p.id]
          const pKeys = keys[p.id] ?? []
          const pModels = modelsFor.get(p.id) ?? []
          const liveByKeyID = new Map((h?.keys ?? []).map((k) => [k.id, k]))
          const open = expanded[`prov:${p.id}`] ?? false

          const isRoutable = h?.routable ?? false
          const isEnabled = p.enabled

          return (
            <div
              key={p.name}
              className={`rounded-2xl border transition-all duration-200 bg-[var(--bg2)] backdrop-blur-md p-6 relative overflow-hidden shadow-sm ${
                isRoutable && isEnabled
                  ? 'border-emerald-500/30 hover:border-emerald-500/50 shadow-[0_0_20px_rgba(0,255,136,0.03)]'
                  : !isEnabled
                    ? 'border-amber-500/30 bg-amber-950/[0.04]'
                    : 'border-rose-500/30'
              }`}
            >
              {/* Header Bar */}
              <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-3.5 flex-wrap">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center border font-mono font-bold ${
                      isRoutable && isEnabled
                        ? 'bg-emerald-500/10 text-[var(--green)] border-emerald-500/30'
                        : !isEnabled
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    }`}
                  >
                    <Server className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-bold text-white font-sans tracking-tight m-0">
                        {p.label}
                      </h3>
                      <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-300">
                        {p.name}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-300 border border-purple-500/25">
                        {PROVIDER_KIND_LABELS[providerKind(p)]}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/25">
                        {PROVIDER_FORMAT_LABELS[p.format]}
                      </span>
                      <HealthBadge health={h} />
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-400 font-mono">
                      <span>{pKeys.length} {pKeys.length === 1 ? 'key' : 'keys'}</span>
                      {providerKind(p) === 'llm' ? (
                        <>
                          <span>·</span>
                          <span>{pModels.length} {pModels.length === 1 ? 'model' : 'models'}</span>
                        </>
                      ) : null}
                      {h?.keyCount ? (
                        <>
                          <span>·</span>
                          <span className={h.usableKeys > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            {h.usableKeys}/{h.keyCount} usable in rotation
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 ml-auto flex-wrap">
                  {/* Modern Toggle Switch for Enabled */}
                  <label className="flex items-center gap-2.5 cursor-pointer select-none text-xs font-mono text-slate-300 bg-white/[0.04] px-3 py-1.5 rounded-lg border border-white/10 hover:border-white/20 transition-all">
                    <span>{p.enabled ? 'ACTIVE' : 'DISABLED'}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={p.enabled}
                      onClick={() => patchProvider(p.name, { enabled: !p.enabled })}
                      className={`w-9 h-5 rounded-full transition-colors relative focus:outline-none p-0.5 ${
                        p.enabled ? 'bg-[var(--green)]' : 'bg-slate-700'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform ${
                          p.enabled ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </label>

                  {/* Toggle Connection Settings Button */}
                  <button
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                      open
                        ? 'bg-white/15 text-white border border-white/25'
                        : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10 hover:text-white'
                    }`}
                    onClick={() => setExpanded((x) => ({ ...x, [`prov:${p.id}`]: !open }))}
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Connection</span>
                    {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  {/* Delete Provider Button */}
                  {p.modelCount === 0 && (
                    <button
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-mono text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-colors"
                      title="Delete provider"
                      onClick={() => setDelProvider(p)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Health/Endpoint Diagnostic Bar */}
              {h && (
                <div className="mt-3 py-2 px-3 rounded-lg bg-black/40 border border-white/5 text-xs font-mono text-slate-400 flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-2 truncate">
                    <Globe className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                    <code className="text-slate-300 truncate">{h.endpoint}</code>
                  </div>
                  {h.configError && (
                    <div className="text-rose-400 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>Rejected: {h.configError}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Warning Notice If Provider Is Disabled */}
              {!p.enabled && (
                <div className="mt-3.5 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-amber-300 font-semibold">Disabled</strong> — users cannot select its models.
                    Providers remain disabled until an initial test succeeds, or you can activate it using the toggle above and click Save.
                  </div>
                </div>
              )}

              {/* Connection Details Drawer */}
              {open && (
                <div className="mt-4 p-5 rounded-xl bg-black/50 border border-white/10 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-wider font-semibold">
                    <Sliders className="w-4 h-4" />
                    <span>Provider Gateway Configuration</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <Field label="Display Label">
                      <input
                        className="admin-input w-full"
                        value={p.label}
                        onChange={(e) => patchProvider(p.name, { label: e.target.value })}
                      />
                    </Field>

                    <Field label="Provider Kind">
                      <select
                        className="admin-select w-full"
                        value={providerKind(p)}
                        onChange={(e) => {
                          const kind = e.target.value as ProviderKind
                          // Keep the (kind, format) pair consistent: the format
                          // the old kind offered may be illegal for the new one,
                          // so jump to the first format the new kind admits.
                          const format = PROVIDER_FORMATS_BY_KIND[kind][0]
                          patchProvider(p.name, {
                            kind,
                            format,
                            endpointPath: FORMAT_DEFAULTS[format].endpointPath,
                            authScheme: FORMAT_DEFAULTS[format].authScheme,
                          })
                        }}
                      >
                        {PROVIDER_KINDS.map((k) => (
                          <option key={k} value={k}>{PROVIDER_KIND_LABELS[k]}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Provider Format">
                      <select
                        className="admin-select w-full"
                        value={p.format}
                        onChange={(e) => {
                          const format = e.target.value as ProviderFormat
                          patchProvider(p.name, {
                            format,
                            endpointPath: FORMAT_DEFAULTS[format].endpointPath,
                            authScheme: FORMAT_DEFAULTS[format].authScheme,
                          })
                        }}
                      >
                        {PROVIDER_FORMATS_BY_KIND[providerKind(p)].map((f) => (
                          <option key={f} value={f}>{PROVIDER_FORMAT_LABELS[f]}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Base URL">
                      <input
                        className="admin-input w-full font-mono text-sm"
                        placeholder="https://api.example.com"
                        value={p.baseUrl}
                        onChange={(e) => patchProvider(p.name, { baseUrl: e.target.value })}
                      />
                    </Field>

                    {p.format === 'kiro-provider' ? (
                      <div className="flex items-center text-xs text-slate-400 font-mono px-1 pb-2">
                        <span>
                          Endpoint path is fixed to <code className="text-slate-300">/</code> — the
                          base URL supplies the AWS region ({'https://q.<region>.amazonaws.com'}).
                        </span>
                      </div>
                    ) : (
                      <Field label="Endpoint Path (blank = default)">
                        <input
                          className="admin-input w-full font-mono text-sm"
                          placeholder={FORMAT_DEFAULTS[p.format].endpointPath ?? 'handled by adapter'}
                          value={p.endpointPath ?? ''}
                          onChange={(e) => patchProvider(p.name, { endpointPath: e.target.value || null })}
                        />
                      </Field>
                    )}

                    <Field label="Auth Scheme">
                      <select
                        className="admin-select w-full"
                        value={p.authScheme}
                        onChange={(e) => patchProvider(p.name, { authScheme: e.target.value as ProviderAuthScheme })}
                      >
                        {PROVIDER_AUTH_SCHEMES.map((a) => (
                          <option key={a} value={a}>{a}</option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <div className="flex items-center gap-6 flex-wrap text-sm text-slate-300 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer font-sans">
                      <input
                        type="checkbox"
                        className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                        checked={p.supportsReasoning}
                        onChange={(e) => patchProvider(p.name, { supportsReasoning: e.target.checked })}
                      />
                      <span>Reasoning / Thinking enabled by default for new models</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer font-sans">
                      <input
                        type="checkbox"
                        className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                        checked={p.supportsImage}
                        onChange={(e) => patchProvider(p.name, { supportsImage: e.target.checked })}
                      />
                      <span>Image / Multimodal enabled by default for new models</span>
                    </label>
                  </div>

                  <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-500/20 text-xs text-sky-200">
                    <strong className="text-sky-300 font-semibold">{PROVIDER_FORMAT_LABELS[p.format]} requirements:</strong>{' '}
                    {FORMAT_REQUIREMENTS[p.format]}
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      className="btn-primary"
                      disabled={busy[`prov:${p.name}`]}
                      onClick={() => saveProvider(p)}
                    >
                      {busy[`prov:${p.name}`] ? 'Saving…' : 'Save Connection'}
                    </button>
                    <Msg text={msg[`prov:${p.name}`]} />
                  </div>
                </div>
              )}

              {/* API KEYS SECTION */}
              <div className="mt-6">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
                    <KeyRound className="w-4 h-4 text-emerald-400" />
                    <span>API Keys ({pKeys.length})</span>
                  </div>
                  <span className="text-xs text-slate-400 font-sans">
                    Keys are stored encrypted with hardware isolation and rotated automatically.
                  </span>
                </div>

                {pKeys.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-xs font-mono text-slate-400 flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                    <span>No API keys registered. This provider cannot handle user inference requests until a key is added.</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 mb-4">
                    {pKeys.map((k) => {
                      const live = liveByKeyID.get(k.id)
                      const status = live?.status ?? k.status
                      const test = tests[`key:${k.id}`]
                      return (
                        <div
                          key={k.id}
                          className="p-3.5 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
                        >
                          <div className="flex items-center gap-3 flex-wrap justify-between">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <code className="px-2.5 py-1 rounded-md bg-black/60 border border-white/10 font-mono text-xs text-emerald-400 font-semibold tracking-wider">
                                {k.maskedKey}
                              </code>
                              {k.label && (
                                <span className="text-xs font-sans px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                                  {k.label}
                                </span>
                              )}
                              <KeyStatusBadge status={status} cooldownUntil={live?.cooldownUntil ?? k.cooldownUntil} />
                              {k.lastError && (
                                <span className="text-xs font-mono text-rose-400 max-w-xs truncate" title={k.lastError}>
                                  Err: {k.lastError}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                                disabled={busy[`key:${k.id}`]}
                                onClick={() => runTest(`key:${k.id}`, { providerId: p.id, apiKeyId: k.id })}
                              >
                                <Play className="w-3 h-3 text-emerald-400" />
                                <span>{busy[`key:${k.id}`] ? 'Testing…' : 'Test'}</span>
                              </button>

                              <button
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                                onClick={() => setReplaceOpen((x) => ({ ...x, [k.id]: !x[k.id] }))}
                              >
                                <RefreshCw className="w-3 h-3 text-sky-400" />
                                <span>Replace</span>
                              </button>

                              <button
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                                  k.enabled
                                    ? 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                                    : 'bg-amber-500/10 text-amber-300 border-amber-500/20 hover:bg-amber-500/20'
                                }`}
                                onClick={() => toggleKey(p, k)}
                              >
                                <span>{k.enabled ? 'Disable' : 'Enable'}</span>
                              </button>

                              <button
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors"
                                onClick={() => setDelKey({ provider: p, key: k })}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {replaceOpen[k.id] && (
                            <div className="flex gap-2 mt-3 pt-3 border-t border-white/10 items-center flex-wrap">
                              <input
                                type="password"
                                className="admin-input flex-1 min-w-[240px] font-mono text-xs"
                                placeholder="Paste the replacement key secret — encrypted immediately"
                                value={replaceSecret[k.id] ?? ''}
                                onChange={(e) => setReplaceSecret((x) => ({ ...x, [k.id]: e.target.value }))}
                              />
                              <button
                                className="btn-primary text-xs py-2 px-3"
                                disabled={!replaceSecret[k.id] || busy[`key:${k.id}`]}
                                onClick={() => replaceKey(p, k)}
                              >
                                Save &amp; Test
                              </button>
                            </div>
                          )}

                          <TestLine result={test} error={msg[`key:${k.id}`]} />
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Add Key Input Group */}
                <div className="p-3.5 rounded-xl border border-white/10 bg-black/40 flex items-center gap-2.5 flex-wrap">
                  <div className="relative flex-1 min-w-[240px]">
                    <input
                      type="password"
                      className="admin-input w-full font-mono text-xs"
                      placeholder="Add new API key (e.g. sk-ant-..., gsk-..., or bearer token)"
                      value={newKey[p.id]?.key ?? ''}
                      onChange={(e) =>
                        setNewKey((x) => ({ ...x, [p.id]: { key: e.target.value, label: x[p.id]?.label ?? '' } }))
                      }
                    />
                  </div>
                  <input
                    className="admin-input w-36 font-sans text-xs"
                    placeholder="Key label (optional)"
                    value={newKey[p.id]?.label ?? ''}
                    onChange={(e) =>
                      setNewKey((x) => ({ ...x, [p.id]: { key: x[p.id]?.key ?? '', label: e.target.value } }))
                    }
                  />
                  <button
                    className="btn-primary inline-flex items-center gap-1.5 text-xs py-2 px-3.5"
                    disabled={!newKey[p.id]?.key || busy[`newkey:${p.id}`]}
                    onClick={() => addKey(p)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{busy[`newkey:${p.id}`] ? 'Adding…' : 'Add Key & Test'}</span>
                  </button>
                  <Msg text={msg[`newkey:${p.id}`]} />
                </div>
              </div>

              {/* HOSTED MODELS SECTION */}
              <div className="mt-8 pt-6 border-t border-white/[0.08]">
                {providerKind(p) !== 'llm' ? (
                  /* OCR/AUDIO/IMAGE/VIDEO providers are not priced per token:
                     their models live in separate catalogs (with per-page,
                     per-second or per-image prices) that the chat model table
                     here cannot represent. Point at the right page instead of
                     offering an "Add model" row that would POST a chat model
                     onto a media provider — a pairing the backend refuses. */
                  <div className="p-4 rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-xs font-mono text-slate-300 flex items-center gap-2 flex-wrap">
                    <Info className="w-4 h-4 text-sky-400 flex-shrink-0" />
                    <span>
                      This is a {PROVIDER_KIND_LABELS[providerKind(p)].toLowerCase()} provider — its models
                      are managed in their own catalogs, not here.{' '}
                      {(providerKind(p) === 'image' || providerKind(p) === 'video') && (
                        <Link href="/admin/media" className="text-[var(--green)] underline underline-offset-2">
                          Open Media Catalogs
                        </Link>
                      )}
                    </span>
                  </div>
                ) : (
                  <>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <span>Hosted Models ({pModels.length})</span>
                  </div>
                  <span className="text-xs text-slate-400 font-sans">
                    Multipliers specify credits charged per 1M tokens. Customer name is displayed in the CLI selector.
                  </span>
                </div>

                {pModels.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-xs font-mono text-slate-400 flex items-center gap-2 mb-4">
                    <Info className="w-4 h-4 text-sky-400 flex-shrink-0" />
                    <span>No models configured for this provider. Add your first upstream model below.</span>
                  </div>
                ) : (
                  <div className="table-scroll border border-white/10 rounded-xl overflow-hidden mb-4">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                          <th className="py-2.5 px-3 w-10 text-center">Live</th>
                          <th className="py-2.5 px-3">Upstream Model ID</th>
                          <th className="py-2.5 px-3">Customer Name</th>
                          <th className="py-2.5 px-3">Context</th>
                          <th className="py-2.5 px-2.5 text-right">In</th>
                          <th className="py-2.5 px-2.5 text-right">Out</th>
                          <th className="py-2.5 px-2.5 text-right">C-Read</th>
                          <th className="py-2.5 px-2.5 text-right">C-Write</th>
                          <th className="py-2.5 px-3">Capabilities</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-sans">
                        {pModels.map((m) => (
                          <tr key={m.code} className="hover:bg-white/[0.02] transition-colors">
                            <td className="py-2 px-3 text-center">
                              <input
                                type="checkbox"
                                className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                                checked={m.enabled}
                                onChange={(e) => patchModel(m.code, { enabled: e.target.checked })}
                              />
                            </td>
                            <td className="py-2 px-3">
                              <input
                                className="admin-input font-mono text-xs w-44"
                                value={m.upstreamModelId}
                                onChange={(e) => patchModel(m.code, { upstreamModelId: e.target.value })}
                              />
                              <div className="text-[11px] font-mono text-slate-400 mt-1">code: {m.code}</div>
                            </td>
                            <td className="py-2 px-3">
                              <input
                                className="admin-input font-sans text-xs w-36"
                                value={m.label}
                                onChange={(e) => patchModel(m.code, { label: e.target.value })}
                              />
                              <textarea
                                className="admin-input font-sans text-xs w-56 min-h-16 mt-2 resize-y"
                                placeholder="Plain-text model and credit summary"
                                maxLength={500}
                                value={m.description ?? ''}
                                onChange={(e) => patchModel(m.code, { description: e.target.value })}
                              />
                              <div className="text-[10px] text-slate-500 text-right mt-0.5 font-mono">
                                {(m.description ?? '').length}/500
                              </div>
                              {nameLeaksProvider(m.label, p.name) && (
                                <div className="text-[10px] text-amber-400 mt-1 flex items-center gap-1 font-mono">
                                  <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                                  <span>Leaks provider name "{p.name}"</span>
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-3">
                              <ContextInput
                                tokens={m.contextWindow}
                                width={80}
                                onChange={(tokens) => patchModel(m.code, { contextWindow: tokens })}
                              />
                            </td>
                            <ChargeCell
                              value={m.creditMultiplier}
                              onChange={(v) => patchModel(m.code, { creditMultiplier: v })}
                            />
                            <ChargeCell
                              value={m.outputCreditMultiplier}
                              onChange={(v) => patchModel(m.code, { outputCreditMultiplier: v })}
                            />
                            <ChargeCell
                              value={m.cacheReadCreditMultiplier ?? 0}
                              onChange={(v) => patchModel(m.code, { cacheReadCreditMultiplier: v })}
                            />
                            <ChargeCell
                              value={m.cacheWriteCreditMultiplier ?? m.creditMultiplier}
                              onChange={(v) => patchModel(m.code, { cacheWriteCreditMultiplier: v })}
                            />
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Chip
                                  on={m.supportsReasoning}
                                  label="think"
                                  variant="emerald"
                                  onClick={() => patchModel(m.code, { supportsReasoning: !m.supportsReasoning })}
                                />
                                <Chip
                                  on={m.supportsImage}
                                  label="image"
                                  variant="sky"
                                  onClick={() => patchModel(m.code, { supportsImage: !m.supportsImage })}
                                />
                                <Chip
                                  on={m.supportsTools}
                                  label="tools"
                                  variant="purple"
                                  onClick={() => patchModel(m.code, { supportsTools: !m.supportsTools })}
                                />
                              </div>
                            </td>
                            <td className="py-2 px-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  className="p-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 transition-colors"
                                  title="Move up"
                                  onClick={() => moveModel(m.code, -1)}
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  className="p-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 transition-colors"
                                  title="Move down"
                                  onClick={() => moveModel(m.code, 1)}
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                                  disabled={busy[`model:${m.code}`]}
                                  onClick={() => runTest(`model:${m.code}`, { providerId: p.id, modelCode: m.code })}
                                >
                                  <Play className="w-3 h-3 text-emerald-400" />
                                  <span>Test</span>
                                </button>
                                <button
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition-colors"
                                  disabled={busy[`model:${m.code}`]}
                                  onClick={() => saveModel(m)}
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Save</span>
                                </button>
                                <button
                                  className="p-1 rounded text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-colors"
                                  title="Delete model"
                                  onClick={() => setDelModel(m)}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <TestLine result={tests[`model:${m.code}`]} error={msg[`model:${m.code}`]} compact />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Inline Add Model Row */}
                <AddModelRow
                  draft={draftFor(p)}
                  providerSlug={p.name}
                  busy={!!busy[`newmodel:${p.id}`]}
                  message={msg[`newmodel:${p.id}`]}
                  testResult={tests[`model:${draftCode(draftFor(p))}`]}
                  onPatch={(patch) => patchDraft(p, patch)}
                  onSubmit={() => addModel(p)}
                />
                  </>
                )}
              </div>
            </div>
          )
        })}

        {/* ADD PROVIDER WIZARD */}
        <AddProviderWizard
          apiFetch={apiFetch}
          runTest={runTest}
          onCreated={async (created, firstKeyID, modelCode) => {
            await reload('providers')
            if (firstKeyID) await runTest(`key:${firstKeyID}`, { providerId: created.id, apiKeyId: firstKeyID })
            if (modelCode) await runTest(`model:${modelCode}`, { providerId: created.id, modelCode })
          }}
        />
      </div>

      {/* MODAL DIALOGS */}
      <ProviderTestResultDialog result={testModal} onClose={() => setTestModal(null)} />

      <ConfirmDialog
        open={!!delProvider}
        title="Delete provider?"
        message={`Permanently remove "${delProvider?.name}" and all of its stored encrypted keys. This action cannot be undone.`}
        confirmLabel="Delete Provider"
        tone="danger"
        onConfirm={() => delProvider && removeProvider(delProvider)}
        onCancel={() => setDelProvider(null)}
      />
      <ConfirmDialog
        open={!!delKey}
        title="Delete API key?"
        message={`Permanently remove key ${delKey?.key.maskedKey} from provider "${delKey?.provider.name}".`}
        confirmLabel="Delete Key"
        tone="danger"
        onConfirm={() => delKey && removeKey(delKey.provider, delKey.key)}
        onCancel={() => setDelKey(null)}
      />
      <ConfirmDialog
        open={!!delModel}
        title="Delete model?"
        message={`Remove hosted model "${delModel?.code}". Users and plans that rely on it will no longer have access.`}
        confirmLabel="Delete Model"
        tone="danger"
        onConfirm={() => delModel && removeModel(delModel)}
        onCancel={() => setDelModel(null)}
      />
    </div>
  )
}

/**
 * Add a provider wizard in three structured steps: Connection → Key → First Model.
 */
function AddProviderWizard({
  apiFetch,
  runTest,
  onCreated,
}: {
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  runTest: (subject: string, body: TestSubject) => Promise<ProviderTestResult | null>
  onCreated: (created: Provider, firstKeyID?: number, modelCode?: string) => Promise<void>
}) {
  const [step, setStep] = useState(1)
  const [draft, setDraft] = useState<ProviderDraft>(BLANK_PROVIDER)
  const [created, setCreated] = useState<Provider | null>(null)
  const [secret, setSecret] = useState('')
  const [keyID, setKeyID] = useState<number | undefined>()
  const [model, setModel] = useState<ModelDraft>(blankModel())
  const [note, setNote] = useState('')
  const [working, setWorking] = useState(false)
  const [advanced, setAdvanced] = useState(false)

  async function createProvider() {
    setWorking(true)
    setNote('')
    const res = await apiFetch('/admin/providers', {
      method: 'POST',
      body: JSON.stringify({
        ...draft,
        label: draft.label || draft.name,
        endpointPath: draft.endpointPath || null,
        enabled: false,
      }),
    })
    setWorking(false)
    if (!res.ok) {
      setNote(await errorText(res))
      return
    }
    setCreated((await res.json()) as Provider)
    setStep(2)
  }

  async function addFirstKey() {
    if (!created) return
    setWorking(true)
    setNote('')
    const res = await apiFetch(`/admin/providers/${created.name}/keys`, {
      method: 'POST',
      body: JSON.stringify({ key: secret.trim() }),
    })
    setWorking(false)
    if (!res.ok) {
      setNote(await errorText(res))
      return
    }
    const k = (await res.json()) as ProviderKeyView
    setKeyID(k.id)
    setSecret('')
    setStep(3)
  }

  /**
   * Media/OCR/audio kinds have no chat model to register, so the wizard ends
   * by enabling the provider — the same admin-confirmed enable the provider
   * card's toggle + Save offers — and pointing at the right catalog page.
   */
  async function finishMediaWizard() {
    if (!created) return
    setWorking(true)
    setNote('')
    const res = await apiFetch(`/admin/providers/${created.name}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: true }),
    })
    setWorking(false)
    if (!res.ok) {
      setNote(await errorText(res))
      return
    }
    setNote('Provider enabled. Add its models in the matching catalog page.')
    await onCreated(created)
    setStep(1)
    setDraft(BLANK_PROVIDER)
    setCreated(null)
    setKeyID(undefined)
    setModel(blankModel())
  }

  async function addFirstModel() {
    if (!created) return
    setWorking(true)
    setNote('')
    const code = (advanced && model.code ? model.code : codeFromModelId(model.upstreamModelId)).trim()
    const res = await apiFetch('/admin/models', {
      method: 'POST',
      body: JSON.stringify({
        code,
        label: model.label.trim() || model.upstreamModelId.trim(),
        description: model.description.trim() || null,
        providerId: created.id,
        upstreamModelId: model.upstreamModelId.trim(),
        contextWindow: model.contextWindow,
        creditMultiplier: model.creditMultiplier,
        outputCreditMultiplier: model.outputCreditMultiplier,
        cacheReadCreditMultiplier: model.cacheReadCreditMultiplier,
        cacheWriteCreditMultiplier: model.cacheWriteCreditMultiplier,
        supportsReasoning: model.supportsReasoning,
        supportsImage: model.supportsImage,
        supportsTools: model.supportsTools,
        enabled: false,
      }),
    })
    if (!res.ok) {
      setNote(await errorText(res))
      setWorking(false)
      return
    }
    const result = await runTest(`model:${code}`, { providerId: created.id, modelCode: code })
    if (result?.ok) {
      await apiFetch(`/admin/models/${code}`, { method: 'PATCH', body: JSON.stringify({ enabled: true }) })
      await apiFetch(`/admin/providers/${created.name}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: true }),
      })
      setNote('Tested successfully — provider and model are live.')
    } else {
      setNote(
        `Saved, but test failed (${result?.classification ?? 'no result'}). Kept disabled until a test passes.`,
      )
    }
    setWorking(false)
    await onCreated(created, keyID, code)
    if (result?.ok) {
      setStep(1)
      setDraft(BLANK_PROVIDER)
      setCreated(null)
      setKeyID(undefined)
      setModel(blankModel())
    }
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 relative overflow-hidden shadow-sm">
      <div className="flex items-center gap-3 pb-4 border-b border-white/[0.08]">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
          <Plus className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-bold text-white font-sans tracking-tight m-0">
            Connect New Upstream Provider
          </h3>
          <p className="text-xs text-slate-400 font-sans mt-0.5 m-0">
            Follow the 3-step setup to register endpoints, secrets, and an initial verified model.
          </p>
        </div>
      </div>

      {/* Stepper Navigation */}
      <div className="flex items-center gap-3 my-5">
        <StepBadge n={1} step={step} label="Connection" icon={<Settings className="w-3.5 h-3.5" />} />
        <div className={`flex-1 h-0.5 ${step > 1 ? 'bg-emerald-500/50' : 'bg-white/10'}`} />
        <StepBadge n={2} step={step} label="API Key" icon={<KeyRound className="w-3.5 h-3.5" />} />
        <div className={`flex-1 h-0.5 ${step > 2 ? 'bg-emerald-500/50' : 'bg-white/10'}`} />
        <StepBadge n={3} step={step} label="First Model" icon={<Cpu className="w-3.5 h-3.5" />} />
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <Field label="Identifier Slug">
              <input
                className="admin-input w-full font-mono text-sm"
                placeholder="openrouter"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })}
              />
            </Field>
            <Field label="Display Name">
              <input
                className="admin-input w-full font-sans text-sm"
                placeholder="OpenRouter"
                value={draft.label}
                onChange={(e) => setDraft({ ...draft, label: e.target.value })}
              />
            </Field>
            <Field label="Provider Kind">
              <select
                className="admin-select w-full text-sm"
                value={providerKind(draft)}
                onChange={(e) => {
                  const kind = e.target.value as ProviderKind
                  // The kind scopes the format list; move the format to one the
                  // new kind admits so the create body always validates.
                  const format = PROVIDER_FORMATS_BY_KIND[kind][0]
                  setDraft({
                    ...draft,
                    kind,
                    format,
                    endpointPath: FORMAT_DEFAULTS[format].endpointPath,
                    authScheme: FORMAT_DEFAULTS[format].authScheme,
                  })
                }}
              >
                {PROVIDER_KINDS.map((k) => (
                  <option key={k} value={k}>{PROVIDER_KIND_LABELS[k]}</option>
                ))}
              </select>
            </Field>
            <Field label="Provider Format">
              <select
                className="admin-select w-full text-sm"
                value={draft.format}
                onChange={(e) => {
                  const format = e.target.value as ProviderFormat
                  setDraft({
                    ...draft,
                    format,
                    endpointPath: FORMAT_DEFAULTS[format].endpointPath,
                    authScheme: FORMAT_DEFAULTS[format].authScheme,
                  })
                }}
              >
                {PROVIDER_FORMATS_BY_KIND[providerKind(draft)].map((f) => (
                  <option key={f} value={f}>{PROVIDER_FORMAT_LABELS[f]}</option>
                ))}
              </select>
            </Field>
            <Field label="Base URL">
              <input
                className="admin-input w-full font-mono text-sm"
                placeholder="https://openrouter.ai/api"
                value={draft.baseUrl}
                onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
              />
            </Field>
            {draft.format === 'kiro-provider' ? (
              <div className="flex items-center text-xs text-slate-400 font-mono px-1 pb-2">
                <span>
                  Endpoint path is fixed to <code className="text-slate-300">/</code> — the base URL
                  supplies the AWS region ({'https://q.<region>.amazonaws.com'}).
                </span>
              </div>
            ) : (
              <Field label="Endpoint Path (blank = default)">
                <input
                  className="admin-input w-full font-mono text-sm"
                  placeholder={FORMAT_DEFAULTS[draft.format].endpointPath ?? 'built by adapter'}
                  value={draft.endpointPath ?? ''}
                  onChange={(e) => setDraft({ ...draft, endpointPath: e.target.value || null })}
                />
              </Field>
            )}
            <Field label="Auth Scheme">
              <select
                className="admin-select w-full text-sm"
                value={draft.authScheme}
                onChange={(e) => setDraft({ ...draft, authScheme: e.target.value as ProviderAuthScheme })}
              >
                {PROVIDER_AUTH_SCHEMES.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </Field>
          </div>

          <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-200">
            <div className="font-semibold text-sky-300 mb-1">{PROVIDER_FORMAT_LABELS[draft.format]} Specification:</div>
            {FORMAT_REQUIREMENTS[draft.format]}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
              disabled={!draft.name || !draft.baseUrl || working}
              onClick={createProvider}
            >
              <span>{working ? 'Saving…' : 'Save & Continue'}</span>
            </button>
            <Msg text={note} />
          </div>
        </div>
      )}

      {step === 2 && created && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-300">
            {draft.format === 'kiro-provider' ? (
              <>
                Paste your Kiro API key for <strong className="text-white">{created.label}</strong>.
                Create one at <code className="text-slate-200">app.kiro.dev → API Keys</code>; it
                starts with <code className="text-slate-200">ksk_</code>. Credentials are encrypted
                on submission and never exposed in cleartext.
              </>
            ) : (
              <>
                Paste an API key for <strong className="text-white">{created.label}</strong>.
                Credentials are encrypted on submission and never exposed in cleartext.
              </>
            )}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="password"
              className="admin-input flex-1 min-w-[280px] font-mono text-xs"
              placeholder={
                draft.format === 'kiro-provider'
                  ? 'Paste Kiro API key (ksk_...)'
                  : 'Paste provider secret key (e.g. sk-...)'
              }
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
            />
            <button
              className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
              disabled={!secret.trim() || working}
              onClick={addFirstKey}
            >
              <span>{working ? 'Encrypting & Saving…' : 'Save Key & Continue'}</span>
            </button>
            <Msg text={note} />
          </div>
        </div>
      )}

      {step === 3 && created && providerKind(created) !== 'llm' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-300">
            <strong className="text-white">{created.label}</strong> is a{' '}
            {PROVIDER_KIND_LABELS[providerKind(created)].toLowerCase()} provider — its models are
            priced per image / second / page in a separate catalog and are managed there, not here.
            {(providerKind(created) === 'image' || providerKind(created) === 'video') && (
              <>
                {' '}
                <Link href="/admin/media" className="text-[var(--green)] underline underline-offset-2">
                  Open Media Catalogs
                </Link>{' '}
                to add one.
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
              disabled={working}
              onClick={finishMediaWizard}
            >
              <span>{working ? 'Finishing…' : 'Enable Provider & Finish'}</span>
            </button>
            <Msg text={note} />
          </div>
        </div>
      )}

      {step === 3 && created && providerKind(created) === 'llm' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-300">
            Register the first hosted model for <strong className="text-white">{created.label}</strong>.
            The gateway will automatically run a 1-token diagnostic test before making the model live.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Field label="Upstream Model ID">
              <input
                className="admin-input w-full font-mono text-xs"
                placeholder="deepseek-chat"
                value={model.upstreamModelId}
                onChange={(e) => setModel({ ...model, upstreamModelId: e.target.value })}
              />
              <div className="text-[11px] font-mono text-slate-400 mt-1">
                Rayu code: {codeFromModelId(model.upstreamModelId) || '—'}
              </div>
            </Field>

            <Field label="Display Name (Customer Facing)">
              <input
                className="admin-input w-full font-sans text-xs"
                placeholder="DeepSeek Chat"
                value={model.label}
                onChange={(e) => setModel({ ...model, label: e.target.value })}
              />
            </Field>

            <div className="md:col-span-2 lg:col-span-2">
              <Field label="Model Description / Credit Summary">
                <textarea
                  className="admin-input w-full min-h-24 font-sans text-xs resize-y"
                  placeholder="Describe the model's best use and credit profile. Plain text only."
                  maxLength={500}
                  value={model.description}
                  onChange={(e) => setModel({ ...model, description: e.target.value })}
                />
                <div className="text-[10px] text-slate-500 text-right mt-1 font-mono">
                  {model.description.length}/500
                </div>
              </Field>
            </div>

            <Field label="Context Window">
              <ContextInput
                tokens={model.contextWindow}
                width="100%"
                onChange={(tokens) => setModel({ ...model, contextWindow: tokens })}
              />
            </Field>

            <Field label="Credits / 1M Input">
              <NumInput value={model.creditMultiplier} onChange={(v) => setModel({ ...model, creditMultiplier: v })} width="100%" />
            </Field>

            <Field label="Credits / 1M Output">
              <NumInput value={model.outputCreditMultiplier} onChange={(v) => setModel({ ...model, outputCreditMultiplier: v })} width="100%" />
            </Field>

            <Field label="Credits / 1M Cache Read">
              <NumInput value={model.cacheReadCreditMultiplier} onChange={(v) => setModel({ ...model, cacheReadCreditMultiplier: v })} width="100%" />
            </Field>

            <Field label="Credits / 1M Cache Write">
              <NumInput value={model.cacheWriteCreditMultiplier} onChange={(v) => setModel({ ...model, cacheWriteCreditMultiplier: v })} width="100%" />
            </Field>
          </div>

          <div className="flex items-center gap-3 flex-wrap pt-2">
            <span className="text-xs font-mono uppercase text-slate-400">Capabilities:</span>
            <Chip on={model.supportsReasoning} label="think" variant="emerald" onClick={() => setModel({ ...model, supportsReasoning: !model.supportsReasoning })} />
            <Chip on={model.supportsImage} label="image" variant="sky" onClick={() => setModel({ ...model, supportsImage: !model.supportsImage })} />
            <Chip on={model.supportsTools} label="tools" variant="purple" onClick={() => setModel({ ...model, supportsTools: !model.supportsTools })} />

            <button
              type="button"
              className="btn-ghost text-xs ml-auto"
              onClick={() => setAdvanced((v) => !v)}
            >
              {advanced ? 'Hide advanced' : 'Advanced (Rayu Code Override)'}
            </button>
          </div>

          {advanced && (
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 max-w-sm">
              <Field label="Rayu Model Code Override">
                <input
                  className="admin-input w-full font-mono text-xs"
                  placeholder={codeFromModelId(model.upstreamModelId)}
                  value={model.code}
                  onChange={(e) => setModel({ ...model, code: e.target.value, codeOverridden: true })}
                />
              </Field>
            </div>
          )}

          <div className="flex items-center gap-3 pt-3">
            <button
              className="btn-primary inline-flex items-center gap-2 text-xs py-2.5 px-5"
              disabled={!model.upstreamModelId.trim() || working}
              onClick={addFirstModel}
            >
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>{working ? 'Saving & Testing…' : 'Save, Test & Make Live'}</span>
            </button>
            <Msg text={note} />
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Inline "add a model to this provider" drawer.
 */
function AddModelRow({
  draft,
  providerSlug,
  busy: isBusy,
  message,
  testResult,
  onPatch,
  onSubmit,
}: {
  draft: ModelDraft
  providerSlug: string
  busy: boolean
  message?: string
  testResult?: ProviderTestResult
  onPatch: (patch: Partial<ModelDraft>) => void
  onSubmit: () => void
}) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const derived = codeFromModelId(draft.upstreamModelId)

  return (
    <div className="p-4 rounded-xl border border-white/10 bg-black/40 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
          <Plus className="w-3.5 h-3.5 text-emerald-400" />
          <span>Add Model To Provider</span>
        </div>
        <button
          type="button"
          className="text-[11px] font-mono text-slate-400 hover:text-white transition-colors"
          onClick={() => setShowAdvanced((v) => !v)}
        >
          {showAdvanced ? 'Hide Advanced' : 'Advanced Settings'}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5 items-end">
        <div className="col-span-2 sm:col-span-1">
          <Field label="Upstream ID">
            <input
              className="admin-input w-full font-mono text-xs"
              placeholder="e.g. claude-3-7-sonnet"
              value={draft.upstreamModelId}
              onChange={(e) => onPatch({ upstreamModelId: e.target.value })}
            />
          </Field>
        </div>

        <div className="col-span-2 sm:col-span-3 md:col-span-4 lg:col-span-7">
          <Field label="Model Description / Credit Summary">
            <textarea
              className="admin-input w-full min-h-20 font-sans text-xs resize-y"
              placeholder="Describe the model's best use and credit profile. Plain text only."
              maxLength={500}
              value={draft.description}
              onChange={(e) => onPatch({ description: e.target.value })}
            />
            <div className="text-[10px] text-slate-500 text-right mt-1 font-mono">
              {draft.description.length}/500
            </div>
          </Field>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <Field label="Display Name">
            <input
              className="admin-input w-full font-sans text-xs"
              placeholder={draft.upstreamModelId || 'Claude 3.7 Sonnet'}
              value={draft.label}
              onChange={(e) => onPatch({ label: e.target.value })}
            />
            {nameLeaksProvider(draft.label, providerSlug) && (
              <div className="text-[10px] text-amber-400 mt-1 truncate">Mentions “{providerSlug}”</div>
            )}
          </Field>
        </div>

        <div>
          <Field label="Context">
            <ContextInput
              tokens={draft.contextWindow}
              width="100%"
              onChange={(tokens) => onPatch({ contextWindow: tokens })}
            />
          </Field>
        </div>

        <div>
          <Field label="In">
            <NumInput value={draft.creditMultiplier} onChange={(v) => onPatch({ creditMultiplier: v })} width="100%" />
          </Field>
        </div>

        <div>
          <Field label="Out">
            <NumInput value={draft.outputCreditMultiplier} onChange={(v) => onPatch({ outputCreditMultiplier: v })} width="100%" />
          </Field>
        </div>

        <div>
          <Field label="C-Read">
            <NumInput value={draft.cacheReadCreditMultiplier} onChange={(v) => onPatch({ cacheReadCreditMultiplier: v })} width="100%" />
          </Field>
        </div>

        <div>
          <Field label="C-Write">
            <NumInput value={draft.cacheWriteCreditMultiplier} onChange={(v) => onPatch({ cacheWriteCreditMultiplier: v })} width="100%" />
          </Field>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-mono text-slate-400">Capabilities:</span>
          <Chip on={draft.supportsReasoning} label="think" variant="emerald" onClick={() => onPatch({ supportsReasoning: !draft.supportsReasoning })} />
          <Chip on={draft.supportsImage} label="image" variant="sky" onClick={() => onPatch({ supportsImage: !draft.supportsImage })} />
          <Chip on={draft.supportsTools} label="tools" variant="purple" onClick={() => onPatch({ supportsTools: !draft.supportsTools })} />
        </div>

        <button
          className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
          disabled={!draft.upstreamModelId.trim() || isBusy}
          onClick={onSubmit}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isBusy ? 'Saving & Testing…' : 'Add Model & Test'}</span>
        </button>
      </div>

      <div className="text-[11px] font-mono text-slate-400">
        Assigned Rayu code: <code className="text-slate-300">{(draft.codeOverridden ? draft.code : derived) || '—'}</code>
      </div>

      {showAdvanced && (
        <div className="p-3 rounded-lg bg-black/60 border border-white/10 max-w-sm">
          <Field label="Override Rayu Model Code">
            <input
              className="admin-input w-full font-mono text-xs"
              placeholder={derived}
              value={draft.code}
              onChange={(e) => onPatch({ code: e.target.value, codeOverridden: true })}
            />
          </Field>
        </div>
      )}

      <Msg text={message} />
      <TestLine result={testResult} />
    </div>
  )
}

// --- Presentational Helpers ---------------------------------------------------

function Msg({ text }: { text?: string }) {
  if (!text) return null
  const bad = /error|fail|disabled|unreachable/i.test(text)
  return (
    <span
      className={`text-xs font-mono px-2 py-0.5 rounded border ${
        bad
          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
      }`}
    >
      {text}
    </span>
  )
}

function NumInput({
  value,
  onChange,
  width = 72,
}: {
  value: number
  onChange: (v: number) => void
  width?: number | string
}) {
  return (
    <input
      type="number"
      min={0}
      step={0.01}
      className="admin-input font-mono text-xs"
      style={{ width }}
      value={value}
      onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
    />
  )
}

function ContextInput({
  tokens,
  onChange,
  width = 80,
}: {
  tokens: number | null
  onChange: (tokens: number | null) => void
  width?: number | string
}) {
  const [text, setText] = useState<string | null>(null)
  const shown = text ?? formatContextWindow(tokens)
  return (
    <input
      className="admin-input font-mono text-xs"
      style={{ width }}
      placeholder="200K"
      title="Tokens (accepts 200K, 1M, or raw count; blank = unknown)"
      value={shown}
      onChange={(e) => {
        setText(e.target.value)
        onChange(parseContextWindow(e.target.value))
      }}
      onBlur={() => setText(null)}
    />
  )
}

function ChargeCell({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <td className="py-2 px-2.5 text-right">
      <NumInput value={value} onChange={onChange} width={68} />
    </td>
  )
}

function Chip({
  on,
  label,
  variant = 'emerald',
  onClick,
}: {
  on: boolean
  label: string
  variant?: 'emerald' | 'sky' | 'purple'
  onClick: () => void
}) {
  const activeStyles = {
    emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-[0_0_10px_rgba(0,255,136,0.15)]',
    sky: 'bg-sky-500/15 text-sky-300 border-sky-500/40 shadow-[0_0_10px_rgba(54,197,255,0.15)]',
    purple: 'bg-purple-500/15 text-purple-300 border-purple-500/40 shadow-[0_0_10px_rgba(168,85,247,0.15)]',
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-medium border transition-all cursor-pointer ${
        on
          ? activeStyles[variant]
          : 'bg-white/5 text-slate-400 border-white/10 hover:border-white/20'
      }`}
    >
      {label}
    </button>
  )
}

function StepBadge({ n, step, label, icon }: { n: number; step: number; label: string; icon: React.ReactNode }) {
  const done = step > n
  const active = step === n
  return (
    <div className="flex items-center gap-2 select-none">
      <div
        className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold border transition-all ${
          done
            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
            : active
              ? 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_12px_rgba(0,255,136,0.4)]'
              : 'bg-white/5 text-slate-400 border-white/10'
        }`}
      >
        {done ? <Check className="w-4 h-4" /> : icon}
      </div>
      <span
        className={`text-xs font-mono font-medium ${
          active ? 'text-white font-bold' : done ? 'text-slate-300' : 'text-slate-400'
        }`}
      >
        {label}
      </span>
    </div>
  )
}

function KeyStatusBadge({ status, cooldownUntil }: { status: string; cooldownUntil?: string | null }) {
  const tones: Record<string, { bg: string; text: string; border: string }> = {
    active: { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/30' },
    rate_limited: { bg: 'bg-amber-500/15', text: 'text-amber-300', border: 'border-amber-500/30' },
    invalid: { bg: 'bg-rose-500/15', text: 'text-rose-300', border: 'border-rose-500/30' },
    disabled: { bg: 'bg-white/5', text: 'text-slate-400', border: 'border-white/10' },
  }
  const tone = tones[status] ?? tones.disabled
  const cooling =
    status === 'rate_limited' && cooldownUntil ? ` (${new Date(cooldownUntil).toLocaleTimeString()})` : ''

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border ${tone.bg} ${tone.text} ${tone.border}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      <span>{status.replace('_', ' ')}{cooling}</span>
    </span>
  )
}

function HealthBadge({ health }: { health?: ProviderHealth }) {
  if (!health) {
    return (
      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white/5 text-slate-400 border border-white/10">
        gateway status pending
      </span>
    )
  }

  const [text, tone] = health.routable
    ? ['routable', 'emerald']
    : health.configError
      ? ['config invalid', 'rose']
      : !health.enabled
        ? ['disabled', 'amber']
        : health.keyCount === 0
          ? ['no API key', 'rose']
          : ['no usable key', 'rose']

  const styles = {
    emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-[0_0_10px_rgba(0,255,136,0.15)]',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    rose: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium px-2 py-0.5 rounded-md border ${
        styles[tone as keyof typeof styles]
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full bg-current ${health.routable ? 'animate-pulse' : ''}`} />
      <span>{text}</span>
    </span>
  )
}

function TestLine({
  result,
  error,
  compact,
}: {
  result?: ProviderTestResult
  error?: string
  compact?: boolean
}) {
  if (error) return <div className="text-xs text-rose-400 font-mono mt-1.5">{error}</div>
  if (!result) return null

  return (
    <div
      className={`mt-2 p-2 rounded-lg border font-mono text-xs ${
        result.ok
          ? 'bg-emerald-500/[0.06] border-emerald-500/20 text-emerald-300'
          : 'bg-rose-500/[0.06] border-rose-500/20 text-rose-300'
      }`}
    >
      <div className="flex items-center gap-2 flex-wrap">
        {result.ok ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <XCircle className="w-3.5 h-3.5 text-rose-400" />}
        <strong>{result.ok ? 'Verified Live' : result.classification.replace(/_/g, ' ')}</strong>
        <span className="text-slate-400">·</span>
        <span className="text-slate-300">{result.latencyMs}ms</span>
        {!compact && result.message && <span className="text-slate-300">— {result.message}</span>}
      </div>

      <StageChecks checks={result.checks} />

      {result.suggestion && (
        <div className="mt-1.5 text-amber-300 bg-amber-500/10 p-1.5 rounded border border-amber-500/20 text-[11px]">
          {result.suggestion}
        </div>
      )}
    </div>
  )
}

async function errorText(res: Response): Promise<string> {
  const body = (await res.json().catch(() => ({}))) as { message?: string | string[] }
  const message = Array.isArray(body.message) ? body.message.join(', ') : body.message
  return `Error: ${message ?? res.status}`
}
