'use client'

import { useState } from 'react'
import { Info } from 'lucide-react'
import { Field } from '@/components/admin/ui'
import {
  PROVIDER_AUTH_SCHEMES,
  PROVIDER_FORMAT_LABELS,
  PROVIDER_FORMATS_BY_KIND,
  PROVIDER_KIND_LABELS,
  PROVIDER_KINDS,
  type Provider,
  type ProviderAuthScheme,
  type ProviderFormat,
  type ProviderKind,
} from '../../../types'
import { LabeledField, InlineMsg, type MsgTone } from './fields'

/** The editable shape of a provider: everything except the server-owned fields. */
export type ProviderDraft = Omit<Provider, 'id' | 'modelCount'>

/**
 * One provider form for both the add-provider wizard and the edit panel. They
 * were duplicated verbatim before (page.tsx 849-939 vs 1591-1686), which is how
 * the two drifted: a field added to one was silently missing from the other.
 */

export const BLANK_PROVIDER: ProviderDraft = {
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
export function providerKind(p: Pick<Provider, 'kind'>): ProviderKind {
  return p.kind ?? 'llm'
}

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
  stt_openai_multipart:
    'OpenAI-compatible POST /v1/audio/transcriptions (multipart upload). Covers OpenAI, xAI and ' +
    'Groq transcription and any compatible host. stream=true yields SSE transcript deltas.',
  stt_smean_multipart:
    'Multipart audio upload returning an enveloped JSON body ({success, body: {text, segments, ' +
    'speakers, duration_seconds}}) — Smean Speech API v2.5 (Base URL: https://api.smean.ai, ' +
    'default path /api/v1/speech/transcriptions/) and any compatible host. Up to 200 MB / 90 min, ' +
    'diarized segments normalized automatically.',
  tts_openai_speech:
    'OpenAI-compatible POST /v1/audio/speech returning raw audio bytes. Covers OpenAI TTS and ' +
    'xAI grok-tts.',
  realtime_openai_ws:
    'The OpenAI Realtime WebSocket surface (/v1/realtime). Live bidirectional audio; the ' +
    'gateway upgrades the connection itself.',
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
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <LabeledField
          label="Identifier slug"
          hint="Lower-case id used in API paths. Cannot be changed later."
        >
          <input
            className="admin-input w-full font-mono text-sm disabled:opacity-60"
            placeholder="openrouter"
            disabled={nameLocked}
            value={draft.name}
            onChange={(e) =>
              onChange({
                ...draft,
                name: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
              })
            }
          />
        </LabeledField>

        <LabeledField label="Display name" hint="Shown to admins and in the route picker.">
          <input
            className="admin-input w-full text-sm"
            placeholder="OpenRouter"
            value={draft.label}
            onChange={(e) => onChange({ ...draft, label: e.target.value })}
          />
        </LabeledField>

        <Field label="Provider kind">
          <select
            className="admin-select w-full text-sm"
            value={providerKind(draft)}
            onChange={(e) => {
              const kind = e.target.value as ProviderKind
              // The kind scopes the format list; move the format to one the new
              // kind admits so the create body always validates.
              const format = PROVIDER_FORMATS_BY_KIND[kind][0]
              onChange({
                ...draft,
                kind,
                format,
                endpointPath: FORMAT_DEFAULTS[format].endpointPath,
                authScheme: FORMAT_DEFAULTS[format].authScheme,
              })
            }}
          >
            {PROVIDER_KINDS.map((k) => (
              <option key={k} value={k}>
                {PROVIDER_KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Provider format">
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
            {PROVIDER_FORMATS_BY_KIND[providerKind(draft)].map((f) => (
              <option key={f} value={f}>
                {PROVIDER_FORMAT_LABELS[f]}
              </option>
            ))}
          </select>
        </Field>

        <LabeledField
          label="Base URL"
          hint="Scheme + host (+ optional prefix). The adapter appends the endpoint path."
          error={draft.baseUrl && !/^https?:\/\//.test(draft.baseUrl) ? 'Must start with https://' : null}
        >
          <input
            className="admin-input w-full font-mono text-sm"
            placeholder="https://openrouter.ai/api"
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
          <LabeledField label="Endpoint path" hint="Blank = the adapter's default for this format.">
            <input
              className="admin-input w-full font-mono text-sm"
              placeholder={FORMAT_DEFAULTS[draft.format].endpointPath ?? 'built by adapter'}
              value={draft.endpointPath ?? ''}
              onChange={(e) => onChange({ ...draft, endpointPath: e.target.value || null })}
            />
          </LabeledField>
        )}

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
      </div>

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

      <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-200">
        <div className="font-semibold text-sky-300 mb-1">
          {PROVIDER_FORMAT_LABELS[draft.format]} specification
        </div>
        {FORMAT_REQUIREMENTS[draft.format]}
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
        Enabled — the gateway may route to this provider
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
        {dirty && !busy && (
          <InlineMsg text="Unsaved changes" tone="warn" />
        )}
        <InlineMsg text={message} tone={messageTone} />
      </div>
    </div>
  )
}
