'use client'

import { useState } from 'react'
import {
  AudioLines,
  Cpu,
  FileScan,
  Image as ImageIcon,
  Info,
  Sparkles,
  Video,
} from 'lucide-react'
import { Field } from '@/components/admin/ui'
import {
  AUDIO_OPERATION_LABELS,
  PROVIDER_AUTH_SCHEMES,
  PROVIDER_FORMAT_LABELS,
  PROVIDER_FORMATS_BY_KIND,
  PROVIDER_KIND_LABELS,
  PROVIDER_KINDS,
  audioOperationsForFormat,
  type AudioFormat,
  type Provider,
  type ProviderAuthScheme,
  type ProviderFormat,
  type ProviderKind,
} from '../../../types'
import { audioTransportLabel } from '../../audio/audioUtils'
import { LabeledField, InlineMsg, type MsgTone } from './fields'

/** The editable shape of a provider: everything except the server-owned fields. */
export type ProviderDraft = Omit<Provider, 'id' | 'modelCount'>

/**
 * One provider form for both the add-provider wizard and the edit panel. They
 * were duplicated verbatim before, which is how the two drifted.
 */

// Mirrors the backend's FORMAT_DEFAULTS so the form previews what the server will
// fill in when the path/auth fields are left blank.
export const FORMAT_DEFAULTS: Record<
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
  openai_audio: { endpointPath: null, authScheme: 'bearer' },
  smean_audio: { endpointPath: null, authScheme: 'bearer' },
  stt_openai_multipart: { endpointPath: '/v1/audio/transcriptions', authScheme: 'bearer' },
  stt_smean_multipart: { endpointPath: '/api/v1/speech/transcriptions/', authScheme: 'bearer' },
  tts_openai_speech: { endpointPath: '/v1/audio/speech', authScheme: 'bearer' },
  realtime_openai_ws: { endpointPath: '/v1/realtime', authScheme: 'bearer' },
  stt_smean_stream: { endpointPath: '/api/v1/speech/stream/start/', authScheme: 'bearer' },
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

export function blankProviderForKind(kind: ProviderKind = 'llm'): ProviderDraft {
  const format = kind === 'llm' ? 'openai_chat' : PROVIDER_FORMATS_BY_KIND[kind][0]
  return {
    name: '',
    label: '',
    kind,
    format,
    baseUrl: '',
    endpointPath: kind === 'llm' ? null : FORMAT_DEFAULTS[format].endpointPath,
    authScheme: FORMAT_DEFAULTS[format].authScheme,
    supportsReasoning: false,
    supportsImage: false,
    enabled: true,
  }
}

export const BLANK_PROVIDER: ProviderDraft = blankProviderForKind('llm')

/** The kind a row carries once the backend has one, defaulting for pre-kind data. */
export function providerKind(p: Pick<Provider, 'kind'>): ProviderKind {
  return p.kind ?? 'llm'
}

export interface AudioProviderPreset {
  id: string
  slug: string
  label: string
  capability: string
  format: AudioFormat
  baseUrl: string
  hint: string
}

/**
 * One-click audio provider templates — one unified provider row + one API key per
 * vendor, matching LLM providers. Every field remains editable after picking a
 * preset so any compatible upstream host works with zero code changes.
 */
export const AUDIO_PROVIDER_PRESETS: readonly AudioProviderPreset[] = [
  {
    id: 'openai-audio',
    slug: 'openai-audio',
    label: 'OpenAI Audio',
    capability: 'STT · TTS · Voice · Live Translation',
    format: 'openai_audio',
    baseUrl: 'https://api.openai.com',
    hint: 'One OpenAI provider row serving /v1/audio/transcriptions, /v1/audio/speech, and /v1/realtime',
  },
  {
    id: 'groq-audio',
    slug: 'groq-audio',
    label: 'Groq Audio',
    capability: 'OpenAI-compatible STT/TTS',
    format: 'openai_audio',
    baseUrl: 'https://api.groq.com/openai',
    hint: 'Groq OpenAI-compatible audio host (Whisper STT & TTS under one provider row)',
  },
  {
    id: 'xai-audio',
    slug: 'xai-audio',
    label: 'xAI Audio',
    capability: 'OpenAI-compatible TTS/Voice',
    format: 'openai_audio',
    baseUrl: 'https://api.x.ai',
    hint: 'xAI OpenAI-compatible audio host (grok-tts & realtime under one provider row)',
  },
  {
    id: 'smean',
    slug: 'smean',
    label: 'Smean Speech',
    capability: 'Batch & Realtime STT',
    format: 'smean_audio',
    baseUrl: 'https://api.smean.ai',
    hint: 'One Smean Speech API v2.5 provider row serving both batch and realtime streaming STT',
  },
] as const

