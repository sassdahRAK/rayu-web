'use client'

import Link from 'next/link'
import {
  AlertTriangle,
  Copy,
  Info,
  Languages,
  Mic,
  Pencil,
  Play,
  Radio,
  Trash2,
  Volume2,
} from 'lucide-react'
import {
  AUDIO_OPERATION_LABELS,
  PROVIDER_FORMAT_LABELS,
  type AudioModel,
  type AudioOperation,
} from '../../types'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import { applyDiscountPreview, normalizeDiscountPercent } from '@/lib/modelDiscount'
import {
  audioOperationMeters,
  fmtAudioCredits,
  fmtUsdFromNanoCents,
  type AudioTabId,
} from './audioUtils'

function OperationBadge({ op }: { op: AudioOperation }) {
  switch (op) {
    case 'stt_batch':
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono text-[10px]">
          <Mic className="w-2.5 h-2.5" />
          {AUDIO_OPERATION_LABELS[op]}
        </span>
      )
    case 'stt_realtime':
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono text-[10px]">
          <Radio className="w-2.5 h-2.5" />
          {AUDIO_OPERATION_LABELS[op]}
        </span>
      )
    case 'tts_batch':
    case 'tts_realtime':
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-violet-500/15 border border-violet-500/30 text-violet-300 font-mono text-[10px]">
          <Volume2 className="w-2.5 h-2.5" />
          {AUDIO_OPERATION_LABELS[op]}
        </span>
      )
    case 'live_translation':
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[10px]">
          <Languages className="w-2.5 h-2.5" />
          {AUDIO_OPERATION_LABELS[op]}
        </span>
      )
    case 'speech_to_speech':
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[10px]">
          <Radio className="w-2.5 h-2.5" />
          {AUDIO_OPERATION_LABELS[op]}
        </span>
      )
  }
}

function defaultParamsChips(m: AudioModel): string[] {
  const params = m.defaultParams
  if (!params || typeof params !== 'object' || Array.isArray(params)) return []
  const chips: string[] = []
  const src =
    typeof params.source_language === 'string'
      ? params.source_language
      : typeof params.sourceLanguage === 'string'
        ? params.sourceLanguage
        : typeof params.language === 'string'
          ? params.language
          : ''
  const dst =
    typeof params.target_language === 'string'
      ? params.target_language
      : typeof params.targetLanguage === 'string'
        ? params.targetLanguage
        : ''
  if (m.operation === 'live_translation') {
    if (src && dst) chips.push(`${src} → ${dst}`)
    else if (dst) chips.push(`auto → ${dst}`)
    else if (src) chips.push(`src: ${src}`)
  } else if (src) {
    chips.push(src)
  }
  const sr =
    typeof params.sample_rate === 'number'
      ? params.sample_rate
      : typeof params.sampleRate === 'number'
        ? params.sampleRate
        : null
  if (sr) chips.push(`${Math.round(sr / 1000)}kHz`)
  return chips
}

