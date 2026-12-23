import {
  AUDIO_FORMAT_OPERATIONS,
  MAX_AUDIO_CREDITS_PER_SECOND,
  MAX_MEDIA_SORT_ORDER,
  audioOperationsForFormat,
  type AudioFormat,
  type AudioModel,
  type AudioOperation,
  type Provider,
  type ProviderFormat,
} from '../../types'
import { validateDiscountPercent, normalizeDiscountPercent } from '@/lib/modelDiscount'

/** 1 USD = 1e11 nano-cents (1 nano-cent = 1e-9 cent = 1e-11 USD). */
export const NANO_CENTS_PER_USD = 1e11

export type AudioCategory = 'stt' | 'tts' | 'live_translation' | 'voice'
export type AudioTabId = AudioCategory | 'all'

export const AUDIO_CATEGORY_LABELS: Record<AudioCategory, string> = {
  stt: 'Speech-to-Text (STT)',
  tts: 'Text-to-Speech (TTS)',
  live_translation: 'Live Translation',
  voice: 'Realtime Voice',
}

export const AUDIO_SAMPLE_RATE_OPTIONS = [8000, 16000, 24000, 44100, 48000] as const

export interface AudioDraft {
  code: string
  label: string
  providerId: number
  upstreamModelId: string
  operation: AudioOperation
  creditsPerInputSecond: string
  creditsPerOutputSecond: string
  costUsdPerInputSecond: string
  costUsdPerOutputSecond: string
  discountPercent: number
  maxDurationSeconds: string
  maxBytesMb: string
  inCodecs: string
  outCodec: string
  voices: string
  defaultParams: string
  allowedPlanCodes: string[]
  sortOrder: number
  enabled: boolean
}

export type AudioFieldErrors = Partial<Record<string, string>>

export interface AudioModelPreset {
  id: string
  name: string
  badge: string
  category: AudioCategory
  format: AudioFormat
  operation: AudioOperation
  description: string
  defaults: Partial<Omit<AudioDraft, 'providerId'>>
}

