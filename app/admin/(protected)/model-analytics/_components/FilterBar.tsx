'use client'

import { Calendar } from 'lucide-react'
import {
  type AnalyticsFilterState,
  type PresetKey,
  type ScopeKey,
  isCustomDateRangeValid,
} from './format'

const PRESET_OPTIONS: Array<{ value: PresetKey; label: string }> = [
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: '90d', label: '90d' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom' },
]

const SCOPE_OPTIONS: Array<{ value: ScopeKey; label: string }> = [
  { value: 'all', label: 'All traffic' },
  { value: 'personal', label: 'Personal' },
  { value: 'team', label: 'Team' },
]

export interface AnalyticsFilterBarProps {
  preset: PresetKey
  onPresetChange: (preset: PresetKey) => void
  customFrom: string
  customTo: string
  onCustomFromChange: (from: string) => void
  onCustomToChange: (to: string) => void
  scope: ScopeKey
  onScopeChange: (scope: ScopeKey) => void
  includeMedia: boolean
  onIncludeMediaChange: (includeMedia: boolean) => void
}

/**
 * Shared time-window, account-scope, and media-traffic filter bar rendered inside
 * time-windowed tabs (Spend & Cache, Users & Profit) so every visible control applies.
 */
export function AnalyticsFilterBar({
  preset,
  onPresetChange,
  customFrom,
  customTo,
  onCustomFromChange,
  onCustomToChange,
  scope,
  onScopeChange,
  includeMedia,
  onIncludeMediaChange,
}: AnalyticsFilterBarProps) {
  const customRangeValid = isCustomDateRangeValid(customFrom, customTo)

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] px-4 py-3 space-y-3">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-[var(--muted)]">
              <Calendar size={13} />
              Window
            </span>
            <div className="seg" role="group" aria-label="Time window preset">
              {PRESET_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={preset === opt.value}
                  className={preset === opt.value ? 'active' : ''}
                  onClick={() => onPresetChange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-sans font-medium text-[var(--muted)]">Account</span>
            <div className="seg" role="group" aria-label="Usage scope">
              {SCOPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={scope === opt.value}
                  className={scope === opt.value ? 'active' : ''}
                  onClick={() => onScopeChange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg3)] text-xs font-sans text-[var(--text)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includeMedia}
            onChange={(e) => onIncludeMediaChange(e.target.checked)}
            className="rounded border-white/20 text-[#3dbd84] focus:ring-[#3dbd84]/20"
          />
          <span>Include image, video &amp; audio</span>
        </label>
      </div>

      {preset === 'custom' && (
        <div className="flex items-center gap-3 flex-wrap pt-2.5 border-t border-[var(--border)]">
          <label className="inline-flex items-center gap-2 text-xs font-sans text-[var(--muted)]">
            <span>From (UTC)</span>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => onCustomFromChange(e.target.value)}
              aria-label="Custom start date UTC"
              className="admin-input py-1.5 px-2.5 text-xs font-mono"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-sans text-[var(--muted)]">
            <span>To (UTC)</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => onCustomToChange(e.target.value)}
              aria-label="Custom end date UTC"
              className="admin-input py-1.5 px-2.5 text-xs font-mono"
            />
          </label>
          {!customRangeValid && (
            <span className="text-xs font-sans text-amber-300">
              Start date must be on or before end date.
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export type WindowTabFilterProps = AnalyticsFilterBarProps & {
  filters: AnalyticsFilterState
}
