'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { Check, KeyRound, Plus, Settings } from 'lucide-react'
import { SectionHeader } from '@/components/admin/ui'
import { PROVIDER_KIND_LABELS, type Provider, type ProviderKind } from '../../../types'
import {
  buildAddProviderKeyPayload,
  KEY_CONCURRENCY_HELP,
  parseMaxConcurrencyInput,
} from '../../../modelApi'
import { InlineMsg, type MsgTone } from './fields'
import { useOverlayDismiss } from './useOverlayDismiss'
import {
  ProviderFields,
  blankProviderForKind,
  providerKind,
  type ProviderDraft,
} from './ProviderForm'

/**
 * Two steps instead of four: connection details, then the first API key.
 *
 * The old wizard also carried a "first model" step with a third copy of the model
 * form. Models are now added from the provider's detail pane through the same
 * ModelEditor used everywhere else, so there is nothing left to duplicate.
 *
 * Behaviour kept: the provider is created DISABLED (so a half-configured provider
 * can never receive traffic), and it is only enabled by an explicit, admin-
 * confirmed PATCH at the end.
 */
export function AddProviderWizard({
  open,
  apiFetch,
  initialKind = 'llm',
  onClose,
  onCreated,
}: {
  open: boolean
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  /** Pre-selects a modality when opened from a specific tab or /admin/audio. */
  initialKind?: ProviderKind
  onClose: () => void
  onCreated: (created: Provider) => Promise<void> | void
}) {
  const [step, setStep] = useState(1)
  const [draft, setDraft] = useState<ProviderDraft>(() => blankProviderForKind(initialKind))
  const [created, setCreated] = useState<Provider | null>(null)
  const [secret, setSecret] = useState('')
  const [maxConcurrency, setMaxConcurrency] = useState('')
  const [maxConcurrencyBad, setMaxConcurrencyBad] = useState(false)
  const [maxConcurrencyErr, setMaxConcurrencyErr] = useState<string | null>(null)
  const [enableNow, setEnableNow] = useState(true)
  const [note, setNote] = useState<{ text: string; tone: MsgTone } | null>(null)
  const [working, setWorking] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  /** Backdrop/Escape never abandon an in-flight create or enable request. */
  const dismiss = () => {
    if (!working) close()
  }
  useOverlayDismiss(panelRef, dismiss)

  if (!open) return null

  function reset() {
    setStep(1)
    setDraft(blankProviderForKind(initialKind))
    setCreated(null)
    setSecret('')
    setMaxConcurrency('')
    setMaxConcurrencyBad(false)
    setMaxConcurrencyErr(null)
    setEnableNow(true)
    setNote(null)
    setWorking(false)
  }

  function close() {
    reset()
    onClose()
  }

  async function createProvider() {
    setWorking(true)
    setNote(null)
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
      setNote({ text: await errorText(res), tone: 'error' })
      return
    }
    setCreated((await res.json()) as Provider)
    setStep(2)
  }

  async function addFirstKey() {
    if (!created) return
    const parsed = parseMaxConcurrencyInput(maxConcurrency, maxConcurrencyBad)
    if (!parsed.ok) {
      setMaxConcurrencyErr(parsed.error)
      return
    }
    setMaxConcurrencyErr(null)
    setWorking(true)
    setNote(null)
    const res = await apiFetch(`/admin/providers/${created.name}/keys`, {
      method: 'POST',
      body: JSON.stringify(
        buildAddProviderKeyPayload({ key: secret.trim(), maxConcurrency: parsed.value }),
      ),
    })
    setWorking(false)
    if (!res.ok) {
      setNote({ text: await errorText(res), tone: 'error' })
      return
    }
    setSecret('')
    setMaxConcurrency('')
    setMaxConcurrencyBad(false)
    setMaxConcurrencyErr(null)
    setNote({ text: 'Key encrypted and saved.', tone: 'ok' })
  }

  async function finish() {
    if (!created) return
    setWorking(true)
    setNote(null)
    if (enableNow) {
      const res = await apiFetch(`/admin/providers/${created.name}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: true }),
      })
      if (!res.ok) {
        setWorking(false)
        setNote({ text: await errorText(res), tone: 'error' })
        return
      }
    }
    setWorking(false)
    await onCreated(created)
    close()
  }

  const kind: ProviderKind = created ? providerKind(created) : providerKind(draft)

  return (
    <div
      className="dialog-overlay"
      onMouseDown={(e) => {
        // Press-on-backdrop dismisses; the mousedown target check keeps a
        // drag-select inside a field from closing the wizard.
        if (e.target === e.currentTarget) dismiss()
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Connect a new upstream provider"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[var(--bg2)] p-6 shadow-2xl outline-none"
      >
        <div className="flex items-center justify-between gap-3">
          <SectionHeader
            title="Connect a new upstream provider"
            subtitle="Two steps: the connection details, then its first API key."
          />
          <button
            className="btn-ghost text-xs py-2 px-3 disabled:opacity-50 disabled:pointer-events-none"
            disabled={working}
            onClick={dismiss}
          >
            Cancel
          </button>
        </div>

        <div className="flex items-center gap-3 my-5">
          <StepBadge n={1} step={step} label="Connection" icon={<Settings className="w-3.5 h-3.5" />} />
          <div className={`flex-1 h-0.5 ${step > 1 ? 'bg-emerald-500/50' : 'bg-white/10'}`} />
          <StepBadge n={2} step={step} label="API key" icon={<KeyRound className="w-3.5 h-3.5" />} />
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <ProviderFields draft={draft} onChange={setDraft} />
            <div className="flex items-center gap-3 pt-1 flex-wrap">
              <button
                className="btn-primary text-xs py-2 px-4"
                disabled={!draft.name || !draft.baseUrl || working}
                onClick={createProvider}
              >
                {working ? 'Saving…' : 'Save & continue'}
              </button>
              <InlineMsg text={note?.text} tone={note?.tone} />
            </div>
          </div>
        )}

        {step === 2 && created && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-300">
              {draft.format === 'kiro-provider' ? (
                <>
                  Paste the Kiro API key for <strong className="text-white">{created.label}</strong>.
                  Create one in <code className="text-slate-200">app.kiro.dev → API Keys</code>; it
                  starts with <code className="text-slate-200">ksk_</code>. Credentials are
                  encrypted on submission and never exposed in cleartext.
                </>
              ) : (
                <>
                  Paste an API key for <strong className="text-white">{created.label}</strong>.
                  Credentials are encrypted on submission and never exposed in cleartext.
                </>
              )}
            </div>

            <div className="flex items-end gap-2 flex-wrap">
              <label className="block flex-1 min-w-[260px]">
                <span className="admin-field-label block mb-1">
                  {draft.format === 'kiro-provider' ? 'Kiro API key' : 'Provider secret'}
                </span>
                <input
                  type="password"
                  className="admin-input w-full font-mono text-xs"
                  placeholder={
                    draft.format === 'kiro-provider'
                      ? 'ksk_…'
                      : draft.format === 'smean_audio' ||
                          draft.format === 'stt_smean_multipart' ||
                          draft.format === 'stt_smean_stream'
                        ? 'sk_… (Smean Speech API key)'
                        : 'sk-… , gsk_… , or a bearer token'
                  }
                  aria-label="First API key"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                />
              </label>
              <label className="block w-48">
                <span className="admin-field-label block mb-1">Max concurrent requests</span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  className="admin-input w-full font-mono text-xs"
                  placeholder="No hard limit"
                  aria-label="First API key max concurrent requests"
                  aria-invalid={Boolean(maxConcurrencyErr)}
                  aria-describedby="wizard-key-limit-help"
                  value={maxConcurrency}
                  onChange={(e) => {
                    setMaxConcurrency(e.target.value)
                    setMaxConcurrencyBad(e.currentTarget.validity.badInput)
                    if (maxConcurrencyErr) setMaxConcurrencyErr(null)
                  }}
                />
              </label>
              <button
                className="btn-ghost inline-flex items-center gap-1.5 text-xs py-2 px-3"
                disabled={!secret.trim() || working}
                onClick={addFirstKey}
              >
                <Plus className="w-3.5 h-3.5" />
                Save key
              </button>
            </div>
            <p id="wizard-key-limit-help" className="text-[11px] text-slate-400">
              {KEY_CONCURRENCY_HELP} Leave blank for no manual hard limit.
            </p>
            {maxConcurrencyErr && (
              <p role="alert" className="text-[11px] font-mono text-rose-400">
                {maxConcurrencyErr}
              </p>
            )}

            {kind === 'llm' ? (
              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-200">
                Add this provider&apos;s first model from its panel next — the model is tested against
                the gateway before it goes live.
              </div>
            ) : kind === 'audio' ? (
              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-200">
                Add and live-test this provider&apos;s first STT, TTS, Realtime Voice, or Live
                Translation model directly from its panel next — or open{' '}
                <Link href="/admin/audio" className="text-[var(--green)] underline underline-offset-2">
                  TTS &amp; STT Models
                </Link>
                .
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-200">
                {PROVIDER_KIND_LABELS[kind]} models are priced per image / second / page in their own
                catalog.{' '}
                {(kind === 'image' || kind === 'video') && (
                  <>
                    <Link href="/admin/media" className="text-[var(--green)] underline underline-offset-2">
                      Open Media Catalogs
                    </Link>{' '}
                    to add one.
                  </>
                )}
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                checked={enableNow}
                onChange={(e) => setEnableNow(e.target.checked)}
              />
              Enable this provider now
              {(kind === 'llm' || kind === 'audio') && (
                <span className="text-slate-500">
                  — it starts routing as soon as it has a model
                </span>
              )}
            </label>

            <div className="flex items-center gap-3 flex-wrap">
              <button className="btn-primary text-xs py-2 px-4" disabled={working} onClick={finish}>
                {working ? 'Finishing…' : 'Finish'}
              </button>
              <InlineMsg text={note?.text} tone={note?.tone} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function StepBadge({
  n,
  step,
  label,
  icon,
}: {
  n: number
  step: number
  label: string
  icon: React.ReactNode
}) {
  const done = step > n
  const active = step === n
  return (
    <div className="flex items-center gap-2 select-none">
      <div
        className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold border transition-all ${
          done
            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
            : active
              ? 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_12px_rgba(137,94,246,0.4)]'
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

async function errorText(res: Response): Promise<string> {
  const body = (await res.json().catch(() => ({}))) as { message?: string | string[] }
  const message = Array.isArray(body.message) ? body.message.join(', ') : body.message
  return message || `Request failed (${res.status})`
}
