'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  CardSkeleton,
  Field,
  SectionHeader,
  errorText,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import type { InvoiceSettings, InvoiceSettingsPatch } from '../../types'
import { Receipt, Info } from 'lucide-react'

/** Only the seven seller fields; anything else the API returns is dropped. */
function draftFromSettings(s: InvoiceSettings): InvoiceSettings {
  return {
    legalName: s.legalName ?? '',
    phone: s.phone ?? '',
    addressLines: s.addressLines ?? '',
    taxId: s.taxId ?? '',
    supportEmail: s.supportEmail ?? '',
    website: s.website ?? '',
    footerNote: s.footerNote ?? '',
  }
}

export default function InvoiceSettingsPage() {
  const { apiFetch, token, can } = useAdmin()
  const canEdit = can('plans.edit')
  // Null until the GET succeeds. A failed load must NOT arm a blank draft: the
  // PATCH sends every field, so a save on top of a half-typed empty form would
  // wipe the five fields the operator never saw.
  const [draft, setDraft] = useState<InvoiceSettings | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const res = await apiFetch('/admin/invoice-settings')
    if (res.ok) {
      setDraft(draftFromSettings((await res.json()) as InvoiceSettings))
    } else {
      setMsg(`Error: could not load settings (${await errorText(res)})`)
    }
    setLoaded(true)
  }, [apiFetch])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  async function save() {
    if (!draft) return
    setSaving(true)
    setMsg('')
    try {
      const body: InvoiceSettingsPatch = { ...draft }
      const res = await apiFetch('/admin/invoice-settings', {
        method: 'PATCH',
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        setMsg(`Error: ${await errorText(res)}`)
        return
      }
      setDraft(draftFromSettings((await res.json()) as InvoiceSettings))
      setMsg('Settings saved successfully.')
    } finally {
      setSaving(false)
    }
  }

  if (!loaded) return <CardSkeleton rows={6} />

  // The load failed, so there is no draft to edit and no safe PATCH to send.
  // Show the error rather than a blank, savable form.
  if (!draft) {
    return (
      <div className="space-y-6">
        <SectionHeader
          title="Invoice Settings"
          subtitle="The seller identity printed on every invoice and receipt PDF — legal name, address, tax id, and support contact."
        />
        <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 shadow-sm">
          <span className="text-xs font-mono px-2 py-0.5 rounded border bg-rose-500/10 text-rose-400 border-rose-500/20">
            {msg || 'Error: could not load settings.'}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Invoice Settings"
        subtitle="The seller identity printed on every invoice and receipt PDF — legal name, address, tax id, and support contact."
      />

      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-white/10 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white font-sans m-0">Seller Identity</h3>
              <p className="text-xs text-slate-400 font-sans mt-0.5 m-0">
                Shown on the customer&rsquo;s downloadable receipt.
              </p>
            </div>
          </div>
          {canEdit && (
            <button
              className="btn-primary text-xs py-2 px-4"
              disabled={saving || !draft}
              onClick={save}
            >
              {saving ? 'Saving…' : 'Save Settings'}
            </button>
          )}
        </div>

        <fieldset disabled={!canEdit} className="grid grid-cols-1 md:grid-cols-2 gap-4 border-0 p-0 m-0 disabled:opacity-80">
          <Field label="Legal Name">
            <input
              className="admin-input w-full font-mono text-xs"
              value={draft.legalName}
              onChange={(e) => setDraft({ ...draft, legalName: e.target.value })}
            />
          </Field>

          <Field label="Phone">
            <input
              type="tel"
              className="admin-input w-full font-mono text-xs"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
            />
          </Field>

          <Field label="Tax ID">
            <input
              className="admin-input w-full font-mono text-xs"
              value={draft.taxId}
              onChange={(e) => setDraft({ ...draft, taxId: e.target.value })}
            />
          </Field>

          <Field label="Support Email">
            <input
              type="email"
              className="admin-input w-full font-mono text-xs"
              value={draft.supportEmail}
              onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
            />
          </Field>

          <Field label="Website">
            <input
              className="admin-input w-full font-mono text-xs"
              value={draft.website}
              onChange={(e) => setDraft({ ...draft, website: e.target.value })}
            />
          </Field>

          <div className="md:col-span-2">
            <Field label="Address (one line per row)">
              <textarea
                rows={3}
                className="admin-input w-full font-mono text-xs"
                value={draft.addressLines}
                onChange={(e) => setDraft({ ...draft, addressLines: e.target.value })}
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Footer Note">
              <textarea
                rows={2}
                className="admin-input w-full font-mono text-xs"
                value={draft.footerNote}
                onChange={(e) => setDraft({ ...draft, footerNote: e.target.value })}
              />
            </Field>
          </div>
        </fieldset>

        <div className="flex items-start gap-2 text-xs font-mono text-slate-400 pt-1">
          <Info className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
          <span>The invoice logo is set in code for now.</span>
        </div>

        {msg && (
          <div>
            <span
              className={`text-xs font-mono px-2 py-0.5 rounded border ${
                msg.startsWith('Error')
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {msg}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