const FORMAT_PLACEHOLDERS: Record<
  ProviderFormat,
  { slug: string; label: string; baseUrl: string }
> = {
  anthropic_messages: {
    slug: 'deepseek',
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com',
  },
  openai_chat: {
    slug: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api',
  },
  openai_responses: {
    slug: 'openai-responses',
    label: 'OpenAI Responses',
    baseUrl: 'https://api.openai.com',
  },
  genai: {
    slug: 'google-genai',
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com',
  },
  bedrock_anthropic: {
    slug: 'bedrock-us-east-1',
    label: 'AWS Bedrock',
    baseUrl: 'https://bedrock-runtime.us-east-1.amazonaws.com',
  },
  'kiro-provider': {
    slug: 'kiro-us-east-1',
    label: 'Kiro (AWS CodeWhisperer)',
    baseUrl: 'https://q.us-east-1.amazonaws.com',
  },
  ocr_openai_chat: {
    slug: 'deepseek-ocr',
    label: 'DeepSeek OCR',
    baseUrl: 'https://api.deepseek.com',
  },
  ocr_anthropic_messages: {
    slug: 'claude-ocr',
    label: 'Claude Vision OCR',
    baseUrl: 'https://api.anthropic.com',
  },
  openai_audio: {
    slug: 'openai-audio',
    label: 'OpenAI Audio',
    baseUrl: 'https://api.openai.com',
  },
  smean_audio: {
    slug: 'smean',
    label: 'Smean Speech',
    baseUrl: 'https://api.smean.ai',
  },
  stt_openai_multipart: {
    slug: 'openai-stt',
    label: 'OpenAI STT',
    baseUrl: 'https://api.openai.com',
  },
  stt_smean_multipart: {
    slug: 'smean-stt',
    label: 'Smean Speech (Batch)',
    baseUrl: 'https://api.smean.ai',
  },
  tts_openai_speech: {
    slug: 'openai-tts',
    label: 'OpenAI TTS',
    baseUrl: 'https://api.openai.com',
  },
  realtime_openai_ws: {
    slug: 'openai-realtime',
    label: 'OpenAI Realtime / Live Translation',
    baseUrl: 'https://api.openai.com',
  },
  stt_smean_stream: {
    slug: 'smean-realtime',
    label: 'Smean Speech (Realtime)',
    baseUrl: 'https://api.smean.ai',
  },
  openai_images: {
    slug: 'openai-images',
    label: 'OpenAI Images',
    baseUrl: 'https://api.openai.com',
  },
  dashscope_multimodal: {
    slug: 'qwen-images',
    label: 'Qwen Cloud Images',
    baseUrl: 'https://dashscope-intl.aliyuncs.com',
  },
  dashscope_video: {
    slug: 'qwen-videos',
    label: 'Qwen Cloud Videos',
    baseUrl: 'https://dashscope-intl.aliyuncs.com',
  },
}