export const AUDIO_MODEL_PRESETS: readonly AudioModelPreset[] = [
  {
    id: 'smean-stt-batch',
    name: 'Smean Batch STT',
    badge: 'STT Batch',
    category: 'stt',
    format: 'smean_audio',
    operation: 'stt_batch',
    description: 'Khmer & multilingual file transcription (up to 90 min / 200 MB, diarized).',
    defaults: {
      code: 'rayu-stt-smean',
      label: 'Rayu Transcribe (Smean Khmer/Multilingual)',
      upstreamModelId: 'smean-stt-v2.5',
      creditsPerInputSecond: '0.01',
      costUsdPerInputSecond: '0.0001',
      maxDurationSeconds: '5400',
      maxBytesMb: '200',
      inCodecs: 'mp3, m4a, wav, aac, flac, ogg, opus, webm',
      outCodec: '',
      voices: '',
      defaultParams: '',
    },
  },
  {
    id: 'smean-stt-stream',
    name: 'Smean Live Stream STT',
    badge: 'STT Realtime',
    category: 'stt',
    format: 'smean_audio',
    operation: 'stt_realtime',
    description: 'Low-latency PCM16LE live streaming transcription bridged to /v1/realtime.',
    defaults: {
      code: 'rayu-stt-smean-stream',
      label: 'Rayu Live Transcribe (Smean Realtime)',
      upstreamModelId: 'smean-stream-v2.5',
      creditsPerInputSecond: '0.015',
      costUsdPerInputSecond: '0.00015',
      maxDurationSeconds: '1800',
      maxBytesMb: '',
      inCodecs: '',
      outCodec: '',
      voices: '',
      defaultParams: JSON.stringify({ language: 'km-KH', sample_rate: 16000 }),
    },
  },
  {
    id: 'openai-stt-batch',
    name: 'OpenAI / Groq Batch STT',
    badge: 'STT Batch',
    category: 'stt',
    format: 'openai_audio',
    operation: 'stt_batch',
    description: 'OpenAI-compatible /v1/audio/transcriptions (OpenAI, Groq Whisper, xAI).',
    defaults: {
      code: 'rayu-stt-openai',
      label: 'Rayu Transcribe (OpenAI-compatible)',
      upstreamModelId: 'gpt-4o-mini-transcribe',
      creditsPerInputSecond: '0.01',
      costUsdPerInputSecond: '0.0001',
      maxDurationSeconds: '3600',
      maxBytesMb: '64',
      inCodecs: 'wav, mp3, ogg, flac, m4a, webm, mp4',
      outCodec: '',
      voices: '',
      defaultParams: '',
    },
  },
  {
    id: 'openai-tts-batch',
    name: 'OpenAI / xAI TTS',
    badge: 'TTS Batch',
    category: 'tts',
    format: 'openai_audio',
    operation: 'tts_batch',
    description: 'OpenAI-compatible /v1/audio/speech returning MP3/audio bytes.',
    defaults: {
      code: 'rayu-tts-openai',
      label: 'Rayu Speak (OpenAI-compatible)',
      upstreamModelId: 'gpt-4o-mini-tts',
      creditsPerOutputSecond: '0.02',
      costUsdPerOutputSecond: '0.0002',
      maxDurationSeconds: '',
      maxBytesMb: '',
      inCodecs: '',
      outCodec: 'mp3',
      voices: 'alloy, echo, fable, onyx, nova, shimmer',
      defaultParams: '',
    },
  },
  {
    id: 'openai-live-translation',
    name: 'Live Speech Translator',
    badge: 'Live Translation',
    category: 'live_translation',
    format: 'openai_audio',
    operation: 'live_translation',
    description: 'Simultaneous live speech-to-speech & text translation over /v1/realtime.',
    defaults: {
      code: 'rayu-translate-live',
      label: 'Rayu Live Translator (Realtime)',
      upstreamModelId: 'gpt-4o-realtime-preview',
      creditsPerInputSecond: '0.02',
      creditsPerOutputSecond: '0.04',
      costUsdPerInputSecond: '0.0002',
      costUsdPerOutputSecond: '0.0004',
      maxDurationSeconds: '1800',
      maxBytesMb: '',
      inCodecs: '',
      outCodec: 'pcm16',
      voices: 'alloy, echo, shimmer',
      defaultParams: JSON.stringify({
        source_language: 'km-KH',
        target_language: 'en',
      }),
    },
  },
  {
    id: 'openai-realtime-voice',
    name: 'Realtime Voice Assistant',
    badge: 'Speech-to-Speech',
    category: 'voice',
    format: 'openai_audio',
    operation: 'speech_to_speech',
    description: 'Bidirectional conversational voice session over /v1/realtime.',
    defaults: {
      code: 'rayu-voice-openai',
      label: 'Rayu Voice (Realtime)',
      upstreamModelId: 'gpt-4o-realtime-preview',
      creditsPerInputSecond: '0.02',
      creditsPerOutputSecond: '0.04',
      costUsdPerInputSecond: '0.0002',
      costUsdPerOutputSecond: '0.0004',
      maxDurationSeconds: '1800',
      maxBytesMb: '',
      inCodecs: '',
      outCodec: 'pcm16',
      voices: 'alloy, echo, shimmer',
      defaultParams: '',
    },
  },
] as const

/** Dollars text → whole nano-cents. Null when blank or non-finite. */
export function usdTextToNanoCents(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const usd = Number(trimmed)
  if (!Number.isFinite(usd)) return null
  return Math.round(usd * NANO_CENTS_PER_USD)
}

/** Nano-cents (string | number from BigInt JSON) → plain non-scientific dollars text. */
export function nanoCentsToUsdText(raw: string | number | null | undefined): string {
  const n = Number(raw ?? 0)
  if (!Number.isFinite(n) || n <= 0) return '0'
  // Avoid JS scientific notation (e.g. "1e-7") inside `<input type="number">`.
  return (n / NANO_CENTS_PER_USD).toFixed(11).replace(/\.?0+$/, '')
}