export function AudioModelTable({
  models,
  category = 'all',
  showProviderColumn = true,
  msg,
  busy,
  canEdit,
  onToggle,
  onTest,
  onEdit,
  onDuplicate,
  onDelete,
  emptyMessage = 'No audio models match the current view.',
  emptyAction,
}: {
  models: AudioModel[]
  category?: AudioTabId
  showProviderColumn?: boolean
  msg: Record<string, string>
  busy: Record<string, boolean>
  canEdit: boolean
  onToggle: (m: AudioModel) => void
  onTest: (m: AudioModel) => void
  onEdit: (m: AudioModel) => void
  onDuplicate?: (m: AudioModel) => void
  onDelete: (m: AudioModel) => void
  emptyMessage?: string
  emptyAction?: React.ReactNode
}) {
  if (models.length === 0) {
    return (
      <div className="p-5 rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-xs font-mono text-slate-400 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-sky-400 flex-shrink-0" />
          <span>{emptyMessage}</span>
        </div>
        {emptyAction}
      </div>
    )
  }

  const showCapabilitiesHeading =
    category === 'stt'
      ? 'Codecs & Limits'
      : category === 'tts'
        ? 'Codec & Voices'
        : category === 'live_translation'
          ? 'Languages & Voices'
          : 'Codecs / Voices'

  return (
    <div className="table-scroll au-stage au-table-wrap border border-white/10 rounded-xl overflow-hidden">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
            <th className="py-2.5 px-3 w-12 text-center">Live</th>
            <th className="py-2.5 px-3">Model &amp; Operation</th>
            <th className="py-2.5 px-3">{showCapabilitiesHeading}</th>
            {showProviderColumn && <th className="py-2.5 px-3">Provider</th>}
            <th className="py-2.5 px-3">Upstream ID</th>
            <th className="py-2.5 px-2.5 text-right">Credits / sec</th>
            <th className="py-2.5 px-2.5 text-right">Buy / sec</th>
            <th className="py-2.5 px-3">Plans</th>
            <th className="py-2.5 px-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5 font-sans">
          {models.map((m) => {
            const meters = audioOperationMeters(m.operation)
            const isStt = m.operation === 'stt_batch' || m.operation === 'stt_realtime'
            const isTts = m.operation === 'tts_batch' || m.operation === 'tts_realtime'
            const voices = Array.isArray(m.voices) ? m.voices : []
            const inCodecs = Array.isArray(m.inCodecs) ? m.inCodecs : []
            const paramChips = defaultParamsChips(m)
            const providerDisabled = m.provider ? !m.provider.enabled : false
            const missingTtsVoices = isTts && voices.length === 0

            return (
              <tr key={m.code} className="hover:bg-white/[0.02] transition-colors align-top">
                <td className="py-2.5 px-3 text-center">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={m.enabled}
                    aria-label={`${m.enabled ? 'Disable' : 'Enable'} ${m.code}`}
                    disabled={!canEdit || !!busy[`aud:${m.code}`]}
                    onClick={() => onToggle(m)}
                    title={m.enabled ? 'Live (click to disable)' : 'Disabled (click to enable)'}
                    className={`inline-flex items-center w-8 h-4 rounded-full p-0.5 transition-colors disabled:opacity-40 ${
                      m.enabled ? 'bg-emerald-500/80 justify-end' : 'bg-white/15 justify-start'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-white block shadow" />
                  </button>
                </td>

                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-emerald-400 font-semibold">{m.code}</span>
                    <ModelDiscountBadge discountPercent={m.discountPercent} />
                  </div>
                  <div className="text-slate-200 text-xs mt-0.5">{m.label}</div>
                  <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                    <OperationBadge op={m.operation} />
                    {paramChips.map((chip) => (
                      <span
                        key={chip}
                        className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 font-mono text-[10px]"
                      >
                        {chip}
                      </span>
                    ))}
                    {m.maxDurationSeconds ? (
                      <span className="text-[10px] text-slate-500 font-mono">
                        ≤{m.maxDurationSeconds}s
                      </span>
                    ) : null}
                    {m.maxBytes ? (
                      <span className="text-[10px] text-slate-500 font-mono">
                        ≤{Math.round((m.maxBytes / (1024 * 1024)) * 10) / 10}MB
                      </span>
                    ) : null}
                  </div>
                </td>

                <td className="py-2.5 px-3 max-w-[200px]">
                  {isStt ? (
                    inCodecs.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {inCodecs.slice(0, 6).map((c) => (
                          <span
                            key={c}
                            className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 font-mono text-[10px]"
                          >
                            {c}
                          </span>
                        ))}
                        {inCodecs.length > 6 && (
                          <span className="text-[10px] font-mono text-slate-500">
                            +{inCodecs.length - 6}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] font-mono text-slate-500">
                        {m.operation === 'stt_realtime' ? 'PCM16LE stream' : 'format defaults'}
                      </span>
                    )
                  ) : (
                    <div className="space-y-1">
                      {m.outCodec && (
                        <span className="inline-block px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 font-mono text-[10px]">
                          out: {m.outCodec}
                        </span>
                      )}
                      {missingTtsVoices ? (
                        <div className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300">
                          <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                          <span>No voices configured</span>
                        </div>
                      ) : voices.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {voices.slice(0, 4).map((v) => (
                            <span
                              key={v}
                              className="px-1.5 py-0.5 rounded bg-violet-500/10 border border-violet-500/20 text-violet-200 font-mono text-[10px]"
                            >
                              {v}
                            </span>
                          ))}
                          {voices.length > 4 && (
                            <span className="text-[10px] font-mono text-slate-500">
                              +{voices.length - 4}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-500">default voice</span>
                      )}
                    </div>
                  )}
                </td>

                {showProviderColumn && (
                  <td className="py-2.5 px-3">
                    {m.provider ? (
                      <Link
                        href={`/admin/providers?kind=audio&provider=${encodeURIComponent(m.provider.name)}`}
                        className="text-slate-200 hover:text-[var(--green)] font-mono transition-colors underline-offset-2 hover:underline"
                      >
                        {m.provider.label || m.provider.name}
                      </Link>
                    ) : (
                      <span className="text-slate-300 font-mono">#{m.providerId}</span>
                    )}
                    {m.provider && (
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        {PROVIDER_FORMAT_LABELS[m.provider.format]}
                      </div>
                    )}
                    {providerDisabled && (
                      <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-[10px]">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        <span>Provider disabled</span>
                      </div>
                    )}
                  </td>
                )}

                <td className="py-2.5 px-3 font-mono text-slate-300">{m.upstreamModelId}</td>

                <td className="py-2.5 px-2.5 text-right font-mono whitespace-nowrap">
                  {meters.input && (
                    <div>
                      <span className="text-[10px] text-slate-400 mr-1">in</span>
                      <span className="text-[var(--green)] font-bold">
                        {fmtAudioCredits(m.creditsPerInputSecond)}
                      </span>
                      <div className="text-[10px] text-slate-500">
                        ≈ {fmtAudioCredits(m.creditsPerInputSecond * 60)}/min
                      </div>
                      {normalizeDiscountPercent(m.discountPercent) > 0 && (
                        <div className="text-[10px] text-emerald-400">
                          {normalizeDiscountPercent(m.discountPercent) === 100
                            ? 'eff free (0 cr)'
                            : `eff ${fmtAudioCredits(applyDiscountPreview(m.creditsPerInputSecond, m.discountPercent))}/s`}
                        </div>
                      )}
                    </div>
                  )}
                  {meters.output && (
                    <div className={meters.input ? 'mt-1' : ''}>
                      <span className="text-[10px] text-slate-400 mr-1">out</span>
                      <span className="text-[var(--green)] font-bold">
                        {fmtAudioCredits(m.creditsPerOutputSecond)}
                      </span>
                      <div className="text-[10px] text-slate-500">
                        ≈ {fmtAudioCredits(m.creditsPerOutputSecond * 60)}/min
                      </div>
                      {normalizeDiscountPercent(m.discountPercent) > 0 && (
                        <div className="text-[10px] text-emerald-400">
                          {normalizeDiscountPercent(m.discountPercent) === 100
                            ? 'eff free (0 cr)'
                            : `eff ${fmtAudioCredits(applyDiscountPreview(m.creditsPerOutputSecond, m.discountPercent))}/s`}
                        </div>
                      )}
                    </div>
                  )}
                </td>

                <td className="py-2.5 px-2.5 text-right font-mono whitespace-nowrap">
                  {meters.input && (
                    <div className="text-slate-200">
                      <span className="text-[10px] text-slate-500 mr-1">in</span>
                      {fmtUsdFromNanoCents(m.costPerInputSecondNanoCents)}
                    </div>
                  )}
                  {meters.output && (
                    <div className="text-slate-200">
                      <span className="text-[10px] text-slate-500 mr-1">out</span>
                      {fmtUsdFromNanoCents(m.costPerOutputSecondNanoCents)}
                    </div>
                  )}
                </td>

                <td className="py-2.5 px-3">
                  {!m.allowedPlanCodes || m.allowedPlanCodes.length === 0 ? (
                    <span className="text-[11px] font-mono text-slate-500">All plans</span>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {m.allowedPlanCodes.map((c) => (
                        <span
                          key={c}
                          className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 font-mono text-[10px]"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </td>

                <td className="py-2.5 px-3 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      onClick={() => onTest(m)}
                      disabled={!!busy[`test:${m.code}`]}
                      title="Live probe through the gateway audio/realtime adapter (no Rayu credits)"
                    >
                      <Play className="w-3 h-3" />
                      <span>{busy[`test:${m.code}`] ? 'Testing…' : 'Test'}</span>
                    </button>
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                          onClick={() => onEdit(m)}
                          title="Edit model"
                          aria-label={`Edit ${m.code}`}
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        {onDuplicate && (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
                            onClick={() => onDuplicate(m)}
                            title="Duplicate model"
                            aria-label={`Duplicate ${m.code}`}
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors"
                          onClick={() => onDelete(m)}
                          title="Delete model"
                          aria-label={`Delete ${m.code}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                  {msg[`aud:${m.code}`] && (
                    <div className="mt-1 text-[11px] font-mono text-amber-300">
                      {msg[`aud:${m.code}`]}
                    </div>
                  )}
                  {msg[`test:${m.code}`] && (
                    <div className="mt-1 text-[11px] font-mono text-amber-300">
                      {msg[`test:${m.code}`]}
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