export const FORMAT_REQUIREMENTS: Record<ProviderFormat, string> = {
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
    "foundation model identifier; bare foundation id may be refused if throughput isn't configured.",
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
  openai_audio:
    'Unified OpenAI-compatible audio host (OpenAI, Groq, xAI, Fireworks, self-hosted). Leave ' +
    'endpoint path blank — one provider row and one API key automatically routes STT ' +
    '(/v1/audio/transcriptions), TTS (/v1/audio/speech), and Realtime Voice / Live Translation ' +
    '(/v1/realtime) based on each model’s operation.',
  smean_audio:
    'Unified Smean Speech API v2.5 host (Base URL: https://api.smean.ai) and compatible servers. ' +
    'Leave endpoint path blank — one provider row and one API key routes both batch STT ' +
    '(/api/v1/speech/transcriptions/) and realtime streaming STT (/api/v1/speech/stream/start/).',
  stt_openai_multipart:
    'OpenAI-compatible POST /v1/audio/transcriptions (multipart upload). Covers OpenAI, xAI and ' +
    'Groq transcription and any compatible host. stream=true yields SSE transcript deltas.',
  stt_smean_multipart:
    'Multipart audio upload returning an enveloped JSON body ({success, body: {text, segments, ' +
    'speakers, duration_seconds}}) — Smean Speech API v2.5 (Base URL: https://api.smean.ai, ' +
    'default path /api/v1/speech/transcriptions/) and any compatible host. Up to 200 MB / 90 min, ' +
    'diarized segments normalized automatically.',
  tts_openai_speech:
    'OpenAI-compatible POST /v1/audio/speech returning raw audio bytes. Covers OpenAI TTS, ' +
    'xAI grok-tts, and any compatible speech host.',
  realtime_openai_ws:
    'The OpenAI Realtime WebSocket surface (/v1/realtime). Live bidirectional audio serving BOTH ' +
    'Speech-to-Speech Voice Assistants and simultaneous Live Translation; the gateway upgrades ' +
    'the connection and applies language/interpreter instructions automatically.',
  stt_smean_stream:
    'Hybrid HTTP-POST + SSE realtime speech-to-text (Base URL: https://api.smean.ai, default path ' +
    '/api/v1/speech/stream/start/, X-STT-Session-Token raw PCM16LE chunk uplink, SSE partial/final ' +
    'downlink) — Smean Speech API v2.5 and compatible hosts. Bridged cleanly onto Rayu’s unified ' +
    '/v1/realtime WebSocket.',
  openai_images:
    'OpenAI-compatible POST /v1/images/generations — synchronous JSON in/out with the result in ' +
    'data[].url or data[].b64_json. Covers OpenAI, Together, Qwen Cloud compatible-mode, and any ' +
    'host implementing that surface. Generate-only.',
  dashscope_multimodal:
    'Alibaba DashScope multimodal-generation surface: synchronous POST with the image result at ' +
    'output.choices[0].message.content. Supports BOTH generation and editing (reference images ' +
    'in the message content). Used by the Qwen Token Plan image models.',
  dashscope_video:
    'Alibaba DashScope AIGC video-synthesis task API: POST creates a task (X-DashScope-Async: ' +
    'enable), then GET /api/v1/tasks/{task_id} is polled until SUCCEEDED. Used by the Qwen ' +
    'Token Plan video models.',
}

const KIND_TAB_META: Record<
  ProviderKind,
  { shortLabel: string; icon: React.ComponentType<{ className?: string }> }
> = {
  llm: { shortLabel: 'LLM', icon: Cpu },
  audio: { shortLabel: 'Audio (STT · TTS · Live)', icon: AudioLines },
  image: { shortLabel: 'Image', icon: ImageIcon },
  video: { shortLabel: 'Video', icon: Video },
  ocr: { shortLabel: 'OCR', icon: FileScan },
}

/**
 * The provider fields themselves. `nameLocked` is true when editing an existing
 * provider: the slug is the API path key, so the backend never renames it.
 */