export function fmtUsdFromNanoCents(raw: string | number | null | undefined): string {
  const n = Number(raw ?? 0)
  if (!Number.isFinite(n) || n <= 0) return '$0'
  return `$${(n / NANO_CENTS_PER_USD).toLocaleString(undefined, {
    maximumFractionDigits: 11,
  })}`
}

export function fmtAudioCredits(v: number): string {
  if (!Number.isFinite(v)) return '0'
  return v.toLocaleString(undefined, { maximumFractionDigits: 4 })
}

export function fmtUsdPerMinute(usdPerSecText: string): string | null {
  const trimmed = usdPerSecText.trim()
  if (!trimmed) return null
  const perSec = Number(trimmed)
  if (!Number.isFinite(perSec) || perSec < 0) return null
  const perMin = perSec * 60
  return `$${perMin.toLocaleString(undefined, { maximumFractionDigits: 6 })}/min`
}

export function fmtCreditsPerMinute(creditsPerSecText: string): string | null {
  const trimmed = creditsPerSecText.trim()
  if (!trimmed) return null
  const perSec = Number(trimmed)
  if (!Number.isFinite(perSec) || perSec <= 0) return null
  return `≈ ${fmtAudioCredits(perSec * 60)} credits/min`
}

export function audioCategoryForOperation(op: AudioOperation): AudioCategory {
  switch (op) {
    case 'stt_batch':
    case 'stt_realtime':
      return 'stt'
    case 'tts_batch':
    case 'tts_realtime':
      return 'tts'
    case 'live_translation':
      return 'live_translation'
    case 'speech_to_speech':
      return 'voice'
  }
}

export function audioOperationMeters(op: AudioOperation): { input: boolean; output: boolean } {
  switch (op) {
    case 'stt_batch':
    case 'stt_realtime':
      return { input: true, output: false }
    case 'tts_batch':
    case 'tts_realtime':
      return { input: false, output: true }
    case 'speech_to_speech':
    case 'live_translation':
      return { input: true, output: true }
  }
}

export function allowedOperationsForAudioProvider(
  p: Pick<Provider, 'format'> | undefined,
): readonly AudioOperation[] {
  if (!p) return []
  return audioOperationsForFormat(p.format)
}

export function defaultOperationForAudioProvider(
  p: Pick<Provider, 'format'> | undefined,
  preferredCategory?: AudioCategory,
): AudioOperation {
  if (!p) {
    if (preferredCategory === 'tts') return 'tts_batch'
    if (preferredCategory === 'live_translation') return 'live_translation'
    if (preferredCategory === 'voice') return 'speech_to_speech'
    return 'stt_batch'
  }
  const allowed = audioOperationsForFormat(p.format)
  if (preferredCategory) {
    const match = allowed.find((op) => audioCategoryForOperation(op) === preferredCategory)
    if (match) return match
  }
  return AUDIO_FORMAT_OPERATIONS[p.format as AudioFormat] ?? allowed[0] ?? 'stt_batch'
}

export function providerMatchesAudioCategory(
  p: Pick<Provider, 'kind' | 'format'>,
  category: AudioCategory,
): boolean {
  if (p.kind !== 'audio') return false
  return audioOperationsForFormat(p.format).some(
    (op) => audioCategoryForOperation(op) === category,
  )
}

export function audioEndpointForOperation(op: AudioOperation): string {
  switch (op) {
    case 'stt_batch':
      return 'POST /v1/audio/transcriptions'
    case 'tts_batch':
      return 'POST /v1/audio/speech'
    case 'stt_realtime':
    case 'tts_realtime':
    case 'speech_to_speech':
    case 'live_translation':
      return 'POST /v1/realtime/ticket → WS /v1/realtime'
  }
}

