'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Badge,
  CardSkeleton,
  ConfirmDialog,
  EmptyState,
  Field,
  Pagination,
  SectionHeader,
  TableScroll,
  errorText,
  fmtDateTime,
  type BadgeTone,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import {
  type AdminUser,
  type PopMessageAudience,
  type PopMessageDetail,
  type PopMessageList,
  type PopMessageProduct,
  type PopMessageRecipient,
  type PopMessageRow,
  type PopMessageTone,
  type UserList,
} from '../../types'
import { Check, Loader2, Megaphone, Pause, Pencil, Play, Search, Trash2, X } from 'lucide-react'

const PAGE_SIZE = 20

const TONES: readonly PopMessageTone[] = ['info', 'success', 'warning', 'danger']
const AUDIENCES: readonly PopMessageAudience[] = ['anonymous', 'authenticated', 'selected']
const PRODUCTS: readonly PopMessageProduct[] = ['web', 'cli', 'desktop', 'vscode']

const AUDIENCE_LABELS: Record<PopMessageAudience, string> = {
  anonymous: 'Anonymous visitors',
  authenticated: 'All signed-in users',
  selected: 'Selected users',
}

const PRODUCT_LABELS: Record<PopMessageProduct, string> = {
  web: 'Web',
  cli: 'CLI',
  desktop: 'Desktop',
  vscode: 'VS Code',
}

/**
 * The editable form state. `startsAt` / `endsAt` hold the raw
 * `<input type="datetime-local">` value (local wall-clock, `''` = unset) and are
 * converted to ISO on the wire by `bodyFromDraft`.
 */
interface Draft {
  title: string
  body: string
  tone: PopMessageTone
  audience: PopMessageAudience
  products: PopMessageProduct[]
  ctaLabel: string
  ctaUrl: string
  imageUrl: string
  priority: number
  active: boolean
  startsAt: string
  endsAt: string
}

const EMPTY_DRAFT: Draft = {
  title: '',
  body: '',
  tone: 'info',
  audience: 'anonymous',
  products: [...PRODUCTS],
  ctaLabel: '',
  ctaUrl: '',
  imageUrl: '',
  priority: 0,
  active: true,
  startsAt: '',
  endsAt: '',
}

/**
 * The request body. The backend's global ValidationPipe runs with
 * `forbidNonWhitelisted: true`, so this must contain EXACTLY these keys —
 * `recipientUserIds` is added only for the `selected` audience.
 */
function bodyFromDraft(d: Draft, recipientIds: number[]) {
  const body: Record<string, unknown> = {
    title: d.title.trim() || null,
    body: d.body,
    tone: d.tone,
    audience: d.audience,
    products: PRODUCTS.filter((p) => d.products.includes(p)),
    ctaLabel: d.ctaLabel.trim() || null,
    ctaUrl: d.ctaUrl.trim() || null,
    imageUrl: d.imageUrl.trim() || null,
    priority: Math.round(Number(d.priority) || 0),
    active: d.active,
    startsAt: d.startsAt ? new Date(d.startsAt).toISOString() : null,
    endsAt: d.endsAt ? new Date(d.endsAt).toISOString() : null,
  }
  if (d.audience === 'selected') body.recipientUserIds = recipientIds
  return body
}

/**
 * Client-side mirror of the server's cross-field rules, so an operator gets a
 * readable message instead of a silent 400 from the ValidationPipe.
 */
function validateDraft(d: Draft, recipientIds: number[]): string | null {
  if (!d.body.trim()) return 'Body is required.'
  if (d.body.length > 4000) return 'Body must be 4000 characters or fewer.'
  if (d.title.length > 200) return 'Title must be 200 characters or fewer.'
  if (d.products.length === 0) return 'Select at least one target product.'

  const label = d.ctaLabel.trim()
  const url = d.ctaUrl.trim()
  if (!!label !== !!url) return 'CTA label and CTA URL must be provided together.'

  if (d.audience === 'selected' && recipientIds.length === 0) {
    return 'Pick at least one recipient for the selected audience.'
  }

  if (d.startsAt && Number.isNaN(new Date(d.startsAt).getTime())) {
    return 'Start time is not a valid date.'
  }
  if (d.endsAt && Number.isNaN(new Date(d.endsAt).getTime())) {
    return 'End time is not a valid date.'
  }
  if (d.startsAt && d.endsAt && new Date(d.endsAt) <= new Date(d.startsAt)) {
    return 'End time must be after the start time.'
  }
  return null
}

