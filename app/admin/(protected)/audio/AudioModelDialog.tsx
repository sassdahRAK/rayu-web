'use client'

import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, Sparkles, X } from 'lucide-react'
import { Field, errorText } from '@/components/admin/ui'
import { DiscountPercentField } from '@/components/admin/DiscountPercentField'
import {
  applyDiscountPreview,
  normalizeDiscountPercent,
  validateDiscountPercent,
} from '@/lib/modelDiscount'
import {
  AUDIO_OPERATION_LABELS,
  MAX_MEDIA_SORT_ORDER,
  PROVIDER_FORMAT_LABELS,
  type AudioModel,
  type AudioOperation,
  type Provider,
} from '../../types'
import { useOverlayDismiss } from '../providers/_components/useOverlayDismiss'
import {
  AUDIO_MODEL_PRESETS,
  AUDIO_SAMPLE_RATE_OPTIONS,
  allowedOperationsForAudioProvider,
  applyAudioPreset,
  audioEndpointForOperation,
  audioOperationMeters,
  buildAudioPayload,
  defaultOperationForAudioProvider,
  fmtCreditsPerMinute,
  fmtUsdPerMinute,
  parseDefaultParamsObject,
  switchAudioDraftOperation,
  updateDefaultParamsKey,
  usdTextToNanoCents,
  validateAudioDraft,
  type AudioCategory,
  type AudioDraft,
  type AudioFieldErrors,
} from './audioUtils'