export function audioTransportLabel(format: ProviderFormat): string {
  switch (format) {
    case 'openai_audio':
      return 'Unified OpenAI audio (HTTP + /v1/realtime WS)'
    case 'smean_audio':
      return 'Unified Smean Speech v2.5 (HTTP multipart + SSE stream)'
    case 'stt_openai_multipart':
    case 'stt_smean_multipart':
      return 'Multipart HTTP upload'
    case 'tts_openai_speech':
      return 'JSON → raw audio bytes'
    case 'stt_smean_stream':
      return 'HTTP PCM16LE + SSE → /v1/realtime'
    case 'realtime_openai_ws':
      return 'Bidirectional WebSocket → /v1/realtime'
    default:
      return format
  }
}

export function parseCsvList(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function blankAudioDraft(
  providers: Provider[],
  preferredCategory?: AudioCategory,
  lockedProvider?: Provider,
): AudioDraft {
  const chosenProvider =
    lockedProvider ??
    (preferredCategory
      ? providers.find((p) => providerMatchesAudioCategory(p, preferredCategory) && p.enabled) ??
        providers.find((p) => providerMatchesAudioCategory(p, preferredCategory)) ??
        providers[0]
      : providers.find((p) => p.enabled) ?? providers[0])

  const op = defaultOperationForAudioProvider(chosenProvider, preferredCategory)
  const isStt = op === 'stt_batch' || op === 'stt_realtime'
  const isLiveTranslation = op === 'live_translation'
  return {
    code: '',
    label: '',
    providerId: chosenProvider?.id ?? 0,
    upstreamModelId: '',
    operation: op,
    creditsPerInputSecond: op === 'stt_realtime' ? '0.015' : isLiveTranslation ? '0.02' : '0.01',
    creditsPerOutputSecond: isLiveTranslation || op === 'speech_to_speech' ? '0.04' : '0.02',
    costUsdPerInputSecond: '',
    costUsdPerOutputSecond: '',
    discountPercent: 0,
    maxDurationSeconds: '',
    maxBytesMb: '',
    inCodecs: op === 'stt_batch' ? 'mp3, m4a, wav, aac, flac, ogg, opus, webm' : '',
    outCodec: isStt ? '' : op === 'tts_batch' ? 'mp3' : 'pcm16',
    voices: isStt ? '' : op === 'tts_batch' ? 'alloy, echo, fable, onyx, nova, shimmer' : 'alloy, echo, shimmer',
    defaultParams:
      op === 'stt_realtime'
        ? JSON.stringify({ language: 'km-KH', sample_rate: 16000 })
        : isLiveTranslation
          ? JSON.stringify({ source_language: 'km-KH', target_language: 'en' })
          : '',
    allowedPlanCodes: [],
    sortOrder: 0,
    enabled: true,
  }
}

export function audioToDraft(m: AudioModel): AudioDraft {
  return {
    code: m.code,
    label: m.label,
    providerId: m.providerId,
    upstreamModelId: m.upstreamModelId,
    operation: m.operation,
    creditsPerInputSecond: String(m.creditsPerInputSecond ?? 0),
    creditsPerOutputSecond: String(m.creditsPerOutputSecond ?? 0),
    costUsdPerInputSecond: nanoCentsToUsdText(m.costPerInputSecondNanoCents),
    costUsdPerOutputSecond: nanoCentsToUsdText(m.costPerOutputSecondNanoCents),
    discountPercent: normalizeDiscountPercent(m.discountPercent),
    maxDurationSeconds: m.maxDurationSeconds != null ? String(m.maxDurationSeconds) : '',
    maxBytesMb:
      m.maxBytes != null ? String(Math.round((m.maxBytes / (1024 * 1024)) * 100) / 100) : '',
    inCodecs: Array.isArray(m.inCodecs) ? m.inCodecs.join(', ') : '',
    outCodec: m.outCodec ?? '',
    voices: Array.isArray(m.voices) ? m.voices.join(', ') : '',
    defaultParams: m.defaultParams ? JSON.stringify(m.defaultParams, null, 2) : '',
    allowedPlanCodes: m.allowedPlanCodes ?? [],
    sortOrder: m.sortOrder,
    enabled: m.enabled,
  }
}

/** Clones an existing model into a fresh Create draft with an empty unique `code`. */
export function duplicateAudioDraft(m: AudioModel): AudioDraft {
  const base = audioToDraft(m)
  return {
    ...base,
    code: '',
    label: `${base.label} (Copy)`,
    enabled: false,
  }
}

/** Protocol family for matching audio model presets to the right provider family. */
function audioProtocolFamily(format: ProviderFormat): 'smean' | 'openai' | 'other' {
  if (
    format === 'smean_audio' ||
    format === 'stt_smean_multipart' ||
    format === 'stt_smean_stream'
  ) {
    return 'smean'
  }
  if (
    format === 'openai_audio' ||
    format === 'stt_openai_multipart' ||
    format === 'tts_openai_speech' ||
    format === 'realtime_openai_ws'
  ) {
    return 'openai'
  }
  return 'other'
}

/**
 * Updates `draft.operation` and, when creating a new model (or when newly metered
 * prices are zero/blank), populates sensible starter defaults for the newly visible
 * fields so switching operations on a unified provider (`openai_audio` / `smean_audio`)
 * never leaves required voices, codecs, or prices empty.
 */
export function switchAudioDraftOperation(
  draft: AudioDraft,
  nextOp: AudioOperation,
  editing: boolean,
): AudioDraft {
  const next: AudioDraft = { ...draft, operation: nextOp }
  const meters = audioOperationMeters(nextOp)
  const isZeroOrBlank = (v: string) => {
    const t = v.trim()
    return t === '' || Number(t) <= 0
  }

  if (meters.input && isZeroOrBlank(next.creditsPerInputSecond)) {
    next.creditsPerInputSecond =
      nextOp === 'stt_realtime'
        ? '0.015'
        : nextOp === 'live_translation' || nextOp === 'speech_to_speech'
          ? '0.02'
          : '0.01'
  }
  if (meters.output && isZeroOrBlank(next.creditsPerOutputSecond)) {
    next.creditsPerOutputSecond =
      nextOp === 'live_translation' || nextOp === 'speech_to_speech' ? '0.04' : '0.02'
  }

  if (!editing) {
    if (nextOp === 'stt_batch' && !next.inCodecs.trim()) {
      next.inCodecs = 'mp3, m4a, wav, aac, flac, ogg, opus, webm'
    }
    if (nextOp === 'tts_batch') {
      if (!next.outCodec.trim()) next.outCodec = 'mp3'
      if (!next.voices.trim()) next.voices = 'alloy, echo, fable, onyx, nova, shimmer'
    }
    if (nextOp === 'speech_to_speech' || nextOp === 'live_translation') {
      if (!next.outCodec.trim() || next.outCodec.trim() === 'mp3') next.outCodec = 'pcm16'
      if (!next.voices.trim()) next.voices = 'alloy, echo, shimmer'
    }
    if (nextOp === 'stt_realtime' && !next.defaultParams.trim()) {
      next.defaultParams = JSON.stringify({ language: 'km-KH', sample_rate: 16000 })
    }
    if (nextOp === 'live_translation' && !next.defaultParams.trim()) {
      next.defaultParams = JSON.stringify({ source_language: 'km-KH', target_language: 'en' })
    }
  }
  return next
}

/**
 * Applies a preset onto a draft without clobbering a locked provider.
 * When unlocked, prefers a provider in the same wire-protocol family as the preset
 * (e.g., picking a Smean provider for a Smean preset even if an OpenAI provider was
 * previously selected) before falling back to any provider supporting the operation.
 */
export function applyAudioPreset(
  current: AudioDraft,
  preset: AudioModelPreset,
  providers: Provider[],
  lockedProvider?: Provider,
): AudioDraft {
  const presetFamily = audioProtocolFamily(preset.format)
  const currentProvider = lockedProvider ?? providers.find((p) => p.id === current.providerId)
  const currentMatchesPreset =
    currentProvider &&
    allowedOperationsForAudioProvider(currentProvider).includes(preset.operation) &&
    audioProtocolFamily(currentProvider.format) === presetFamily

  const sameFamilyOp = (p: Provider) =>
    audioProtocolFamily(p.format) === presetFamily &&
    allowedOperationsForAudioProvider(p).includes(preset.operation)

  const matchingProvider =
    lockedProvider ??
    (currentMatchesPreset
      ? currentProvider
      : providers.find((p) => p.format === preset.format && p.enabled) ??
        providers.find((p) => p.format === preset.format) ??
        providers.find((p) => sameFamilyOp(p) && p.enabled) ??
        providers.find((p) => sameFamilyOp(p)) ??
        providers.find(
          (p) => allowedOperationsForAudioProvider(p).includes(preset.operation) && p.enabled,
        ) ??
        providers.find((p) => allowedOperationsForAudioProvider(p).includes(preset.operation)))

  return {
    ...current,
    ...preset.defaults,
    operation: preset.operation,
    providerId: matchingProvider ? matchingProvider.id : current.providerId,
  }
}

export function parseDefaultParamsObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim()
  if (!trimmed) return {}
  try {
    const parsed = JSON.parse(trimmed)
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
    return null
  } catch {
    return null
  }
}

