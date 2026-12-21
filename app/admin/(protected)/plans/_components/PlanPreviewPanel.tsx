'use client'

import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Layers,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import type { AdminPlanPreview } from '../../../types'

function fmtUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

export function PlanPreviewBody({ preview }: { preview: AdminPlanPreview }) {
  const enabledFeatures = Object.entries(preview.features).filter(([, f]) => f.enabled)
  const nonChatEntries = [
    ['OCR', preview.modalityModels.ocr],
    ['Image', preview.modalityModels.image],
    ['Video', preview.modalityModels.video],
    ['Audio', preview.modalityModels.audio],
    ['BYO Media', preview.modalityModels.media],
  ] as const

  return (
    <div className="space-y-4 text-xs">
      {/* Identity & Slot Summary */}
      <div className="p-3.5 rounded-xl border border-white/10 bg-black/40 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-white">{preview.name}</span>
            <span className="font-mono px-2 py-0.5 rounded bg-white/10 text-slate-300">
              {preview.code}
            </span>
            <span
              className={`font-mono px-2 py-0.5 rounded-full border text-[11px] ${
                preview.planKind === 'addon'
                  ? 'bg-purple-500/15 text-purple-300 border-purple-500/35'
                  : 'bg-sky-500/15 text-sky-300 border-sky-500/35'
              }`}
            >
              {preview.planKind === 'addon' ? 'Stackable Add-on' : 'Base Plan'}
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              slot: <strong className="text-slate-200">{preview.slotKey}</strong>
            </span>
          </div>
          {preview.description && (
            <p className="text-xs text-slate-300 mt-1.5 mb-0">{preview.description}</p>
          )}
          <div className="font-mono text-[11px] text-slate-400 mt-1 flex items-center gap-3 flex-wrap">
            <span>
              {preview.inheritLowerTier ? 'Inherits lower tier' : 'Standalone (no inheritance)'}
            </span>
            <span>·</span>
            <span>
              {preview.strictModelSelection
                ? 'Strict explicit 6-catalog selection'
                : 'Legacy non-chat All-Plans rules'}
            </span>
            <span>·</span>
            <span>
              ID bypass:{' '}
              <strong
                className={
                  preview.bypassIdentityVerification ? 'text-amber-300' : 'text-emerald-300'
                }
              >
                {preview.bypassIdentityVerification ? 'ON (explicit opt-in)' : 'OFF (default)'}
              </strong>
            </span>
          </div>
        </div>
        <div className="text-right font-mono">
          <div className="text-sm font-bold text-white">{fmtUsd(preview.priceCents)}/mo</div>
          <div className="text-[11px] text-slate-400">
            {preview.limits.creditsPerPeriod != null
              ? `${preview.limits.creditsPerPeriod.toLocaleString()} credits / 30d`
              : 'Unlimited / custom credits'}
          </div>
        </div>
      </div>

      {/* Warnings */}
      {preview.warnings.length > 0 && (
        <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-1.5">
          <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Pre-Publish Checks ({preview.warnings.length})</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-amber-100/90 m-0">
            {preview.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Eligible Customers & Billing Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl border border-white/10 bg-black/30 space-y-1.5">
          <div className="flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-slate-300 text-[11px]">
            <Users className="w-3.5 h-3.5 text-sky-400" />
            <span>Eligible Customers</span>
          </div>
          <p className="text-slate-200 m-0">{preview.eligibleCustomers.summary}</p>
          {preview.eligibleCustomers.scope === 'private' && (
            <div className="text-[11px] font-mono text-slate-400">
              {preview.eligibleCustomers.assignedUsers.map((u) => u.email || `#${u.userId}`).join(', ')}
              {preview.eligibleCustomers.assignedOrganizations.length > 0 &&
                ` · Orgs: ${preview.eligibleCustomers.assignedOrganizations.map((o) => o.name).join(', ')}`}
            </div>
          )}
        </div>

        <div className="p-3.5 rounded-xl border border-white/10 bg-black/30 space-y-1.5">
          <div className="flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-slate-300 text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Billing Options &amp; Limits</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {preview.billingOptions.length === 0 ? (
              <span className="font-mono text-slate-400">No self-serve billing cycles</span>
            ) : (
              preview.billingOptions.map((opt) => (
                <span
                  key={opt.interval}
                  className={`font-mono px-2 py-0.5 rounded border text-[11px] ${
                    opt.enabled
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                      : 'bg-white/5 text-slate-500 border-white/10 line-through'
                  }`}
                >
                  {opt.intervalMonths}m: {fmtUsd(opt.priceCents)}
                </span>
              ))
            )}
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Weekly cap: {preview.limits.creditsPerWeek?.toLocaleString() ?? 'None'} · 5h %:{' '}
            {preview.limits.creditsPer5hPercent ?? 'None'} · PAYG top-ups:{' '}
            {preview.limits.topUpEnabled ? 'Enabled' : 'Disabled'}
          </div>
        </div>
      </div>

      {/* Restricted / Request-Required Direct Grants */}
      <div className="p-3.5 rounded-xl border border-purple-500/25 bg-purple-500/[0.06] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-purple-200 text-[11px]">
            <ShieldAlert className="w-3.5 h-3.5 text-purple-400" />
            <span>
              Restricted / Request-Required Direct Grants ({preview.restrictedChatModels.length})
            </span>
          </div>
          <span className="text-[10px] font-mono text-purple-300/80">
            Manual approval bypassed while subscribed · Zero permanent user grants
          </span>
        </div>
        {preview.restrictedChatModels.length === 0 ? (
          <p className="font-mono text-[11px] text-slate-400 m-0">
            None — subscribers do not unlock any restricted/uncensored models via this plan.
          </p>
        ) : (
          <div className="space-y-1.5">
            {preview.restrictedChatModels.map((rm) => (
              <div
                key={rm.code}
                className="flex items-center justify-between gap-2 flex-wrap p-2 rounded-lg bg-black/40 border border-white/10"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      rm.enabled ? 'bg-emerald-400' : 'bg-rose-400'
                    }`}
                  />
                  <span className="font-semibold text-white">{rm.label}</span>
                  <span className="font-mono text-[10px] text-slate-400">({rm.code})</span>
                  {!rm.requestable && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300">
                      stealth
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap font-mono text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                    Approval bypassed
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded border ${
                      rm.requiresPolicyAcceptance
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/25'
                        : 'bg-white/5 text-slate-400 border-white/10'
                    }`}
                  >
                    {rm.requiresPolicyAcceptance
                      ? `Policy v${rm.policyVersion ?? 1} 1-click accept`
                      : 'No policy gate'}
                  </span>
                  {rm.identityVerificationMode === 'required' && (
                    <span
                      className={`px-1.5 py-0.5 rounded border ${
                        rm.idVerificationBypassed
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {rm.idVerificationBypassed ? 'ID check bypassed' : 'ID check REQUIRED'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Standard General Chat Models */}
      <div className="p-3.5 rounded-xl border border-white/10 bg-black/30 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-slate-300 text-[11px]">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span>Standard Chat Models ({preview.generalChatModels.totalCount})</span>
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            {preview.generalChatModels.explicit.length} explicit ·{' '}
            {preview.generalChatModels.inherited.length} inherited
          </span>
        </div>
        {preview.generalChatModels.totalCount === 0 ? (
          <p className="font-mono text-[11px] text-slate-400 m-0">
            0 standard chat models — ideal for an uncensored-only or specialized plan.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {preview.generalChatModels.explicit.map((m) => (
              <span
                key={m.code}
                className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-200 border border-emerald-500/25"
              >
                {m.label}
              </span>
            ))}
            {preview.generalChatModels.inherited.map((m) => (
              <span
                key={m.code}
                className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded bg-purple-500/10 text-purple-200 border border-purple-500/25"
                title={`Inherited from ${m.fromPlanName}`}
              >
                <Lock className="w-2.5 h-2.5" />
                {m.label} ({m.fromPlanName})
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Non-Chat Modalities & Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl border border-white/10 bg-black/30 space-y-2">
          <div className="font-mono font-bold uppercase tracking-wider text-slate-300 text-[11px]">
            Non-Chat Catalogs ({preview.modalityModels.strictMode ? 'Strict Explicit' : 'Legacy'})
          </div>
          <div className="space-y-1 font-mono text-[11px]">
            {nonChatEntries.map(([label, list]) => (
              <div key={label} className="flex items-center justify-between text-slate-300">
                <span>{label}</span>
                <span className={list.length > 0 ? 'text-emerald-300' : 'text-slate-500'}>
                  {list.length} model{list.length === 1 ? '' : 's'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-white/10 bg-black/30 space-y-2">
          <div className="flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-slate-300 text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Enabled Features ({enabledFeatures.length})</span>
          </div>
          {enabledFeatures.length === 0 ? (
            <p className="font-mono text-[11px] text-slate-400 m-0">No extra feature flags enabled.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {enabledFeatures.map(([key, ent]) => (
                <span
                  key={key}
                  className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded bg-white/5 text-slate-200 border border-white/10"
                >
                  <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                  {key}
                  {ent.limit != null ? ` (${ent.limit})` : ''}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function PlanPreviewModal({
  preview,
  loading,
  error,
  onClose,
}: {
  preview: AdminPlanPreview | null
  loading: boolean
  error: string
  onClose: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Plan Preview"
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border border-white/15 bg-[var(--bg2)] p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-sky-500/15 text-sky-400 border border-sky-500/30">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white m-0">Effective Plan Preview</h3>
              <p className="text-xs text-slate-400 m-0">
                Verify exact models, restricted grants, verification gates, and billing cycles before publishing.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading && (
          <div className="py-10 text-center text-xs font-mono text-slate-400">
            Computing effective plan preview…
          </div>
        )}
        {error && (
          <div className="text-xs font-mono px-3 py-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
            {error}
          </div>
        )}
        {!loading && preview && <PlanPreviewBody preview={preview} />}

        <div className="flex justify-end pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-mono bg-white/10 hover:bg-white/15 text-white"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  )
}
