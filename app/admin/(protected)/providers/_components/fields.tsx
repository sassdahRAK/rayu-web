'use client'

import { useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import { formatContextWindow, parseContextWindow } from '../../../contextWindow'
import type {
  HostedModelRoute,
  Provider,
  ProviderHealth,
  ProviderTestResult,
} from '../../../types'
import { StageChecks } from '../../../providerTest'
import { microCentsToUsdText, usdTextToMicroCents } from '../../../modelRoutes'

/** Small inline feedback line. Tone is explicit — never guessed from the text. */
export type MsgTone = 'ok' | 'warn' | 'error' | 'info'

const MSG_TONES: Record<MsgTone, string> = {
  ok: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  warn: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  error: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  info: 'bg-sky-500/10 text-sky-300 border-sky-500/20',
}

export function InlineMsg({ text, tone = 'ok' }: { text?: string; tone?: MsgTone }) {
  if (!text) return null
  return (
    <span className={`text-xs font-mono px-2 py-0.5 rounded border ${MSG_TONES[tone]}`}>
      {text}
    </span>
  )
}

/** A labelled form field with an optional hint, error, and non-label footer controls. */
export function LabeledField({
  label,
  hint,
  error,
  footer,
  children,
}: {
  label: string
  hint?: string
  error?: string | null
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="block">
      <label className="block">
        <span className="admin-field-label block mb-1">{label}</span>
        {children}
      </label>
      {footer}
      {error ? (
        <span className="block mt-1 text-[11px] font-mono text-rose-400">{error}</span>
      ) : hint ? (
        <span className="block mt-1 text-[11px] text-slate-500">{hint}</span>
      ) : null}
    </div>
  )
}

export function NumInput({
  value,
  onChange,
  width = 72,
  label,
}: {
  value: number
  onChange: (v: number) => void
  width?: number | string
  label?: string
}) {
  return (
    <input
      type="number"
      min={0}
      step={0.01}
      aria-label={label}
      className="admin-input font-mono text-xs"
      style={{ width }}
      value={value}
      onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
    />
  )
}

/**
 * Token-count input accepting operator shorthand (8K, 64K, 200K, 1M).
 */
export function TokenLimitInput({
  tokens,
  onChange,
  placeholder = '200K',
  ariaLabel = 'Token limit',
  title = 'Tokens (accepts 8K, 64K, 200K, 1M, or a raw count; blank = default)',
  width = '100%',
}: {
  tokens: number | null
  onChange: (tokens: number | null) => void
  placeholder?: string
  ariaLabel?: string
  title?: string
  width?: number | string
}) {
  // Keep the raw text while typing: converting every keystroke would eat "1." or "200K".
  const [text, setText] = useState<string | null>(null)
  const shown = text ?? formatContextWindow(tokens)
  return (
    <input
      className="admin-input font-mono text-sm w-full"
      style={{ width }}
      placeholder={placeholder}
      aria-label={ariaLabel}
      title={title}
      value={shown}
      onChange={(e) => {
        setText(e.target.value)
        onChange(parseContextWindow(e.target.value))
      }}
      onBlur={() => setText(null)}
    />
  )
}

/** One-click token preset pills rendered outside <label> for valid HTML semantics. */
export function TokenPresets({
  tokens,
  presets,
  onChange,
}: {
  tokens: number | null
  presets: readonly number[]
  onChange: (tokens: number | null) => void
}) {
  return (
    <div className="flex items-center gap-1 flex-wrap mt-1.5">
      {presets.map((preset) => {
        const active = tokens === preset
        return (
          <button
            key={preset}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? null : preset)}
            className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition cursor-pointer ${
              active
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-white/5 text-slate-400 border-white/10 hover:border-white/20 hover:text-slate-200'
            }`}
          >
            {formatContextWindow(preset)}
          </button>
        )
      })}
    </div>
  )
}

/** Context window in tokens, accepting the operator shorthand (200K, 1M). */
export function ContextInput({
  tokens,
  onChange,
  width = '100%',
}: {
  tokens: number | null
  onChange: (tokens: number | null) => void
  width?: number | string
}) {
  return (
    <TokenLimitInput
      tokens={tokens}
      onChange={onChange}
      placeholder="200K"
      ariaLabel="Context window in tokens"
      title="Tokens (accepts 200K, 1M, or a raw count; blank = unknown)"
      width={width}
    />
  )
}

/**
 * Provider BUY price, dollars per 1M tokens, stored as micro-cents
 * (1 USD = 100,000,000 µ¢). Blank means "unknown", never 0.
 */
export function CostMicroInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: number | null
  onChange: (v: number | null) => void
}) {
  // Keep the operator's raw text while typing, like ContextInput: converting on
  // every keystroke would eat partial values such as "0." or "0.00000001".
  const [text, setText] = useState<string | null>(null)
  const shown = text ?? (value == null ? '' : microCentsToUsdText(value))
  return (
    <label className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
      <span className="whitespace-nowrap">{label}</span>
      <span className="relative">
        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500">$</span>
        <input
          type="number"
          min={0}
          step="any"
          className="admin-input font-mono text-xs pl-5"
          style={{ width: 96 }}
          placeholder="—"
          aria-label={label}
          title="Provider buy price in USD per 1M tokens (stored as micro-cents). Blank = unknown."
          value={shown}
          onChange={(e) => {
            setText(e.target.value)
            onChange(usdTextToMicroCents(e.target.value))
          }}
          onBlur={() => setText(null)}
        />
      </span>
    </label>
  )
}

/**
 * Optional per-route customer credit price input (credits per 1M tokens).
 * Blank means "inherit the model's credit price" (null).
 */
export function CreditOverrideInput({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string
  placeholder: string
  value: number | null | undefined
  onChange: (v: number | null) => void
}) {
  const [text, setText] = useState<string | null>(null)
  const shown = text ?? (value == null ? '' : String(value))
  return (
    <label className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
      <span className="whitespace-nowrap">{label}</span>
      <input
        type="number"
        min={0}
        step="any"
        className="admin-input font-mono text-xs"
        style={{ width: 88 }}
        placeholder={placeholder}
        aria-label={label}
        title="Optional per-route customer credit rate (credits per 1M tokens). Leave blank to inherit the model credit rate."
        value={shown}
        onChange={(e) => {
          setText(e.target.value)
          const trimmed = e.target.value.trim()
          if (trimmed === '') {
            onChange(null)
            return
          }
          const n = Number(trimmed)
          onChange(Number.isFinite(n) && n >= 0 ? n : null)
        }}
        onBlur={() => setText(null)}
      />
    </label>
  )
}

/** Toggleable capability pill. */
export function Chip({
  on,
  label,
  variant = 'emerald',
  onClick,
  title,
}: {
  on: boolean
  label: string
  variant?: 'emerald' | 'sky' | 'purple'
  onClick: () => void
  title?: string
}) {
  const activeStyles = {
    emerald:
      'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-[0_0_10px_rgba(137,94,246,0.15)]',
    sky: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    purple: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={on}
      className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-medium border transition-all cursor-pointer ${
        on ? activeStyles[variant] : 'bg-white/5 text-slate-400 border-white/10 hover:border-white/20'
      }`}
    >
      {label}
    </button>
  )
}

export function KeyStatusBadge({
  status,
  cooldownUntil,
}: {
  status: string
  cooldownUntil?: string | null
}) {
  const tones: Record<string, string> = {
    active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    rate_limited: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    invalid: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    disabled: 'bg-white/5 text-slate-400 border-white/10',
  }
  const tone = tones[status] ?? tones.disabled
  const cooling =
    status === 'rate_limited' && cooldownUntil
      ? ` (${new Date(cooldownUntil).toLocaleTimeString()})`
      : ''
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border ${tone}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      <span>
        {status.replace('_', ' ')}
        {cooling}
      </span>
    </span>
  )
}

export function HealthBadge({ health }: { health?: ProviderHealth }) {
  if (!health) {
    return (
      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white/5 text-slate-400 border border-white/10">
        status pending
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
  const styles: Record<string, string> = {
    emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    rose: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-medium px-2 py-0.5 rounded-md border ${styles[tone!]}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full bg-current ${health.routable ? 'animate-pulse' : ''}`}
      />
      <span>{text}</span>
    </span>
  )
}

/**
 * The ordered provider chain a model is served by: `deepseek → long-cat`.
 * This is the one thing the old table could not show, and the reason a model no
 * longer belongs to a single provider.
 */
export function RouteChain({
  routes,
  providers,
}: {
  routes: HostedModelRoute[]
  providers: Provider[]
}) {
  const byId = new Map(providers.map((p) => [p.id, p]))
  return (
    <div className="flex items-center gap-1 flex-wrap">
      {routes.map((r, i) => {
        const p = byId.get(r.providerId)
        const name = p?.label || p?.name || r.providerLabel || r.providerName || `#${r.providerId}`
        const primary = i === 0
        return (
          <span key={`${r.id}-${i}`} className="flex items-center gap-1">
            {i > 0 && <span className="text-slate-600 text-[10px]">→</span>}
            <span
              title={
                (primary ? `Primary route · ${name}` : `Fallback ${i} · ${name}`) +
                ` · upstream id: ${r.upstreamModelId}`
              }
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono border whitespace-nowrap ${
                !r.enabled
                  ? 'bg-white/5 text-slate-500 border-white/10 line-through'
                  : primary
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-sky-500/10 text-sky-300 border-sky-500/25'
              }`}
            >
              <span>{name}</span>
              {/* The id is provider-specific, so it belongs in the chain: it is what the
                  gateway actually sends when this route serves. */}
              <span className="hidden xl:inline text-slate-500">·</span>
              <span className="hidden xl:inline text-slate-400">{r.upstreamModelId}</span>
            </span>
          </span>
        )
      })}
    </div>
  )
}

/** Inline test outcome, used after a key/model test. */
export function TestLine({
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
        {result.ok ? (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
        ) : (
          <XCircle className="w-3.5 h-3.5 text-rose-400" />
        )}
        <strong>{result.ok ? 'Verified live' : result.classification.replace(/_/g, ' ')}</strong>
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