/**
 * Updates one key inside `defaultParams` JSON while preserving all other custom keys.
 * Setting `value` to `null` or `''` removes the key.
 */
export function updateDefaultParamsKey(
  raw: string,
  key: string,
  value: string | number | null,
): string {
  const obj = parseDefaultParamsObject(raw)
  if (obj === null) return raw
  const next: Record<string, unknown> = { ...obj }
  if (value === null || (typeof value === 'string' && value.trim() === '')) {
    delete next[key]
  } else {
    next[key] = typeof value === 'string' ? value.trim() : value
  }
  return Object.keys(next).length === 0 ? '' : JSON.stringify(next, null, 2)
}

export function validateAudioDraft(
  draft: AudioDraft,
  editing: boolean,
  selectedProvider?: Pick<Provider, 'kind' | 'format'>,
): AudioFieldErrors {
  const errs: AudioFieldErrors = {}
  if (!editing) {
    const code = draft.code.trim()
    if (!code) errs.code = 'code is required'
    else if (code.length > 64) errs.code = 'code must be at most 64 characters'
  }
  const label = draft.label.trim()
  if (!label) errs.label = 'label is required'
  else if (label.length > 128) errs.label = 'label must be at most 128 characters'

  if (!Number.isInteger(draft.providerId) || draft.providerId <= 0) {
    errs.providerId = 'pick a provider'
  } else if (selectedProvider) {
    const allowed = allowedOperationsForAudioProvider(selectedProvider)
    if (selectedProvider.kind !== 'audio' || !allowed.includes(draft.operation)) {
      errs.operation = `selected provider (${selectedProvider.format}) does not support ${draft.operation}`
    }
  }

  const upstream = draft.upstreamModelId.trim()
  if (!upstream) errs.upstreamModelId = 'upstreamModelId is required'
  else if (upstream.length > 128) errs.upstreamModelId = 'upstreamModelId must be at most 128 characters'

  const meters = audioOperationMeters(draft.operation)
  if (meters.input) {
    const c = validateAudioCredits(draft.creditsPerInputSecond, 'input second')
    if (c) errs.creditsPerInputSecond = c
    const costIn = validateAudioCostUsd(draft.costUsdPerInputSecond)
    if (costIn) errs.costInput = costIn
  }
  if (meters.output) {
    const c = validateAudioCredits(draft.creditsPerOutputSecond, 'output second')
    if (c) errs.creditsPerOutputSecond = c
    const costOut = validateAudioCostUsd(draft.costUsdPerOutputSecond)
    if (costOut) errs.costOutput = costOut
  }

  const discountErr = validateDiscountPercent(draft.discountPercent)
  if (discountErr) errs.discountPercent = discountErr

  if (draft.maxDurationSeconds.trim() !== '') {
    const d = Number(draft.maxDurationSeconds)
    if (!Number.isInteger(d) || d < 1 || d > 86_400) {
      errs.maxDurationSeconds = 'must be an integer between 1 and 86,400 seconds'
    }
  }
  if (draft.maxBytesMb.trim() !== '') {
    const mb = Number(draft.maxBytesMb)
    if (!Number.isFinite(mb) || mb < 0.1 || mb > 2048) {
      errs.maxBytesMb = 'must be between 0.1 and 2048 MB'
    }
  }
  if (draft.outCodec.trim().length > 16) {
    errs.outCodec = 'output codec must be at most 16 characters'
  }
  if (draft.defaultParams.trim() !== '') {
    if (parseDefaultParamsObject(draft.defaultParams) === null) {
      errs.defaultParams = 'defaultParams must be a valid JSON object (e.g. {"language": "km-KH"})'
    }
  }
  if (
    !Number.isInteger(draft.sortOrder) ||
    draft.sortOrder < 0 ||
    draft.sortOrder > MAX_MEDIA_SORT_ORDER
  ) {
    errs.sortOrder = `must be a whole number between 0 and ${MAX_MEDIA_SORT_ORDER.toLocaleString()}`
  }
  return errs
}

