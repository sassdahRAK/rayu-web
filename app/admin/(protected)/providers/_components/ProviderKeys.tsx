'use client'

import { useState } from 'react'
import { AlertTriangle, KeyRound, Play, Plus, RefreshCw, SlidersHorizontal, Trash2 } from 'lucide-react'
import type {
  Provider,
  ProviderHealth,
  ProviderKeyView,
  ProviderTestResult,
} from '../../../types'
import type { TestSubject } from '../../../providerTest'
import { KEY_CONCURRENCY_HELP, parseMaxConcurrencyInput } from '../../../modelApi'
import { InlineMsg, KeyStatusBadge, TestLine, type MsgTone } from './fields'

/**
 * The API-key section of a provider detail. Same requests as before (add → auto
 * test, replace → test, enable/disable, delete, plus editing global per-key max
 * concurrent requests); the add form collapses and each key is a compact row.
 */
export function ProviderKeys({
  provider,
  keys,
  health,
  busy,
  msg,
  tests,
  onAdd,
  onTest,
  onReplace,
  onUpdateLimit,
  onToggle,
  onDelete,
}: {
  provider: Provider
  keys: ProviderKeyView[]
  health?: ProviderHealth
  busy: Record<string, boolean>
  msg: Record<string, { text: string; tone: MsgTone }>
  tests: Record<string, ProviderTestResult>
  onAdd: (secret: string, label: string, maxConcurrency: number | null) => Promise<boolean>
  onTest: (subject: string, body: TestSubject) => void
  onReplace: (key: ProviderKeyView, secret: string) => Promise<void>
  onUpdateLimit: (key: ProviderKeyView, maxConcurrency: number | null) => Promise<boolean>
  onToggle: (key: ProviderKeyView) => void
  onDelete: (key: ProviderKeyView) => void
}) {
  const [adding, setAdding] = useState(false)
  const [secret, setSecret] = useState('')
  const [label, setLabel] = useState('')
  const [maxConcurrency, setMaxConcurrency] = useState('')
  const [addLimitBad, setAddLimitBad] = useState(false)
  const [addLimitErr, setAddLimitErr] = useState<string | null>(null)
  const [replaceOpen, setReplaceOpen] = useState<Record<number, boolean>>({})
  const [replaceSecret, setReplaceSecret] = useState<Record<number, string>>({})
  const [limitOpen, setLimitOpen] = useState<Record<number, boolean>>({})
  const [limitDraft, setLimitDraft] = useState<Record<number, string>>({})
  const [limitBad, setLimitBad] = useState<Record<number, boolean>>({})
  const [limitErr, setLimitErr] = useState<Record<number, string | null>>({})

  const liveByKeyID = new Map((health?.keys ?? []).map((k) => [k.id, k]))
  const addBusy = busy[`newkey:${provider.id}`]
  const addMsg = msg[`newkey:${provider.id}`]

  async function submitNew() {
    if (!secret.trim()) return
    const parsed = parseMaxConcurrencyInput(maxConcurrency, addLimitBad)
    if (!parsed.ok) {
      setAddLimitErr(parsed.error)
      return
    }
    setAddLimitErr(null)
    const ok = await onAdd(secret.trim(), label.trim(), parsed.value)
    if (ok) {
      setSecret('')
      setLabel('')
      setMaxConcurrency('')
      setAddLimitBad(false)
      setAdding(false)
    }
  }

  function openLimitEditor(k: ProviderKeyView) {
    const nextOpen = !limitOpen[k.id]
    setLimitOpen((x) => ({ ...x, [k.id]: nextOpen }))
    if (nextOpen) {
      setLimitDraft((d) => ({
        ...d,
        [k.id]: k.maxConcurrency != null ? String(k.maxConcurrency) : '',
      }))
      setLimitBad((b) => ({ ...b, [k.id]: false }))
      setLimitErr((e) => ({ ...e, [k.id]: null }))
    }
  }

  async function saveLimit(k: ProviderKeyView) {
    const parsed = parseMaxConcurrencyInput(limitDraft[k.id] ?? '', Boolean(limitBad[k.id]))
    if (!parsed.ok) {
      setLimitErr((e) => ({ ...e, [k.id]: parsed.error }))
      return
    }
    setLimitErr((e) => ({ ...e, [k.id]: null }))
    const ok = await onUpdateLimit(k, parsed.value)
    if (ok) {
      setLimitBad((b) => ({ ...b, [k.id]: false }))
      setLimitOpen((x) => ({ ...x, [k.id]: false }))
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
          <KeyRound className="w-4 h-4 text-emerald-400" />
          <span>API keys ({keys.length})</span>
        </div>
        {!adding && (
          <button
            className="btn-ghost inline-flex items-center gap-1.5 text-[11px] font-mono"
            onClick={() => setAdding(true)}
          >
            <Plus className="w-3 h-3" />
            Add key
          </button>
        )}
      </div>

      {keys.length === 0 ? (
        <div className="p-3 rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-xs font-mono text-slate-400 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <span>
            No API keys yet — this provider cannot serve any request until a key is added.
          </span>
        </div>
      ) : (
        <div className="table-scroll au-stage au-table-wrap border border-white/10 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Key</th>
                <th className="py-2.5 px-3">Priority</th>
                <th className="py-2.5 px-3">Max concurrent</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Last error</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {keys.map((k) => {
                const live = liveByKeyID.get(k.id)
                const status = live?.status ?? k.status
                const test = tests[`key:${k.id}`]
                const keyMsg = msg[`key:${k.id}`]
                return (
                  <tr key={k.id} className="hover:bg-white/[0.02] transition-colors align-top">
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <code className="font-mono text-emerald-400 tracking-wider">
                          {k.maskedKey}
                        </code>
                        {k.label && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                            {k.label}
                          </span>
                        )}
                        {!k.enabled && (
                          <span className="text-[10px] font-mono text-slate-500">(disabled)</span>
                        )}
                      </div>
                      {replaceOpen[k.id] && (
                        <div className="flex gap-2 mt-2 items-center flex-wrap">
                          <input
                            type="password"
                            className="admin-input flex-1 min-w-[220px] font-mono text-xs"
                            placeholder="Paste the replacement secret — encrypted immediately"
                            aria-label="Replacement API key secret"
                            value={replaceSecret[k.id] ?? ''}
                            onChange={(e) =>
                              setReplaceSecret((x) => ({ ...x, [k.id]: e.target.value }))
                            }
                          />
                          <button
                            className="btn-primary text-xs py-1.5 px-3"
                            disabled={!replaceSecret[k.id] || busy[`key:${k.id}`]}
                            onClick={async () => {
                              await onReplace(k, replaceSecret[k.id] ?? '')
                              setReplaceSecret((x) => ({ ...x, [k.id]: '' }))
                              setReplaceOpen((x) => ({ ...x, [k.id]: false }))
                            }}
                          >
                            Save &amp; test
                          </button>
                          <button
                            className="btn-ghost text-xs py-1.5 px-3"
                            onClick={() => setReplaceOpen((x) => ({ ...x, [k.id]: false }))}
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                      {limitOpen[k.id] && (
                        <div className="mt-2 p-2.5 rounded-lg border border-white/10 bg-black/40 space-y-1.5">
                          <div className="flex gap-2 items-end flex-wrap">
                            <label className="block w-48">
                              <span className="admin-field-label block mb-1">
                                Max concurrent requests
                              </span>
                              <input
                                type="number"
                                min={1}
                                step={1}
                                inputMode="numeric"
                                className="admin-input w-full font-mono text-xs"
                                placeholder="No hard limit"
                                aria-label={`Max concurrent requests for key ${k.maskedKey}`}
                                aria-invalid={Boolean(limitErr[k.id])}
                                aria-describedby={`key-limit-help-${k.id}`}
                                value={limitDraft[k.id] ?? ''}
                                onChange={(e) => {
                                  const value = e.currentTarget.value
                                  const badInput = e.currentTarget.validity.badInput
                                  setLimitDraft((d) => ({ ...d, [k.id]: value }))
                                  setLimitBad((b) => ({
                                    ...b,
                                    [k.id]: badInput,
                                  }))
                                  if (limitErr[k.id]) {
                                    setLimitErr((er) => ({ ...er, [k.id]: null }))
                                  }
                                }}
                              />
                            </label>
                            <button
                              className="btn-primary text-xs py-1.5 px-3"
                              disabled={busy[`key:${k.id}`]}
                              onClick={() => void saveLimit(k)}
                            >
                              Save limit
                            </button>
                            {k.maxConcurrency != null && (
                              <button
                                className="btn-ghost text-xs py-1.5 px-3"
                                disabled={busy[`key:${k.id}`]}
                                onClick={async () => {
                                  setLimitBad((b) => ({ ...b, [k.id]: false }))
                                  setLimitErr((er) => ({ ...er, [k.id]: null }))
                                  const ok = await onUpdateLimit(k, null)
                                  if (ok) setLimitOpen((x) => ({ ...x, [k.id]: false }))
                                }}
                              >
                                Clear
                              </button>
                            )}
                            <button
                              className="btn-ghost text-xs py-1.5 px-3"
                              onClick={() => {
                                setLimitBad((b) => ({ ...b, [k.id]: false }))
                                setLimitErr((er) => ({ ...er, [k.id]: null }))
                                setLimitOpen((x) => ({ ...x, [k.id]: false }))
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                          <p id={`key-limit-help-${k.id}`} className="text-[11px] text-slate-400">
                            {KEY_CONCURRENCY_HELP} Leave blank to clear.
                          </p>
                          {limitErr[k.id] && (
                            <p role="alert" className="text-[11px] font-mono text-rose-400">
                              {limitErr[k.id]}
                            </p>
                          )}
                        </div>
                      )}
                      <TestLine result={test} error={keyMsg?.text} />
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-400">{k.priority}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-300">
                      {k.maxConcurrency != null ? (
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-sky-300">
                          {k.maxConcurrency}
                        </span>
                      ) : (
                        <span className="text-slate-500">No limit</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <KeyStatusBadge
                        status={status}
                        cooldownUntil={live?.cooldownUntil ?? k.cooldownUntil}
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      {k.lastError ? (
                        <span
                          className="font-mono text-rose-400 block max-w-[220px] truncate"
                          title={k.lastError}
                        >
                          {k.lastError}
                        </span>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors disabled:opacity-40"
                          disabled={busy[`key:${k.id}`]}
                          onClick={() =>
                            onTest(`key:${k.id}`, { providerId: provider.id, apiKeyId: k.id })
                          }
                          aria-label={`Test key ${k.maskedKey}`}
                        >
                          <Play className="w-3 h-3 text-emerald-400" />
                          {busy[`key:${k.id}`] ? 'Testing…' : 'Test'}
                        </button>
                        <button
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                          onClick={() => openLimitEditor(k)}
                          aria-label={`Edit limit for key ${k.maskedKey}`}
                        >
                          <SlidersHorizontal className="w-3 h-3 text-violet-300" />
                          Limit
                        </button>
                        <button
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                          onClick={() =>
                            setReplaceOpen((x) => ({ ...x, [k.id]: !x[k.id] }))
                          }
                          aria-label={`Replace key ${k.maskedKey}`}
                        >
                          <RefreshCw className="w-3 h-3 text-sky-400" />
                          Replace
                        </button>
                        <button
                          className={`inline-flex items-center px-2 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                            k.enabled
                              ? 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                              : 'bg-amber-500/10 text-amber-300 border-amber-500/20 hover:bg-amber-500/20'
                          }`}
                          onClick={() => onToggle(k)}
                        >
                          {k.enabled ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          className="inline-flex items-center p-1 rounded-md text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-colors"
                          onClick={() => onDelete(k)}
                          aria-label={`Delete key ${k.maskedKey}`}
                          title="Delete key"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {adding && (
        <div className="p-3 rounded-xl border border-white/10 bg-black/40 space-y-2">
          <div className="flex items-end gap-2 flex-wrap">
            <label className="block flex-1 min-w-[240px]">
              <span className="admin-field-label block mb-1">Secret</span>
              <input
                type="password"
                className="admin-input w-full font-mono text-xs"
                placeholder="sk-… , ksk_… , or a bearer token"
                aria-label="New API key secret"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
              />
            </label>
            <label className="block w-40">
              <span className="admin-field-label block mb-1">Label (optional)</span>
              <input
                className="admin-input w-full text-xs"
                placeholder="primary"
                aria-label="New API key label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </label>
            <label className="block w-44">
              <span className="admin-field-label block mb-1">Max concurrent requests</span>
              <input
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                className="admin-input w-full font-mono text-xs"
                placeholder="No hard limit"
                aria-label="New API key max concurrent requests"
                aria-invalid={Boolean(addLimitErr)}
                aria-describedby={`new-key-limit-help-${provider.id}`}
                value={maxConcurrency}
                onChange={(e) => {
                  setMaxConcurrency(e.target.value)
                  setAddLimitBad(e.currentTarget.validity.badInput)
                  if (addLimitErr) setAddLimitErr(null)
                }}
              />
            </label>
            <button
              className="btn-primary inline-flex items-center gap-1.5 text-xs py-2 px-3.5"
              disabled={!secret.trim() || addBusy}
              onClick={submitNew}
            >
              <Plus className="w-3.5 h-3.5" />
              {addBusy ? 'Adding…' : 'Add & test'}
            </button>
            <button
              className="btn-ghost text-xs py-2 px-3"
              onClick={() => {
                setAdding(false)
                setSecret('')
                setLabel('')
                setMaxConcurrency('')
                setAddLimitBad(false)
                setAddLimitErr(null)
              }}
            >
              Cancel
            </button>
          </div>
          <p id={`new-key-limit-help-${provider.id}`} className="text-[11px] text-slate-400">
            {KEY_CONCURRENCY_HELP} Leave blank for no manual hard limit.
          </p>
          {addLimitErr && (
            <p role="alert" className="text-[11px] font-mono text-rose-400">
              {addLimitErr}
            </p>
          )}
          <InlineMsg text={addMsg?.text} tone={addMsg?.tone ?? 'ok'} />
        </div>
      )}
    </div>
  )
}