export function ProviderFields({
  draft,
  onChange,
  nameLocked = false,
}: {
  draft: ProviderDraft
  onChange: (draft: ProviderDraft) => void
  nameLocked?: boolean
}) {
  const kind = providerKind(draft)
  const placeholders = FORMAT_PLACEHOLDERS[draft.format] ?? FORMAT_PLACEHOLDERS.openai_chat
  const audioOps = kind === 'audio' ? audioOperationsForFormat(draft.format) : []

  function switchKind(nextKind: ProviderKind) {
    if (nextKind === kind) return
    const format = nextKind === 'llm' ? 'openai_chat' : PROVIDER_FORMATS_BY_KIND[nextKind][0]
    onChange({
      ...draft,
      kind: nextKind,
      format,
      endpointPath: FORMAT_DEFAULTS[format].endpointPath,
      authScheme: FORMAT_DEFAULTS[format].authScheme,
      ...(nextKind !== 'llm' ? { supportsReasoning: false, supportsImage: false } : {}),
    })
  }

  function applyAudioPreset(preset: AudioProviderPreset) {
    const isPresetSlug =
      !draft.name || AUDIO_PROVIDER_PRESETS.some((p) => p.slug === draft.name)
    const isPresetLabel =
      !draft.label || AUDIO_PROVIDER_PRESETS.some((p) => p.label === draft.label)
    onChange({
      ...draft,
      kind: 'audio',
      format: preset.format,
      baseUrl: preset.baseUrl,
      endpointPath: FORMAT_DEFAULTS[preset.format].endpointPath,
      authScheme: FORMAT_DEFAULTS[preset.format].authScheme,
      name: !nameLocked && isPresetSlug ? preset.slug : draft.name,
      label: isPresetLabel ? preset.label : draft.label,
      supportsReasoning: false,
      supportsImage: false,
    })
  }

  return (
    <div className="space-y-4">
      {/* Visual Modality / Kind selector */}
      <div className="space-y-1.5">
        <div className="admin-field-label">Provider modality</div>
        <div className="flex flex-wrap gap-1.5">
          {PROVIDER_KINDS.map((k) => {
            const meta = KIND_TAB_META[k]
            const Icon = meta.icon
            const active = k === kind
            return (
              <button
                key={k}
                type="button"
                onClick={() => switchKind(k)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{meta.shortLabel}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Quick presets for Audio providers (STT, TTS, Realtime & Live Translation) */}
      {!nameLocked && kind === 'audio' && (
        <div className="p-3 rounded-xl border border-white/10 bg-black/25 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Quick audio presets (STT · TTS · Live Translation)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {AUDIO_PROVIDER_PRESETS.map((preset) => {
              const selected =
                draft.format === preset.format &&
                draft.baseUrl.replace(/\/+$/, '') === preset.baseUrl
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.hint}
                  onClick={() => applyAudioPreset(preset)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                    selected
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07] hover:border-white/20'
                  }`}
                >
                  <span>{preset.label}</span>
                  <span className="ml-1.5 text-[10px] text-slate-500">{preset.capability}</span>
                </button>
              )
            })}
          </div>
          <p className="m-0 text-[11px] text-slate-500">
            Using another STT, TTS, or Live Translation vendor? Pick the matching wire protocol below
            and enter its Base URL — zero code required.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <LabeledField
          label="Identifier slug"
          hint="Lower-case id used in API paths. Cannot be changed later."
        >
          <input
            className="admin-input w-full font-mono text-sm disabled:opacity-60"
            placeholder={placeholders.slug}
            disabled={nameLocked}
            value={draft.name}
            onChange={(e) =>
              onChange({
                ...draft,
                name: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '-'),
              })
            }
          />
        </LabeledField>

        <LabeledField label="Display name" hint="Shown to admins and in the model picker.">
          <input
            className="admin-input w-full text-sm"
            placeholder={placeholders.label}
            value={draft.label}
            onChange={(e) => onChange({ ...draft, label: e.target.value })}
          />
        </LabeledField>

        <Field label="Wire protocol (format)">
          <select
            className="admin-select w-full text-sm"
            value={draft.format}
            onChange={(e) => {
              const format = e.target.value as ProviderFormat
              onChange({
                ...draft,
                format,
                endpointPath: FORMAT_DEFAULTS[format].endpointPath,
                authScheme: FORMAT_DEFAULTS[format].authScheme,
              })
            }}
          >
            {PROVIDER_FORMATS_BY_KIND[kind].map((f) => (
              <option key={f} value={f}>
                {PROVIDER_FORMAT_LABELS[f]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Auth scheme">
          <select
            className="admin-select w-full text-sm"
            value={draft.authScheme}
            onChange={(e) =>
              onChange({ ...draft, authScheme: e.target.value as ProviderAuthScheme })
            }
          >
            {PROVIDER_AUTH_SCHEMES.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </Field>

        <LabeledField
          label="Base URL"
          hint="Scheme + host (+ optional prefix). The adapter appends the endpoint path."
          error={
            draft.baseUrl && !/^https?:\/\//.test(draft.baseUrl)
              ? 'Must start with https://'
              : null
          }
        >
          <input
            className="admin-input w-full font-mono text-sm"
            placeholder={placeholders.baseUrl}
            value={draft.baseUrl}
            onChange={(e) => onChange({ ...draft, baseUrl: e.target.value })}
          />
        </LabeledField>

        {draft.format === 'kiro-provider' ? (
          <div className="flex items-start gap-2 text-xs text-slate-400 font-mono px-1">
            <Info className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
            <span>
              Endpoint path is fixed to <code className="text-slate-300">/</code> — the base URL
              supplies the AWS region ({'https://q.<region>.amazonaws.com'}).
            </span>
          </div>
        ) : (
          <LabeledField
            label="Endpoint path"
            hint={
              draft.format === 'openai_audio' || draft.format === 'smean_audio'
                ? 'Leave blank — each model operation automatically uses its standard path.'
                : "Blank = the adapter's default for this format."
            }
            error={
              (draft.format === 'openai_audio' || draft.format === 'smean_audio') &&
              draft.endpointPath?.trim()
                ? 'Warning: setting a fixed path on a unified audio format overrides every operation (STT, TTS, Realtime) to that single path.'
                : null
            }
          >
            <input
              className="admin-input w-full font-mono text-sm"
              placeholder={FORMAT_DEFAULTS[draft.format].endpointPath ?? 'auto per operation'}
              value={draft.endpointPath ?? ''}
              onChange={(e) => onChange({ ...draft, endpointPath: e.target.value || null })}
            />
          </LabeledField>
        )}
      </div>

      {/* LLM-only model capability defaults — hidden for Audio, Image, Video, OCR */}
      {kind === 'llm' && (
        <div className="flex flex-wrap items-center gap-4">
          <DefaultToggle
            label="Reasoning on by default for new models"
            value={draft.supportsReasoning}
            onChange={(v) => onChange({ ...draft, supportsReasoning: v })}
          />
          <DefaultToggle
            label="Image input on by default for new models"
            value={draft.supportsImage}
            onChange={(v) => onChange({ ...draft, supportsImage: v })}
          />
        </div>
      )}

      <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-200 space-y-1.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="font-semibold text-sky-300">
            {PROVIDER_FORMAT_LABELS[draft.format]} specification
          </div>
          {kind === 'audio' && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {audioOps.map((op) => (
                <span
                  key={op}
                  className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[10px]"
                >
                  {AUDIO_OPERATION_LABELS[op]}
                </span>
              ))}
              <span className="px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-slate-300 font-mono text-[10px]">
                {audioTransportLabel(draft.format)}
              </span>
            </div>
          )}
        </div>
        <div>{FORMAT_REQUIREMENTS[draft.format]}</div>
      </div>
    </div>
  )
}

function DefaultToggle({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
      <input
        type="checkbox"
        className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  )
}

/**
 * Edit panel for an existing provider. It edits a local copy and PATCHes the same
 * body the page sent before this redesign; the parent owns the request.
 */
export function ProviderForm({
  provider,
  busy,
  message,
  messageTone = 'ok',
  onSave,
  onCancel,
}: {
  provider: Provider
  busy?: boolean
  message?: string
  messageTone?: MsgTone
  onSave: (next: Provider) => void | Promise<void>
  onCancel?: () => void
}) {
  const [draft, setDraft] = useState<ProviderDraft>({
    name: provider.name,
    label: provider.label,
    kind: providerKind(provider),
    format: provider.format,
    baseUrl: provider.baseUrl,
    endpointPath: provider.endpointPath,
    authScheme: provider.authScheme,
    supportsReasoning: provider.supportsReasoning,
    supportsImage: provider.supportsImage,
    enabled: provider.enabled,
  })

  const dirty =
    draft.enabled !== provider.enabled ||
    draft.label !== provider.label ||
    (draft.kind ?? 'llm') !== providerKind(provider) ||
    draft.format !== provider.format ||
    draft.baseUrl !== provider.baseUrl ||
    draft.endpointPath !== provider.endpointPath ||
    draft.authScheme !== provider.authScheme ||
    draft.supportsReasoning !== provider.supportsReasoning ||
    draft.supportsImage !== provider.supportsImage

  return (
    <div className="space-y-4">
      <ProviderFields draft={draft} onChange={setDraft} nameLocked />
      <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
        <input
          type="checkbox"
          className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
          checked={draft.enabled}
          onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
        />
        Enabled — the gateway may route to this {PROVIDER_KIND_LABELS[providerKind(draft)].toLowerCase()} provider
      </label>
      <div className="flex items-center gap-3 flex-wrap">
        <button
          className="btn-primary text-xs py-2 px-4"
          disabled={busy || !draft.baseUrl}
          onClick={() =>
            onSave({
              ...provider,
              ...draft,
              kind: providerKind(draft),
              endpointPath: draft.endpointPath === '' ? null : draft.endpointPath,
            } as Provider)
          }
        >
          {busy ? 'Saving…' : 'Save connection'}
        </button>
        {onCancel && (
          <button className="btn-ghost text-xs py-2 px-4" onClick={onCancel}>
            Cancel
          </button>
        )}
        {dirty && !busy && <InlineMsg text="Unsaved changes" tone="warn" />}
        <InlineMsg text={message} tone={messageTone} />
      </div>
    </div>
  )
}