function validateAudioCredits(text: string, unit: string): string | null {
  const v = Number(text.trim())
  if (text.trim() === '' || !Number.isFinite(v) || v <= 0) {
    return `credits per ${unit} must be a positive number — a zero-priced model bills nothing while the upstream still charges`
  }
  if (v > MAX_AUDIO_CREDITS_PER_SECOND) {
    return `credits per ${unit} must be at most ${MAX_AUDIO_CREDITS_PER_SECOND.toLocaleString()}`
  }
  return null
}

function validateAudioCostUsd(text: string): string | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const usd = Number(trimmed)
  if (!Number.isFinite(usd) || usd < 0) return 'must be a non-negative USD amount'
  const nano = Math.round(usd * NANO_CENTS_PER_USD)
  if (!Number.isSafeInteger(nano) || nano < 0) {
    return 'buy price exceeds the safe integer nano-cent ceiling'
  }
  return null
}

export function buildAudioPayload(draft: AudioDraft) {
  const meters = audioOperationMeters(draft.operation)
  const isStt = draft.operation === 'stt_batch' || draft.operation === 'stt_realtime'
  const hasOutputAudio = !isStt
  const maxBytes =
    draft.maxBytesMb.trim() === ''
      ? null
      : Math.max(1, Math.round(Number(draft.maxBytesMb) * 1024 * 1024))

  return {
    label: draft.label.trim(),
    providerId: draft.providerId,
    upstreamModelId: draft.upstreamModelId.trim(),
    operation: draft.operation,
    creditsPerInputSecond: meters.input ? Number(draft.creditsPerInputSecond) : 0,
    creditsPerOutputSecond: meters.output ? Number(draft.creditsPerOutputSecond) : 0,
    costPerInputSecondNanoCents: meters.input
      ? (usdTextToNanoCents(draft.costUsdPerInputSecond) ?? 0)
      : 0,
    costPerOutputSecondNanoCents: meters.output
      ? (usdTextToNanoCents(draft.costUsdPerOutputSecond) ?? 0)
      : 0,
    discountPercent: draft.discountPercent,
    maxDurationSeconds:
      draft.maxDurationSeconds.trim() === '' ? null : Number(draft.maxDurationSeconds),
    maxBytes,
    inCodecs: isStt ? parseCsvList(draft.inCodecs) : [],
    outCodec: hasOutputAudio && draft.outCodec.trim() ? draft.outCodec.trim() : null,
    voices: hasOutputAudio ? parseCsvList(draft.voices) : [],
    defaultParams: draft.defaultParams.trim() === '' ? null : JSON.parse(draft.defaultParams),
    allowedPlanCodes: draft.allowedPlanCodes,
    sortOrder: draft.sortOrder,
    enabled: draft.enabled,
  }
}