export function AudioModelDialog({
  apiFetch,
  initialDraft,
  editing,
  providers,
  lockedProvider,
  preferredCategory,
  planCodes,
  onClose,
  onSaved,
}: {
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  initialDraft: AudioDraft
  editing: AudioModel | null
  providers: Provider[]
  /** When opened inside ProviderDetail, bind creation/editing to this provider. */
  lockedProvider?: Provider
  /** Optional category hint to prioritize relevant presets and providers on create. */
  preferredCategory?: AudioCategory
  planCodes: string[]
  onClose: () => void
  onSaved: (what: string) => Promise<void>
}) {
  const [draft, setDraft] = useState<AudioDraft>(initialDraft)
  const [errs, setErrs] = useState<AudioFieldErrors>({})
  const [serverError, setServerError] = useState('')
  const [working, setWorking] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  const dismiss = () => {
    if (!working) onClose()
  }
  useOverlayDismiss(panelRef, dismiss)

  function patch(p: Partial<AudioDraft>) {
    setDraft((d) => ({ ...d, ...p }))
  }

  const selectedProvider = useMemo(
    () => lockedProvider ?? providers.find((p) => p.id === draft.providerId),
    [lockedProvider, providers, draft.providerId],
  )
  const allowedOps = useMemo(
    () => allowedOperationsForAudioProvider(selectedProvider),
    [selectedProvider],
  )

  const presets = useMemo(() => {
    if (editing) return []
    const list = lockedProvider
      ? AUDIO_MODEL_PRESETS.filter((p) => allowedOps.includes(p.operation))
      : AUDIO_MODEL_PRESETS
    if (!preferredCategory) return list
    return [...list].sort((a, b) => {
      const aMatch = a.category === preferredCategory ? 0 : 1
      const bMatch = b.category === preferredCategory ? 0 : 1
      return aMatch - bMatch
    })
  }, [editing, lockedProvider, allowedOps, preferredCategory])

  const meters = audioOperationMeters(draft.operation)
  const isStt = draft.operation === 'stt_batch' || draft.operation === 'stt_realtime'
  const isTts = draft.operation === 'tts_batch' || draft.operation === 'tts_realtime'
  const isLiveTranslation = draft.operation === 'live_translation'
  const isSttRealtime = draft.operation === 'stt_realtime'

  const parsedParams = parseDefaultParamsObject(draft.defaultParams)
  const sttLanguage =
    parsedParams && typeof parsedParams.language === 'string' ? parsedParams.language : ''
  const sttSampleRate =
    parsedParams && typeof parsedParams.sample_rate === 'number'
      ? String(parsedParams.sample_rate)
      : ''
  const trSourceLang =
    parsedParams && typeof parsedParams.source_language === 'string'
      ? parsedParams.source_language
      : ''
  const trTargetLang =
    parsedParams && typeof parsedParams.target_language === 'string'
      ? parsedParams.target_language
      : ''
  const trInstructions =
    parsedParams && typeof parsedParams.instructions === 'string'
      ? parsedParams.instructions
      : ''

  const inCredPerMin = fmtCreditsPerMinute(draft.creditsPerInputSecond)
  const outCredPerMin = fmtCreditsPerMinute(draft.creditsPerOutputSecond)
  const inUsdPerMin = fmtUsdPerMinute(draft.costUsdPerInputSecond)
  const outUsdPerMin = fmtUsdPerMinute(draft.costUsdPerOutputSecond)

  async function submit() {
    const errors = validateAudioDraft(draft, !!editing, selectedProvider)
    setErrs(errors)
    setServerError('')
    if (Object.keys(errors).length > 0) {
      setServerError('Fix the highlighted fields — nothing was saved.')
      return
    }
    setWorking(true)
    const body = buildAudioPayload(draft)
    const res = editing
      ? await apiFetch(`/admin/audio-models/${editing.code}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        })
      : await apiFetch('/admin/audio-models', {
          method: 'POST',
          body: JSON.stringify({ ...body, code: draft.code.trim() }),
        })
    setWorking(false)
    if (!res.ok) {
      const detail = await errorText(res)
      setServerError(
        res.status === 409 ? `${detail} — pick a different unique code.` : detail,
      )
      return
    }
    await onSaved(
      editing ? `Audio model "${editing.code}"` : `Audio model "${draft.code.trim()}"`,
    )
  }

  return (
    <div
      className="dialog-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) dismiss()
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? `Edit audio model ${editing.code}` : 'New hosted audio model'}
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[var(--bg2)] p-6 shadow-2xl outline-none"
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <h3 className="m-0 text-base font-bold text-white font-sans">
              {editing ? `Edit audio model — ${editing.code}` : 'New hosted audio model'}
            </h3>
            <p className="m-0 mt-0.5 text-xs text-slate-400">
              Routed through an audio-kind provider and billed per second in its metered direction(s).
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost p-1.5 text-slate-400 hover:text-white disabled:opacity-40"
            disabled={working}
            onClick={dismiss}
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 mt-4">
          {serverError && (
            <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {/* Quick presets on Create */}
          {!editing && presets.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Quick templates</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setDraft((cur) =>
                        applyAudioPreset(cur, preset, providers, lockedProvider),
                      )
                      setErrs({})
                    }}
                    title={preset.description}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                      draft.operation === preset.operation &&
                      draft.upstreamModelId === preset.defaults.upstreamModelId
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07] hover:border-white/20'
                    }`}
                  >
                    <span>{preset.name}</span>
                    <span className="ml-1.5 text-[10px] text-slate-500">{preset.badge}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Core identity & provider */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <Field label="Model Code (unique ID)">
                <input
                  className="admin-input w-full font-mono text-xs disabled:opacity-60"
                  placeholder="rayu-stt-smean"
                  disabled={!!editing}
                  value={draft.code}
                  onChange={(e) =>
                    patch({ code: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '-') })
                  }
                />
              </Field>
              <FieldError text={errs.code} />
            </div>

            <div>
              <Field label="Customer Name (label)">
                <input
                  className="admin-input w-full font-sans text-xs"
                  placeholder="Rayu Transcribe (Smean)"
                  value={draft.label}
                  onChange={(e) => patch({ label: e.target.value })}
                />
              </Field>
              <FieldError text={errs.label} />
            </div>

            <div>
              <Field label="Audio Provider">
                {lockedProvider ? (
                  <div className="admin-input w-full font-mono text-xs text-slate-300 bg-black/30 flex items-center justify-between gap-2">
                    <span className="truncate">{lockedProvider.label || lockedProvider.name}</span>
                    <span className="text-[10px] text-slate-500 flex-shrink-0">
                      {lockedProvider.format}
                    </span>
                  </div>
                ) : (
                  <select
                    className="admin-select w-full text-xs"
                    value={draft.providerId}
                    onChange={(e) => {
                      const id = Number(e.target.value)
                      const p = providers.find((item) => item.id === id)
                      const nextAllowed = allowedOperationsForAudioProvider(p)
                      const nextOp = nextAllowed.includes(draft.operation)
                        ? draft.operation
                        : defaultOperationForAudioProvider(p, preferredCategory)
                      setDraft((cur) => ({
                        ...switchAudioDraftOperation(cur, nextOp, !!editing),
                        providerId: id,
                      }))
                    }}
                  >
                    <option value={0}>Select an audio provider…</option>
                    {providers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label || p.name} ({PROVIDER_FORMAT_LABELS[p.format]})
                        {!p.enabled ? ' [disabled]' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <FieldError text={errs.providerId} />
            </div>

            <div>
              <Field label="Upstream Model ID (sent verbatim)">
                <input
                  className="admin-input w-full font-mono text-xs"
                  placeholder="gpt-4o-mini-transcribe / smean-stt-v2.5"
                  value={draft.upstreamModelId}
                  onChange={(e) => patch({ upstreamModelId: e.target.value })}
                />
              </Field>
              <FieldError text={errs.upstreamModelId} />
            </div>
          </div>

          {/* Operation & gateway surface banner (becomes a picker when a provider supports multiple ops) */}
          <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-200 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span>Operation:</span>
                {allowedOps.length > 1 ? (
                  <div className="inline-flex rounded-lg bg-black/40 border border-white/10 p-0.5">
                    {allowedOps.map((op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() =>
                          setDraft((cur) =>
                            switchAudioDraftOperation(cur, op as AudioOperation, !!editing),
                          )
                        }
                        className={`px-2.5 py-1 rounded-md font-mono text-[11px] transition-colors ${
                          draft.operation === op
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'text-slate-300 hover:text-white border border-transparent'
                        }`}
                      >
                        {AUDIO_OPERATION_LABELS[op]}
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    <strong className="font-mono text-white">
                      {AUDIO_OPERATION_LABELS[draft.operation]}
                    </strong>
                    <span className="font-mono text-sky-300/80">({draft.operation})</span>
                  </>
                )}
              </div>
              <span className="text-[11px] font-mono text-sky-300/80">
                {audioEndpointForOperation(draft.operation)}
              </span>
            </div>
            <FieldError text={errs.operation} />
          </div>

          {/* Directional per-second pricing with live per-minute preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {meters.input && (
              <>
                <div>
                  <Field label="Credits per INPUT second (STT / user speech)">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      className="admin-input w-full font-mono text-xs"
                      placeholder="0.01"
                      value={draft.creditsPerInputSecond}
                      onChange={(e) => patch({ creditsPerInputSecond: e.target.value })}
                    />
                  </Field>
                  <p className="text-[10px] text-slate-400 mt-1 mb-0 font-mono">
                    {inCredPerMin ? (
                      <span className="text-emerald-300">{inCredPerMin}</span>
                    ) : (
                      'Must be > 0 (billed per second of caller audio).'
                    )}
                  </p>
                  <FieldError text={errs.creditsPerInputSecond} />
                </div>

                <div>
                  <Field label="Buy price per INPUT second (USD)">
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                        $
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        className="admin-input w-full font-mono text-xs pl-6"
                        placeholder="0.0001"
                        value={draft.costUsdPerInputSecond}
                        onChange={(e) => patch({ costUsdPerInputSecond: e.target.value })}
                      />
                    </div>
                  </Field>
                  <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">
                    {inUsdPerMin && <span className="text-slate-300 mr-2">{inUsdPerMin}</span>}
                    Stored: {(usdTextToNanoCents(draft.costUsdPerInputSecond) ?? 0).toLocaleString()} n¢
                  </p>
                  <FieldError text={errs.costInput} />
                </div>
              </>
            )}

            {meters.output && (
              <>
                <div>
                  <Field label="Credits per OUTPUT second (TTS / translated speech)">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      className="admin-input w-full font-mono text-xs"
                      placeholder="0.02"
                      value={draft.creditsPerOutputSecond}
                      onChange={(e) => patch({ creditsPerOutputSecond: e.target.value })}
                    />
                  </Field>
                  <p className="text-[10px] text-slate-400 mt-1 mb-0 font-mono">
                    {outCredPerMin ? (
                      <span className="text-emerald-300">{outCredPerMin}</span>
                    ) : (
                      'Must be > 0 (billed per second of synthesized audio).'
                    )}
                  </p>
                  <FieldError text={errs.creditsPerOutputSecond} />
                </div>

                <div>
                  <Field label="Buy price per OUTPUT second (USD)">
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                        $
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        className="admin-input w-full font-mono text-xs pl-6"
                        placeholder="0.0002"
                        value={draft.costUsdPerOutputSecond}
                        onChange={(e) => patch({ costUsdPerOutputSecond: e.target.value })}
                      />
                    </div>
                  </Field>
                  <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">
                    {outUsdPerMin && <span className="text-slate-300 mr-2">{outUsdPerMin}</span>}
                    Stored: {(usdTextToNanoCents(draft.costUsdPerOutputSecond) ?? 0).toLocaleString()} n¢
                  </p>
                  <FieldError text={errs.costOutput} />
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
            <DiscountPercentField
              label="Discount (%)"
              value={draft.discountPercent}
              error={errs.discountPercent}
              onChange={(v) => patch({ discountPercent: v })}
            />
            {!validateDiscountPercent(draft.discountPercent) &&
              normalizeDiscountPercent(draft.discountPercent) > 0 && (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-[11px] font-mono text-emerald-200">
                  <div className="font-semibold text-emerald-300">
                    Effective preview ({normalizeDiscountPercent(draft.discountPercent)}% off)
                  </div>
                  {normalizeDiscountPercent(draft.discountPercent) === 100 ? (
                    <div className="mt-0.5">
                      0 credits / sec (free) — access, rate &amp; concurrency limits still apply.
                    </div>
                  ) : (
                    <div className="mt-0.5 space-y-0.5">
                      {meters.input && Number(draft.creditsPerInputSecond) > 0 && (
                        <div>
                          in ≈{' '}
                          {applyDiscountPreview(
                            Number(draft.creditsPerInputSecond),
                            draft.discountPercent,
                          ).toLocaleString(undefined, { maximumFractionDigits: 4 })}{' '}
                          cr/s
                        </div>
                      )}
                      {meters.output && Number(draft.creditsPerOutputSecond) > 0 && (
                        <div>
                          out ≈{' '}
                          {applyDiscountPreview(
                            Number(draft.creditsPerOutputSecond),
                            draft.discountPercent,
                          ).toLocaleString(undefined, { maximumFractionDigits: 4 })}{' '}
                          cr/s
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
          </div>

          {/* Limits & Sort Order */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <Field label="Max Duration (seconds)">
                <input
                  type="number"
                  min={1}
                  max={86400}
                  className="admin-input w-full font-mono text-xs"
                  placeholder="3600 (5400 for 90 min)"
                  value={draft.maxDurationSeconds}
                  onChange={(e) => patch({ maxDurationSeconds: e.target.value })}
                />
              </Field>
              <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">
                Blank = gateway default.
              </p>
              <FieldError text={errs.maxDurationSeconds} />
            </div>

            <div>
              <Field label="Max File Size (MB)">
                <input
                  type="number"
                  min={0.1}
                  max={2048}
                  step="any"
                  className="admin-input w-full font-mono text-xs"
                  placeholder="64 (200 for Smean)"
                  value={draft.maxBytesMb}
                  onChange={(e) => patch({ maxBytesMb: e.target.value })}
                />
              </Field>
              <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">
                Blank = 64 MiB default.
              </p>
              <FieldError text={errs.maxBytesMb} />
            </div>

            <div>
              <Field label="Sort Order">
                <input
                  type="number"
                  min={0}
                  max={MAX_MEDIA_SORT_ORDER}
                  className="admin-input w-full font-mono text-xs"
                  value={draft.sortOrder}
                  onChange={(e) => patch({ sortOrder: Number(e.target.value) || 0 })}
                />
              </Field>
              <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">0–100,000.</p>
              <FieldError text={errs.sortOrder} />
            </div>
          </div>

          {/* Codecs / Voices */}
          {isStt ? (
            <div>
              <Field label="Accepted Input Codecs (comma-separated, optional)">
                <input
                  className="admin-input w-full font-mono text-xs"
                  placeholder="mp3, m4a, wav, aac, flac, ogg, opus, webm"
                  value={draft.inCodecs}
                  onChange={(e) => patch({ inCodecs: e.target.value })}
                />
              </Field>
              <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">
                Verified against sniffed audio magic bytes on batch STT. Blank = format defaults.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <Field label="Output Codec">
                  <input
                    className="admin-input w-full font-mono text-xs"
                    placeholder={isTts ? 'mp3' : 'pcm16'}
                    value={draft.outCodec}
                    onChange={(e) => patch({ outCodec: e.target.value })}
                  />
                </Field>
                <FieldError text={errs.outCodec} />
              </div>
              <div>
                <Field label="Voices (comma-separated)">
                  <input
                    className="admin-input w-full font-mono text-xs"
                    placeholder="alloy, echo, fable, onyx, nova, shimmer"
                    value={draft.voices}
                    onChange={(e) => patch({ voices: e.target.value })}
                  />
                </Field>
                {isTts && !draft.voices.trim() && (
                  <p className="text-[10px] text-amber-300 mt-1 mb-0 font-mono">
                    Add at least one voice so callers can pick a TTS voice.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Structured defaultParams helpers for STT Realtime */}
          {isSttRealtime && parsedParams !== null && (
            <div className="p-3.5 rounded-xl border border-white/10 bg-black/25 space-y-3">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Realtime STT Defaults (synced to defaultParams)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Default Language (BCP-47)">
                  <input
                    className="admin-input w-full font-mono text-xs"
                    placeholder="km-KH"
                    value={sttLanguage}
                    onChange={(e) =>
                      patch({
                        defaultParams: updateDefaultParamsKey(
                          draft.defaultParams,
                          'language',
                          e.target.value,
                        ),
                      })
                    }
                  />
                </Field>
                <Field label="PCM16 Sample Rate (Hz)">
                  <select
                    className="admin-select w-full font-mono text-xs"
                    value={sttSampleRate}
                    onChange={(e) =>
                      patch({
                        defaultParams: updateDefaultParamsKey(
                          draft.defaultParams,
                          'sample_rate',
                          e.target.value ? Number(e.target.value) : null,
                        ),
                      })
                    }
                  >
                    <option value="">Provider default (16000 Hz)</option>
                    {AUDIO_SAMPLE_RATE_OPTIONS.map((hz) => (
                      <option key={hz} value={hz}>
                        {hz.toLocaleString()} Hz
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
          )}

          {/* Structured defaultParams helpers for Live Translation */}
          {isLiveTranslation && parsedParams !== null && (
            <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] space-y-3">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-300">
                Live Translation Defaults (synced to defaultParams)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Default Source Language (BCP-47, optional)">
                  <input
                    className="admin-input w-full font-mono text-xs"
                    placeholder="km-KH (blank = auto-detect)"
                    value={trSourceLang}
                    onChange={(e) =>
                      patch({
                        defaultParams: updateDefaultParamsKey(
                          draft.defaultParams,
                          'source_language',
                          e.target.value,
                        ),
                      })
                    }
                  />
                </Field>
                <Field label="Default Target Language (BCP-47)">
                  <input
                    className="admin-input w-full font-mono text-xs"
                    placeholder="en / km-KH / ja / zh-CN"
                    value={trTargetLang}
                    onChange={(e) =>
                      patch({
                        defaultParams: updateDefaultParamsKey(
                          draft.defaultParams,
                          'target_language',
                          e.target.value,
                        ),
                      })
                    }
                  />
                </Field>
              </div>
              <Field label="Custom Interpreter Instructions (optional)">
                <textarea
                  rows={2}
                  className="admin-input w-full font-sans text-xs"
                  placeholder="Blank = gateway's built-in simultaneous interpreter prompt for the source/target language pair."
                  value={trInstructions}
                  onChange={(e) =>
                    patch({
                      defaultParams: updateDefaultParamsKey(
                        draft.defaultParams,
                        'instructions',
                        e.target.value,
                      ),
                    })
                  }
                />
              </Field>
            </div>
          )}

          {/* Raw defaultParams JSON */}
          <div>
            <Field label="Default Upstream Params (JSON object, optional)">
              <textarea
                rows={3}
                className="admin-input w-full font-mono text-xs"
                placeholder='{"language": "km-KH", "sample_rate": 16000}'
                value={draft.defaultParams}
                onChange={(e) => patch({ defaultParams: e.target.value })}
              />
            </Field>
            <FieldError text={errs.defaultParams} />
          </div>

          {/* Plan Scope */}
          <div className="space-y-1.5">
            <div className="admin-field-label">Allowed Plans (empty = all plans with audio access)</div>
            {planCodes.length === 0 && draft.allowedPlanCodes.length === 0 ? (
              <p className="text-[11px] font-mono text-slate-500 m-0">
                All plans (plan picker requires <code className="text-slate-400">plans.view</code>).
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...planCodes, ...draft.allowedPlanCodes])).map((code) => {
                  const on = draft.allowedPlanCodes.includes(code)
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() =>
                        patch({
                          allowedPlanCodes: on
                            ? draft.allowedPlanCodes.filter((c) => c !== code)
                            : [...draft.allowedPlanCodes, code],
                        })
                      }
                      className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors ${
                        on
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {code}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer font-sans text-xs text-slate-300 select-none">
            <input
              type="checkbox"
              className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
              checked={draft.enabled}
              onChange={(e) => patch({ enabled: e.target.checked })}
            />
            <span>Enabled (visible to eligible plans immediately after save)</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
            <button
              type="button"
              className="btn-ghost text-xs py-2 px-4"
              disabled={working}
              onClick={dismiss}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary text-xs py-2 px-4"
              disabled={working}
              onClick={() => void submit()}
            >
              {working ? 'Saving…' : editing ? 'Save changes' : 'Create audio model'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function FieldError({ text }: { text?: string }) {
  if (!text) return null
  return <p className="text-[11px] text-rose-400 font-mono mt-1 mb-0">{text}</p>
}