function asTone(value: string): PopMessageTone {
  return (TONES as readonly string[]).includes(value) ? (value as PopMessageTone) : 'info'
}

function asAudience(value: string): PopMessageAudience {
  return (AUDIENCES as readonly string[]).includes(value)
    ? (value as PopMessageAudience)
    : 'anonymous'
}

/** ISO string → local `datetime-local` value (`YYYY-MM-DDTHH:mm`). */
function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function asProducts(value: readonly string[] | undefined): PopMessageProduct[] {
  if (!Array.isArray(value) || value.length === 0) return [...PRODUCTS]
  const valid = PRODUCTS.filter((p) => value.includes(p))
  return valid.length > 0 ? valid : [...PRODUCTS]
}

function draftFromRow(r: PopMessageRow): Draft {
  return {
    title: r.title ?? '',
    body: r.body,
    tone: asTone(r.tone),
    audience: asAudience(r.audience),
    products: asProducts(r.products),
    ctaLabel: r.ctaLabel ?? '',
    ctaUrl: r.ctaUrl ?? '',
    imageUrl: r.imageUrl ?? '',
    priority: r.priority,
    active: r.active,
    startsAt: toLocalInput(r.startsAt),
    endsAt: toLocalInput(r.endsAt),
  }
}

/**
 * The detail endpoint returns recipients as `{ userId, email, displayName }`,
 * while the local picker stores `AdminUser`. The extra fields are never read
 * from a prefilled entry, so neutral placeholders are enough.
 */
function recipientAsUser(r: PopMessageRecipient): AdminUser {
  return {
    id: r.userId,
    email: r.email,
    displayName: r.displayName,
    role: 'user',
    status: 'unknown',
    createdAt: '',
    lastActiveAt: null,
  }
}

/** Status derived from `active` plus the schedule window. */
function statusOf(r: PopMessageRow): { label: string; tone: BadgeTone } {
  const now = Date.now()
  if (r.startsAt && new Date(r.startsAt).getTime() > now) return { label: 'Scheduled', tone: 'info' }
  if (r.endsAt && new Date(r.endsAt).getTime() < now) return { label: 'Ended', tone: 'default' }
  if (!r.active) return { label: 'Paused', tone: 'warn' }
  return { label: 'Live', tone: 'active' }
}

function audienceLabel(r: PopMessageRow): string {
  if (r.audience === 'authenticated') return 'All signed-in'
  if (r.audience === 'selected') return `Selected (${r.recipientCount})`
  return 'Anonymous'
}

function headline(r: PopMessageRow): string {
  return r.title?.trim() || excerpt(r.body, 80)
}

