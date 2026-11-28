'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  CardSkeleton,
  ConfirmDialog,
  EmptyState,
  Field,
  SectionHeader,
  errorText,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import { LandingTestimonial } from '../../types'
import { Plus, Check, Trash2, Play, Pause, Quote } from 'lucide-react'

/**
 * The six writable fields. The backend's global ValidationPipe runs with
 * `forbidNonWhitelisted: true`, so a request body must contain these keys and
 * nothing else — `id` / timestamps would be rejected.
 */
type Editable = Pick<
  LandingTestimonial,
  'quote' | 'authorName' | 'authorRole' | 'rating' | 'sortOrder' | 'active'
>

const EMPTY_DRAFT: Editable = {
  quote: '',
  authorName: '',
  authorRole: null,
  rating: null,
  sortOrder: 0,
  active: true,
}

/** Build the wire body from a draft or a saved row — exactly six keys. */
function bodyFromDraft(d: Editable) {
  return {
    quote: d.quote.trim(),
    authorName: d.authorName.trim(),
    authorRole: d.authorRole?.trim() || null,
    rating: d.rating,
    sortOrder: d.sortOrder,
    active: d.active,
  }
}

/** Five-star read-only preview. Filled stars use --ink, never the action green. */
function StarPreview({ rating }: { rating: number | null }) {
  const filled = rating ?? 0
  return (
    <div
      className="flex items-center gap-0.5"
      role="img"
      title={rating != null ? `${rating} / 5` : 'No rating'}
      aria-label={rating != null ? `${rating} out of 5 stars` : 'No rating'}
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= filled
        return (
          <svg
            key={n}
            viewBox="0 0 24 24"
            className={`w-3.5 h-3.5 ${on ? 'text-[var(--ink)]' : 'text-slate-600'}`}
            fill={on ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            <path d="M12 2.5l2.9 6.26 6.85.7-5.14 4.6 1.46 6.74L12 17.27 5.93 20.8l1.46-6.74L2.25 9.46l6.85-.7L12 2.5z" />
          </svg>
        )
      })}
    </div>
  )
}