function excerpt(body: string, max = 140): string {
  const flat = body.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

/**
 * Debounced admin-user search with multi-select.
 *
 * Selections live in the caller's `Map<number, AdminUser>` rather than in this
 * component, so they survive further searches (and a search that returns the
 * same user again renders its checkbox as already checked).
 */
function RecipientPicker({
  apiFetch,
  picked,
  onToggle,
  onRemove,
}: {
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  picked: Map<number, AdminUser>
  onToggle: (u: AdminUser) => void
  onRemove: (id: number) => void
}) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<AdminUser[]>([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    const term = q.trim()
    if (!term) {
      setResults([])
      setSearching(false)
      return
    }
    let cancelled = false
    setSearching(true)
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const res = await apiFetch(
            `/admin/users?search=${encodeURIComponent(term)}&page=1&pageSize=10`,
          )
          if (!res.ok) {
            if (!cancelled) setResults([])
            return
          }
          const data = (await res.json()) as UserList
          if (!cancelled) setResults(data.items ?? [])
        } catch {
          if (!cancelled) setResults([])
        } finally {
          if (!cancelled) setSearching(false)
        }
      })()
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [q, apiFetch])

  const selected = [...picked.values()]

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="admin-field-label m-0">Recipients</span>
        <span className="text-[11px] font-mono text-slate-500">{picked.size} selected</span>
      </div>

      {selected.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {selected.map((u) => (
            <span
              key={u.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono text-slate-200"
            >
              <span className="truncate max-w-[220px]">{u.email ?? `#${u.id}`}</span>
              <button
                type="button"
                className="text-slate-500 hover:text-rose-300 transition-colors"
                title="Remove recipient"
                onClick={() => onRemove(u.id)}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--muted)]">
          <Search size={14} />
        </div>
        <input
          className="admin-input w-full pl-9 pr-9 text-xs"
          placeholder="Search users by email or name…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {searching && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--muted)]">
            <Loader2 size={13} className="animate-spin" />
          </div>
        )}
      </div>

      {q.trim() && !searching && results.length === 0 && (
        <p className="m-0 text-[11px] font-mono text-slate-500">No matching users.</p>
      )}

      {results.length > 0 && (
        <div className="rounded-lg border border-white/10 bg-[rgba(3,5,7,0.4)] max-h-64 overflow-auto divide-y divide-[var(--border)]">
          {results.map((u) => (
            <label
              key={u.id}
              className="flex items-center gap-2.5 px-3 py-2 hover:bg-white/5 transition-colors cursor-pointer"
            >
              <input
                type="checkbox"
                className="cursor-pointer"
                checked={picked.has(u.id)}
                onChange={() => onToggle(u)}
              />
              <span className="min-w-0">
                <span className="block text-xs font-mono text-slate-200 truncate">
                  {u.email ?? `#${u.id}`}
                </span>
                <span className="block text-[11px] text-slate-500 truncate">
                  {u.displayName ?? `User #${u.id}`}
                </span>
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

export default function PopMessagesPage() {
  const { apiFetch, token, can } = useAdmin()
  const canEditPopMessages = can('pop_messages.edit')

  const [rows, setRows] = useState<PopMessageRow[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [audience, setAudience] = useState<'all' | PopMessageAudience>('all')
  const [productFilter, setProductFilter] = useState<'all' | PopMessageProduct>('all')
  const [activeFilter, setActiveFilter] = useState<'all' | 'true' | 'false'>('all')

  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [picked, setPicked] = useState<Map<number, AdminUser>>(new Map())
  const [saving, setSaving] = useState(false)

  const [loaded, setLoaded] = useState(false)
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [rowBusy, setRowBusy] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<PopMessageRow | null>(null)

  const formRef = useRef<HTMLDivElement>(null)

  const flash = useCallback((key: string, text: string) => {
    setMsg((m) => ({ ...m, [key]: text }))
  }, [])

  const load = useCallback(async () => {
    const qs = new URLSearchParams()
    qs.set('page', String(page))
    qs.set('pageSize', String(PAGE_SIZE))
    if (query) qs.set('search', query)
    if (audience !== 'all') qs.set('audience', audience)
    if (productFilter !== 'all') qs.set('product', productFilter)
    if (activeFilter !== 'all') qs.set('active', activeFilter)

    const res = await apiFetch(`/admin/pop-messages?${qs.toString()}`)
    if (res.ok) {
      const data = (await res.json()) as PopMessageList
      setRows(data.items)
      setTotal(data.total)
    } else {
      flash('list', `Error: ${await errorText(res)}`)
    }
    setLoaded(true)
  }, [apiFetch, page, query, audience, productFilter, activeFilter, flash])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  const resetForm = useCallback(() => {
    setDraft(EMPTY_DRAFT)
    setEditingId(null)
    setPicked(new Map())
  }, [])

  const toggleRecipient = useCallback((u: AdminUser) => {
    setPicked((prev) => {
      const next = new Map(prev)
      if (next.has(u.id)) next.delete(u.id)
      else next.set(u.id, u)
      return next
    })
  }, [])

  const removeRecipient = useCallback((id: number) => {
    setPicked((prev) => {
      const next = new Map(prev)
      next.delete(id)
      return next
    })
  }, [])

  function patchDraft(patch: Partial<Draft>) {
    setDraft((d) => ({ ...d, ...patch }))
  }

  async function save() {
    const ids = [...picked.keys()]
    const problem = validateDraft(draft, ids)
    if (problem) {
      flash('form', `Error: ${problem}`)
      return
    }

    const editing = editingId
    setSaving(true)
    flash('form', '')
    try {
      const res = await apiFetch(
        editing === null ? '/admin/pop-messages' : `/admin/pop-messages/${editing}`,
        {
          method: editing === null ? 'POST' : 'PATCH',
          body: JSON.stringify(bodyFromDraft(draft, ids)),
        },
      )
      if (!res.ok) {
        flash('form', `Error: ${await errorText(res)}`)
        return
      }
      await load()
      resetForm()
      flash('form', editing === null ? 'Message created.' : 'Message updated.')
    } finally {
      setSaving(false)
    }
  }

  async function edit(r: PopMessageRow) {
    flash('form', '')
    setRowBusy(r.id)
    try {
      const res = await apiFetch(`/admin/pop-messages/${r.id}`)
      if (!res.ok) {
        flash('form', `Error: ${await errorText(res)}`)
        return
      }
      const detail = (await res.json()) as PopMessageDetail
      setDraft(draftFromRow(detail))
      setPicked(new Map(detail.recipients.map((x) => recipientAsUser(x)).map((u) => [u.id, u])))
      setEditingId(detail.id)
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } finally {
      setRowBusy(null)
    }
  }

  async function toggleActive(r: PopMessageRow) {
    setRowBusy(r.id)
    flash(`row:${r.id}`, '')
    try {
      const res = await apiFetch(`/admin/pop-messages/${r.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !r.active }),
      })
      if (!res.ok) {
        flash(`row:${r.id}`, `Error: ${await errorText(res)}`)
        return
      }
      await load()
    } finally {
      setRowBusy(null)
    }
  }

  async function remove(r: PopMessageRow) {
    setConfirmDelete(null)
    setRowBusy(r.id)
    flash(`row:${r.id}`, '')
    try {
      const res = await apiFetch(`/admin/pop-messages/${r.id}`, { method: 'DELETE' })
      if (!res.ok) {
        flash(`row:${r.id}`, `Error: ${await errorText(res)}`)
        return
      }
      if (editingId === r.id) resetForm()
      // Deleting the last row on a page beyond the first would otherwise leave
      // an empty table under an "All states" filter that has plenty of rows —
      // step back one page so the list keeps showing real data.
      if (rows.length === 1 && page > 1) {
        setPage(page - 1)
      } else {
        await load()
      }
    } finally {
      setRowBusy(null)
    }
  }

  if (!loaded) return <CardSkeleton rows={6} />

  const editing = editingId !== null

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Pop Messages"
        subtitle="Announcements delivered across rayucode.com, CLI, Desktop app, and VS Code extension. Target all products or choose specific surfaces; Desktop, VS Code, and CLI each show a message once until dismissed."
      />

      {/* Create / edit form — one form, keyed by editingId */}
      {canEditPopMessages && (
      <div
        ref={formRef}
        className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-4 shadow-sm scroll-mt-6"
      >
        <div className="flex items-center gap-3 pb-3 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
            <Megaphone className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white font-sans m-0">
              {editing ? `Edit Message #${editingId}` : 'New Pop Message'}
            </h3>
            <p className="text-xs text-slate-400 font-sans mt-0.5 m-0">
              {editing
                ? 'Changes apply the next time a matching visitor loads a page.'
                : 'Compose an announcement and choose who should see it.'}
            </p>
          </div>
          {editing && (
            <button
              type="button"
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
              onClick={() => {
                resetForm()
                flash('form', '')
              }}
            >
              <X size={13} />
              <span>Cancel edit</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="md:col-span-2 lg:col-span-3">
            <Field label="Body (markdown)">
              <textarea
                rows={5}
                className="admin-input w-full text-xs font-mono"
                placeholder="What do you want to announce? Markdown is supported."
                value={draft.body}
                onChange={(e) => patchDraft({ body: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Title (optional)">
            <input
              className="admin-input w-full text-xs"
              placeholder="Heads up"
              maxLength={200}
              value={draft.title}
              onChange={(e) => patchDraft({ title: e.target.value })}
            />
          </Field>

          <Field label="Tone">
            <select
              className="admin-select w-full text-xs font-mono"
              value={draft.tone}
              onChange={(e) => patchDraft({ tone: asTone(e.target.value) })}
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Audience">
            <select
              className="admin-select w-full text-xs font-mono"
              value={draft.audience}
              onChange={(e) => patchDraft({ audience: asAudience(e.target.value) })}
            >
              {AUDIENCES.map((a) => (
                <option key={a} value={a}>
                  {AUDIENCE_LABELS[a]}
                </option>
              ))}
            </select>
          </Field>

          <div className="md:col-span-2 lg:col-span-3">
            <Field label="Target Products">
              <div className="flex items-center gap-2 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() => patchDraft({ products: [...PRODUCTS] })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                    draft.products.length === PRODUCTS.length
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-slate-200'
                  }`}
                >
                  All products
                </button>
                {PRODUCTS.map((p) => {
                  const checked = draft.products.includes(p)
                  return (
                    <label
                      key={p}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer transition-colors ${
                        checked
                          ? 'bg-emerald-500/10 text-slate-100 border-emerald-500/35'
                          : 'bg-white/[0.03] text-slate-400 border-white/10 hover:bg-white/[0.06]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? draft.products.filter((item) => item !== p)
                            : PRODUCTS.filter((item) => draft.products.includes(item) || item === p)
                          patchDraft({ products: next })
                        }}
                      />
                      <span>{PRODUCT_LABELS[p]}</span>
                    </label>
                  )
                })}
              </div>
            </Field>
          </div>

          {draft.audience === 'selected' && (
            <div className="md:col-span-2 lg:col-span-3">
              <RecipientPicker
                apiFetch={apiFetch}
                picked={picked}
                onToggle={toggleRecipient}
                onRemove={removeRecipient}
              />
            </div>
          )}

          <Field label="CTA Label (optional)">
            <input
              className="admin-input w-full text-xs"
              placeholder="Read the changelog"
              maxLength={60}
              value={draft.ctaLabel}
              onChange={(e) => patchDraft({ ctaLabel: e.target.value })}
            />
          </Field>

          <Field label="CTA URL (optional)">
            <input
              className="admin-input w-full text-xs font-mono"
              placeholder="/changelog or https://…"
              maxLength={2048}
              value={draft.ctaUrl}
              onChange={(e) => patchDraft({ ctaUrl: e.target.value })}
            />
          </Field>

          <Field label="Image URL (optional)">
            <input
              className="admin-input w-full text-xs font-mono"
              placeholder="https://…"
              maxLength={2048}
              value={draft.imageUrl}
              onChange={(e) => patchDraft({ imageUrl: e.target.value })}
            />
          </Field>

          <Field label="Priority (higher shows first)">
            <input
              type="number"
              className="admin-input w-full font-mono text-xs"
              value={draft.priority}
              onChange={(e) => patchDraft({ priority: Math.round(Number(e.target.value) || 0) })}
            />
          </Field>

          <Field label="Starts At (optional)">
            <input
              type="datetime-local"
              className="admin-input w-full font-mono text-xs"
              value={draft.startsAt}
              onChange={(e) => patchDraft({ startsAt: e.target.value })}
            />
          </Field>

          <Field label="Ends At (optional)">
            <input
              type="datetime-local"
              className="admin-input w-full font-mono text-xs"
              value={draft.endsAt}
              onChange={(e) => patchDraft({ endsAt: e.target.value })}
            />
          </Field>

          <Field label="Active State">
            <label className="flex items-center gap-2.5 cursor-pointer h-10 text-xs font-mono text-slate-200">
              <input
                type="checkbox"
                className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                checked={draft.active}
                onChange={(e) => patchDraft({ active: e.target.checked })}
              />
              <span>{draft.active ? 'Eligible to be shown' : 'Paused'}</span>
            </label>
          </Field>
        </div>

        <div className="flex items-center gap-3 pt-2 flex-wrap">
          <button
            className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
            disabled={saving || !draft.body.trim() || draft.products.length === 0}
            onClick={save}
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>
              {editing
                ? saving
                  ? 'Saving…'
                  : 'Save Changes'
                : saving
                  ? 'Creating…'
                  : 'Create Message'}
            </span>
          </button>
          {msg.form && (
            <span
              className={`text-xs font-mono px-2 py-0.5 rounded border ${
                msg.form.startsWith('Error')
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {msg.form}
            </span>
          )}
        </div>
      </div>
      )}

      {/* Filters */}
      <div className="card p-5 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg2)] shadow-sm">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--muted)]">
              <Search size={15} />
            </div>
            <input
              className="admin-input w-full pl-9 pr-8 py-2 text-sm"
              placeholder="Search messages by title or body…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setPage(1)
                  setQuery(search)
                }
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setQuery('')
                  setPage(1)
                }}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--muted)] hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold"
            onClick={() => {
              setPage(1)
              setQuery(search)
            }}
          >
            <Search size={13} />
            <span>Search</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--border)]">
          <Field label="Audience Filter">
            <select
              className="admin-select w-full text-xs font-mono"
              value={audience}
              onChange={(e) => {
                setPage(1)
                setAudience(e.target.value as 'all' | PopMessageAudience)
              }}
            >
              <option value="all">All audiences</option>
              {AUDIENCES.map((a) => (
                <option key={a} value={a}>
                  {AUDIENCE_LABELS[a]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Product Filter">
            <select
              className="admin-select w-full text-xs font-mono"
              value={productFilter}
              onChange={(e) => {
                setPage(1)
                setProductFilter(e.target.value as 'all' | PopMessageProduct)
              }}
            >
              <option value="all">All products</option>
              {PRODUCTS.map((p) => (
                <option key={p} value={p}>
                  {PRODUCT_LABELS[p]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="State Filter">
            <select
              className="admin-select w-full text-xs font-mono"
              value={activeFilter}
              onChange={(e) => {
                setPage(1)
                setActiveFilter(e.target.value as 'all' | 'true' | 'false')
              }}
            >
              <option value="all">All states</option>
              <option value="true">Active</option>
              <option value="false">Paused</option>
            </select>
          </Field>
        </div>
      </div>

      {/* List */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h3 className="text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
            Messages ({total})
          </h3>
          {msg.list && (
            <span className="text-xs font-mono px-2 py-0.5 rounded border bg-rose-500/10 text-rose-400 border-rose-500/20">
              {msg.list}
            </span>
          )}
        </div>

        {rows.length === 0 ? (
          <EmptyState>
            <p className="m-0 text-xs font-mono text-slate-400">
              No pop messages match the current filters. Create one above to announce something.
            </p>
          </EmptyState>
        ) : (
          <TableScroll>
            <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[rgba(3,5,7,0.4)] shadow-sm">
              <table className="w-full text-left border-collapse text-sm m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-white/[0.03]">
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                      Message
                    </th>
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                      Audience
                    </th>
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                      Status
                    </th>
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                      Priority
                    </th>
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                      Updated
                    </th>
                    {canEditPopMessages && (
                      <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider text-right">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {rows.map((r) => {
                    const st = statusOf(r)
                    const busy = rowBusy === r.id
                    const rowMsg = msg[`row:${r.id}`]
                    return (
                      <tr key={r.id} className="hover:bg-white/[0.03] transition-colors group align-top">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-white font-sans truncate max-w-[280px]">
                              {headline(r)}
                            </span>
                            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400">
                              {r.tone}
                            </span>
                          </div>
                          {r.title?.trim() && (
                            <div className="text-[11px] text-slate-500 font-mono truncate max-w-[320px] mt-0.5">
                              {excerpt(r.body)}
                            </div>
                          )}
                          {rowMsg && (
                            <div
                              className={`mt-1 text-[11px] font-mono ${
                                rowMsg.startsWith('Error') ? 'text-rose-400' : 'text-emerald-400'
                              }`}
                            >
                              {rowMsg}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <Badge tone={r.audience === 'selected' ? 'info' : 'default'}>
                            {audienceLabel(r)}
                          </Badge>
                          <div className="flex items-center gap-1 flex-wrap mt-1.5">
                            {asProducts(r.products).length === PRODUCTS.length ? (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                                All products
                              </span>
                            ) : (
                              asProducts(r.products).map((p) => (
                                <span
                                  key={p}
                                  className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300"
                                >
                                  {PRODUCT_LABELS[p]}
                                </span>
                              ))
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono mt-1">#{r.id}</div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge tone={st.tone} dot={st.label === 'Live'}>
                            {st.label}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-white">{r.priority}</td>
                        <td className="py-3 px-4 font-mono text-xs text-[var(--muted)]">
                          {fmtDateTime(r.updatedAt)}
                        </td>
                        {canEditPopMessages && (
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono text-[var(--text)] bg-white/5 hover:bg-white/10 hover:text-[var(--green)] border border-[var(--border)] transition-colors disabled:opacity-40"
                                disabled={busy}
                                onClick={() => edit(r)}
                                title="Edit message"
                              >
                                <Pencil size={12} />
                                <span>Edit</span>
                              </button>
                              <button
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono border transition-colors disabled:opacity-40 ${
                                  r.active
                                    ? 'bg-amber-500/10 text-amber-300 border-amber-500/20 hover:bg-amber-500/20'
                                    : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20 hover:bg-emerald-500/20'
                                }`}
                                disabled={busy}
                                onClick={() => toggleActive(r)}
                              >
                                {r.active ? <Pause size={12} /> : <Play size={12} />}
                                <span>{r.active ? 'Pause' : 'Activate'}</span>
                              </button>
                              <button
                                className="p-1.5 rounded-lg text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-colors disabled:opacity-40"
                                disabled={busy}
                                onClick={() => setConfirmDelete(r)}
                                title="Delete message"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </TableScroll>
        )}

        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPage={setPage} />
      </div>

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Pop Message?"
        message={`Permanently remove "${confirmDelete ? headline(confirmDelete) : ''}". It will stop appearing for every audience immediately.`}
        confirmLabel="Delete Message"
        tone="danger"
        onConfirm={() => confirmDelete && remove(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