/** Shared editor used by the create panel and each row. */
function TestimonialFields({
  draft,
  onChange,
}: {
  draft: Editable
  onChange: (patch: Partial<Editable>) => void
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div className="md:col-span-2 lg:col-span-3">
        <Field label="Quote">
          <textarea
            rows={3}
            className="admin-input w-full text-xs"
            placeholder="What the customer said…"
            value={draft.quote}
            onChange={(e) => onChange({ quote: e.target.value })}
          />
        </Field>
      </div>

      <Field label="Author Name">
        <input
          className="admin-input w-full text-xs"
          placeholder="Jane Doe"
          value={draft.authorName}
          onChange={(e) => onChange({ authorName: e.target.value })}
        />
      </Field>

      <Field label="Author Role (optional)">
        <input
          className="admin-input w-full text-xs"
          placeholder="Staff Engineer, Acme"
          value={draft.authorRole ?? ''}
          onChange={(e) => onChange({ authorRole: e.target.value || null })}
        />
      </Field>

      <Field label="Rating (optional)">
        <select
          className="admin-select w-full text-xs"
          value={draft.rating ?? ''}
          onChange={(e) => onChange({ rating: e.target.value === '' ? null : Number(e.target.value) })}
        >
          <option value="">No rating</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n} star{n === 1 ? '' : 's'}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Sort Order (lower shows first)">
        <input
          type="number"
          min={0}
          className="admin-input w-full font-mono text-xs"
          value={draft.sortOrder}
          onChange={(e) => onChange({ sortOrder: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
        />
      </Field>

      <Field label="Active State">
        <label className="flex items-center gap-2.5 cursor-pointer h-10 text-xs font-mono text-slate-200">
          <input
            type="checkbox"
            className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
            checked={draft.active}
            onChange={(e) => onChange({ active: e.target.checked })}
          />
          <span>{draft.active ? 'Published on the landing page' : 'Hidden from the landing page'}</span>
        </label>
      </Field>
    </div>
  )
}

export default function TestimonialsPage() {
  const { apiFetch, token, can } = useAdmin()
  const canEditTestimonials = can('testimonials.edit')
  const [items, setItems] = useState<LandingTestimonial[]>([])
  const [loaded, setLoaded] = useState(false)
  const [draft, setDraft] = useState<Editable>(EMPTY_DRAFT)
  const [creating, setCreating] = useState(false)
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<LandingTestimonial | null>(null)

  const reload = useCallback(async () => {
    const res = await apiFetch('/admin/testimonials')
    if (res.ok) {
      setItems((await res.json()) as LandingTestimonial[])
    } else {
      const err = await errorText(res)
      setMsg((m) => ({ ...m, list: `Error: ${err}` }))
    }
    setLoaded(true)
  }, [apiFetch])

  useEffect(() => {
    if (token) void reload()
  }, [token, reload])

  async function create() {
    setCreating(true)
    setMsg((m) => ({ ...m, new: '' }))
    try {
      const res = await apiFetch('/admin/testimonials', {
        method: 'POST',
        body: JSON.stringify(bodyFromDraft(draft)),
      })
      if (!res.ok) {
        const err = await errorText(res)
        setMsg((m) => ({ ...m, new: `Error: ${err}` }))
        return
      }
      setDraft(EMPTY_DRAFT)
      await reload()
      setMsg((m) => ({ ...m, new: 'Testimonial created.' }))
    } finally {
      setCreating(false)
    }
  }

  function patchLocal(id: number, patch: Partial<LandingTestimonial>) {
    setItems((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  }

  async function save(t: LandingTestimonial) {
    setSavingId(t.id)
    setMsg((m) => ({ ...m, [t.id]: '' }))
    try {
      const res = await apiFetch(`/admin/testimonials/${t.id}`, {
        method: 'PATCH',
        body: JSON.stringify(bodyFromDraft(t)),
      })
      if (!res.ok) {
        const err = await errorText(res)
        setMsg((m) => ({ ...m, [t.id]: `Error: ${err}` }))
        return
      }
      patchLocal(t.id, (await res.json()) as LandingTestimonial)
      setMsg((m) => ({ ...m, [t.id]: 'Saved.' }))
    } finally {
      setSavingId(null)
    }
  }

  async function setActive(t: LandingTestimonial, active: boolean) {
    const res = await apiFetch(`/admin/testimonials/${t.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    })
    if (res.ok) {
      patchLocal(t.id, (await res.json()) as LandingTestimonial)
    } else {
      const err = await errorText(res)
      setMsg((m) => ({ ...m, [t.id]: `Error: ${err}` }))
    }
  }

  async function remove(t: LandingTestimonial) {
    setConfirmDelete(null)
    const res = await apiFetch(`/admin/testimonials/${t.id}`, { method: 'DELETE' })
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== t.id))
    } else {
      const err = await errorText(res)
      setMsg((m) => ({ ...m, [t.id]: `Error: ${err}` }))
    }
  }

  if (!loaded) return <CardSkeleton rows={6} />

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Testimonials"
        subtitle="Published quotes appear on the public landing page between Roadmap and Pricing. The section is hidden entirely when no testimonials are active."
      />

      {/* Create Testimonial Card */}
      {canEditTestimonials && (
      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-4 shadow-sm">
        <div className="flex items-center gap-3 pb-3 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
            <Plus className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white font-sans m-0">Create New Testimonial</h3>
            <p className="text-xs text-slate-400 font-sans mt-0.5 m-0">
              Add a customer quote to the landing page.
            </p>
          </div>
        </div>

        <TestimonialFields draft={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />

        <div className="flex items-center gap-3 pt-2">
          <button
            className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
            disabled={creating || !draft.quote.trim() || !draft.authorName.trim()}
            onClick={create}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{creating ? 'Creating…' : 'Create Testimonial'}</span>
          </button>
          {msg.new && (
            <span
              className={`text-xs font-mono px-2 py-0.5 rounded border ${
                msg.new.startsWith('Error')
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {msg.new}
            </span>
          )}
        </div>
      </div>
      )}

      {/* Testimonial List */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h3 className="text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
            Existing Testimonials ({items.length})
          </h3>
          {msg.list && (
            <span className="text-xs font-mono px-2 py-0.5 rounded border bg-rose-500/10 text-rose-400 border-rose-500/20">
              {msg.list}
            </span>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyState>
            <p className="m-0 text-xs font-mono text-slate-400">
              No testimonials yet. Create one above to start collecting customer quotes.
            </p>
          </EmptyState>
        ) : (
          items.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-5 space-y-4 hover:border-white/20 transition-all shadow-sm"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-white/10">
                <div className="flex items-center gap-3 flex-wrap">
                  <Quote className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-sm font-semibold text-white font-sans">
                    {t.authorName}
                  </span>
                  {t.authorRole && (
                    <span className="text-xs text-slate-500 font-sans truncate max-w-[220px]">
                      {t.authorRole}
                    </span>
                  )}
                  <StarPreview rating={t.rating} />
                  <Badge tone={t.active ? 'active' : 'default'} dot={t.active}>
                    {t.active ? 'ACTIVE' : 'INACTIVE'}
                  </Badge>
                  <span className="text-[11px] font-mono text-slate-500">sort {t.sortOrder}</span>
                </div>

                {canEditTestimonials && (
                  <div className="flex items-center gap-2">
                    <button
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                        t.active
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/20 hover:bg-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20 hover:bg-emerald-500/20'
                      }`}
                      onClick={() => setActive(t, !t.active)}
                    >
                      {t.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{t.active ? 'Deactivate' : 'Activate'}</span>
                    </button>

                    <button
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      disabled={savingId === t.id || !t.quote.trim() || !t.authorName.trim()}
                      onClick={() => save(t)}
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{savingId === t.id ? 'Saving…' : 'Save Changes'}</span>
                    </button>

                    <button
                      className="p-1.5 rounded-lg text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-colors"
                      onClick={() => setConfirmDelete(t)}
                      title="Delete testimonial"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Form Fields */}
              <fieldset disabled={!canEditTestimonials} className="border-0 p-0 m-0 disabled:opacity-80">
                <TestimonialFields
                  draft={t}
                  onChange={(patch) => patchLocal(t.id, patch)}
                />
              </fieldset>

              {msg[t.id] && (
                <div>
                  <span
                    className={`text-xs font-mono px-2 py-0.5 rounded border ${
                      msg[t.id].startsWith('Error')
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}
                  >
                    {msg[t.id]}
                  </span>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Testimonial?"
        message={`Permanently remove the testimonial by "${confirmDelete?.authorName}". It will disappear from the landing page immediately.`}
        confirmLabel="Delete Testimonial"
        tone="danger"
        onConfirm={() => confirmDelete && remove(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
