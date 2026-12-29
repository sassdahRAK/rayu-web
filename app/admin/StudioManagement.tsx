'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useAdmin } from './AdminProvider'
import {
  Badge,
  EmptyState,
  Field,
  Panel,
  SectionHeader,
  StatCard,
  StatGrid,
  Tabs,
  type BadgeTone,
} from '@/components/admin/ui'
import { AlertTriangle, Loader2, RefreshCw, ShieldCheck, X } from 'lucide-react'

type Area = 'overview' | 'connections' | 'projects' | 'deployments' | 'providers'
type Metadata = { id: string | number; userId: number; kind?: string; provider?: string; status?: string; name?: string; model?: string; url?: string; updatedAt?: string; createdAt?: string; failureCode?: string }
type Configuration = { clientId?: string; hasClientSecret?: boolean; redirectUri?: string; slug?: string; scopes?: string[]; allowedHosts?: string[] }
type Provider = { kind: string; name: string; enabled: boolean; ready: boolean; category: string; configuration: Configuration | null }

function stateTone(status?: string): BadgeTone {
  if (!status) return 'default'
  if (status === 'connected' || status === 'ready') return 'active'
  if (status === 'expired' || status === 'error' || status === 'cancelled') return 'danger'
  if (status === 'creating' || status === 'processing') return 'info'
  return 'default'
}

export function StudioManagement({ userId }: { userId?: string }) {
  const { apiFetch, can } = useAdmin()
  const canManageStudio = can('studio.manage')
  const canManageSecrets = can('studio.secrets.manage')
  const [area, setArea] = useState<Area>('overview')
  const [owner, setOwner] = useState(userId ?? '')
  const [provider, setProvider] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [items, setItems] = useState<Metadata[]>([])
  const [providers, setProviders] = useState<Provider[]>([])
  const [overview, setOverview] = useState<Record<string, number>>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState<Provider | null>(null)
  const [saving, setSaving] = useState(false)
  const [pendingRemove, setPendingRemove] = useState<Metadata | null>(null)
  const [removeReason, setRemoveReason] = useState('')
  const [removeError, setRemoveError] = useState('')
  const [removing, setRemoving] = useState(false)
  const removeInputRef = useRef<HTMLInputElement>(null)
  const requestGeneration = useRef(0)

  const load = useCallback(async () => {
    const generation = ++requestGeneration.current
    setLoading(true); setError('')
    try {
      const query = new URLSearchParams({ page: String(page), pageSize: '25' })
      if (owner) query.set('userId', owner)
      if (provider && area !== 'overview') query.set('provider', provider)
      if (status && ['connections', 'deployments'].includes(area)) query.set('status', status)
      const response = await apiFetch(`/admin/studio/${area}?${query}`)
      if (!response.ok) throw new Error(`Studio request failed (${response.status})`)
      const data = await response.json()
      if (generation !== requestGeneration.current) return
      if (area === 'overview') setOverview(data)
      else if (area === 'providers') setProviders(data)
      else { setItems(data.items); setTotal(data.total) }
    } catch (cause) { if (generation === requestGeneration.current) setError(cause instanceof Error ? cause.message : 'Could not load Studio metadata.') }
    finally { if (generation === requestGeneration.current) setLoading(false) }
  }, [apiFetch, area, owner, provider, status, page])

  useEffect(() => { void load() }, [load])

  // Audited removal dialog: focus the reason field, Escape closes when idle.
  useEffect(() => {
    if (!pendingRemove) return
    const opener = document.activeElement as HTMLElement | null
    removeInputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !removing) {
        e.preventDefault()
        setPendingRemove(null)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [pendingRemove, removing])

  const describeRemove = (item: Metadata) =>
    area === 'connections'
      ? 'Disconnect this account connection'
      : 'Delete only this internal metadata (not local files or external websites)'

  const openRemove = (item: Metadata) => {
    setRemoveReason('')
    setRemoveError('')
    setPendingRemove(item)
  }

  const confirmRemove = async () => {
    if (!pendingRemove) return
    const reason = removeReason.trim()
    if (reason.length < 3) {
      setRemoveError('Enter an audit reason (at least 3 characters).')
      return
    }
    setRemoving(true)
    setRemoveError('')
    try {
      const response = await apiFetch(`/admin/studio/${area}/${pendingRemove.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      })
      if (!response.ok) throw new Error(`Action failed (${response.status})`)
      setPendingRemove(null)
      setLoading(true)
      try {
        const generation = ++requestGeneration.current
        const query = new URLSearchParams({ page: String(page), pageSize: '25' })
        if (owner) query.set('userId', owner)
        if (provider && area !== 'overview') query.set('provider', provider)
        if (status && ['connections', 'deployments'].includes(area)) query.set('status', status)
        const reload = await apiFetch(`/admin/studio/${area}?${query}`)
        if (!reload.ok) throw new Error(`Studio request failed (${reload.status})`)
        const data = await reload.json()
        if (generation !== requestGeneration.current) return
        if (area === 'providers') setProviders(data)
        else { setItems(data.items); setTotal(data.total) }
      } finally { setLoading(false) }
    } catch (cause) {
      setRemoveError(cause instanceof Error ? cause.message : 'Action failed.')
    } finally {
      setRemoving(false)
    }
  }

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editing) return
    const form = new FormData(event.currentTarget)
    const secret = String(form.get('clientSecret') ?? '').trim()
    const clientId = String(form.get('clientId') ?? '').trim()
    const slug = String(form.get('slug') ?? '').trim()
    const list = (key: string) => String(form.get(key) ?? '').split(/[\s,]+/).filter(Boolean)
    setSaving(true); setError('')
    try {
      const response = await apiFetch(`/admin/studio/providers/${encodeURIComponent(editing.kind)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        enabled: form.get('enabled') === 'on', reason: String(form.get('reason') ?? ''),
        ...(editing.category === 'service' ? { ...(clientId ? { clientId } : {}), ...(clientId || editing.configuration?.clientId ? { redirectUri: String(form.get('redirectUri') ?? '') } : {}), scopes: list('scopes'), ...(editing.kind === 'vercel' && slug ? { slug } : {}) } : {}),
        ...(secret ? { clientSecret: secret } : {}), allowedHosts: list('allowedHosts'),
      }) })
      if (!response.ok) { const data = await response.json(); throw new Error(typeof data.message === 'string' ? data.message : 'Configuration rejected.') }
      setEditing(null); await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Save failed.') }
    finally { setSaving(false) }
  }

  const areas: Area[] = userId ? ['overview', 'connections', 'projects', 'deployments'] : ['overview', 'connections', 'projects', 'deployments', 'providers']

  return (
    <div className="space-y-5 min-w-0">
      <SectionHeader
        title="Studio"
        subtitle="Account connections and metadata only. Private chats and source files remain on user devices."
      />
      <Tabs
        ariaLabel="Studio sections"
        tabs={areas.map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1) }))}
        active={area}
        onChange={(id) => { setArea(id as Area); setPage(1); setEditing(null) }}
      />

      {area !== 'providers' && (
        <div className="au-panel">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            {!userId && (
              <Field label="Owner ID">
                <input
                  aria-label="Owner ID"
                  className="admin-input w-full"
                  type="number"
                  min={1}
                  value={owner}
                  onChange={(event) => { setOwner(event.target.value); setPage(1) }}
                />
              </Field>
            )}
            {area !== 'overview' && (
              <>
                <Field label="Provider">
                  <input
                    aria-label="Provider filter"
                    className="admin-input w-full"
                    value={provider}
                    onChange={(event) => { setProvider(event.target.value); setPage(1) }}
                  />
                </Field>
                {area !== 'projects' && (
                  <Field label="Status">
                    <select
                      aria-label="Status filter"
                      className="admin-select w-full"
                      value={status}
                      onChange={(event) => { setStatus(event.target.value); setPage(1) }}
                    >
                      <option value="">All</option>
                      {['connected', 'expired', 'error', 'creating', 'processing', 'ready', 'cancelled'].map((value) => <option key={value}>{value}</option>)}
                    </select>
                  </Field>
                )}
              </>
            )}
            <div>
              <button
                type="button"
                className="au-btn w-full sm:w-auto"
                onClick={() => void load()}
                disabled={loading}
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <p role="status" className="au-notice">
          <Loader2 size={14} className="animate-spin shrink-0 mt-0.5" aria-hidden="true" />
          <span>Loading…</span>
        </p>
      )}
      {error && (
        <p role="alert" className="au-notice danger break-words">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {area === 'overview' && (
        Object.keys(overview).length === 0 ? (
          <div className="au-panel"><EmptyState>No Studio metadata recorded yet.</EmptyState></div>
        ) : (
          <StatGrid>
            {Object.entries(overview).map(([key, value]) => (
              <StatCard key={key} label={key.replace(/([A-Z])/g, ' $1')} value={value} />
            ))}
          </StatGrid>
        )
      )}

      {['connections', 'projects', 'deployments'].includes(area) && (
        <Panel title={area}>
          {items.length === 0 && !loading ? (
            <EmptyState>No records found.</EmptyState>
          ) : (
            <div className="table-scroll au-stage au-table-wrap rounded-xl border border-white/10">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    {['Owner', 'Provider / Name', 'Status / Model', 'Updated', 'Public URL', ...(canManageStudio ? ['Action'] : [])].map((label) => (
                      <th key={label}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="border-t border-[var(--border)]">
                      <td className="p-3 font-mono text-xs">{item.userId}</td>
                      <td className="p-3">
                        <div className="text-[var(--ink)]">{item.name || item.kind || item.provider || 'Project'}</div>
                        {item.name && item.provider && <small className="block text-[var(--muted)]">{item.provider}</small>}
                      </td>
                      <td className="p-3">
                        {item.status ? (
                          <Badge tone={stateTone(item.status)} dot>{item.status}</Badge>
                        ) : (
                          <span className="text-[var(--muted)]">{item.model || '—'}</span>
                        )}
                        {item.model && item.status && <small className="block text-[var(--muted)] mt-1">{item.model}</small>}
                        {item.failureCode && <small className="block text-[var(--danger)] mt-1">{item.failureCode}</small>}
                      </td>
                      <td className="p-3 font-mono text-xs text-[var(--muted)] whitespace-nowrap">
                        {new Date(item.updatedAt || item.createdAt || '').toLocaleString()}
                      </td>
                      <td className="p-3">
                        {item.url?.startsWith('https://') ? (
                          <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-[var(--action-text)] underline underline-offset-2">
                            Open site
                          </a>
                        ) : '—'}
                      </td>
                      {canManageStudio && (
                        <td className="p-3">
                          <button
                            type="button"
                            className="au-btn au-btn-sm"
                            disabled={loading}
                            onClick={() => openRemove(item)}
                          >
                            {area === 'connections' ? 'Disconnect' : 'Delete metadata'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <nav className="au-pagination" aria-label="Studio pagination">
            <button type="button" className="au-btn au-btn-sm" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span className="au-pagination-info">Page {page} · {total} records</span>
            <button type="button" className="au-btn au-btn-sm" disabled={loading || page * 25 >= total} onClick={() => setPage(page + 1)}>
              Next
            </button>
          </nav>
        </Panel>
      )}

      {area === 'providers' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {providers.length === 0 && !loading && (
            <div className="au-panel sm:col-span-2"><EmptyState>No Studio providers configured.</EmptyState></div>
          )}
          {providers.map((item) => (
            <Panel key={item.kind} title={item.name}>
              <div className="au-row mb-2">
                <Badge tone={item.enabled ? (item.ready ? 'active' : 'warn') : 'default'} dot>
                  {item.enabled ? (item.ready ? 'Ready' : 'OAuth application not configured') : 'Disabled'}
                </Badge>
                <span className="au-mono text-xs text-[var(--muted)]">{item.kind}</span>
              </div>
              {canManageSecrets && (
                <button type="button" className="au-btn au-btn-sm" onClick={() => setEditing(item)}>
                  Configure
                </button>
              )}
            </Panel>
          ))}
        </div>
      )}

      {editing && canManageSecrets && (
        <Panel title={`Configure ${editing.name}`} subtitle="Secrets stay masked; leave the client secret blank to keep the saved value.">
          <form onSubmit={(event) => void save(event)} className="space-y-4">
            <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
              <input name="enabled" type="checkbox" defaultChecked={editing.enabled} />
              <span>Enabled</span>
            </label>
            {editing.category === 'service' && (
              <>
                <Field label="OAuth client ID">
                  <input className="admin-input w-full" name="clientId" defaultValue={editing.configuration?.clientId} autoComplete="off" />
                </Field>
                <Field label={`Client secret (${editing.configuration?.hasClientSecret ? 'saved; leave blank to keep' : 'not saved'})`}>
                  <input className="admin-input w-full" name="clientSecret" type="password" autoComplete="new-password" placeholder="••••••••" />
                </Field>
                <Field label="Approved callback URL">
                  <input className="admin-input w-full" name="redirectUri" type="url" defaultValue={editing.configuration?.redirectUri || `https://studio.rayucode.com/api/studio/oauth/${editing.kind}/callback`} required />
                </Field>
                {editing.kind === 'vercel' && (
                  <Field label="Integration slug">
                    <input className="admin-input w-full" name="slug" defaultValue={editing.configuration?.slug} />
                  </Field>
                )}
                <Field label="Scopes">
                  <input className="admin-input w-full" name="scopes" defaultValue={editing.configuration?.scopes?.join(' ')} />
                </Field>
              </>
            )}
            <Field label="Approved custom HTTPS hostnames">
              <input className="admin-input w-full" name="allowedHosts" defaultValue={editing.configuration?.allowedHosts?.join(', ')} />
            </Field>
            <Field label="Audit reason">
              <input className="admin-input w-full" name="reason" minLength={3} maxLength={500} required placeholder="Why this change is being made" />
            </Field>
            <div className="au-row">
              <button className="au-btn au-btn-primary" type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save configuration'}
              </button>
              <button className="au-btn" type="button" disabled={saving} onClick={() => setEditing(null)}>
                Cancel
              </button>
            </div>
          </form>
        </Panel>
      )}

      {pendingRemove && (
        <div
          className="au-modal-overlay"
          role="presentation"
          onMouseDown={(e) => { if (e.target === e.currentTarget && !removing) setPendingRemove(null) }}
        >
          <div
            className="au-modal-card"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="studio-remove-title"
            aria-describedby="studio-remove-body"
          >
            <div className="au-modal-head">
              <div>
                <h3 id="studio-remove-title" className="au-modal-title">
                  {area === 'connections' ? 'Disconnect connection' : 'Delete metadata'}
                </h3>
                <p className="au-modal-sub">
                  {pendingRemove.name || pendingRemove.kind || pendingRemove.provider || (area === 'connections' ? 'Account connection' : 'Studio metadata')} · owner #{pendingRemove.userId}
                </p>
              </div>
              <button
                type="button"
                className="au-icon-btn"
                onClick={() => setPendingRemove(null)}
                disabled={removing}
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3">
              <p id="studio-remove-body" className="m-0 text-[13px] leading-relaxed text-[var(--body)]">
                {describeRemove(pendingRemove)}? Enter an audit reason to record this action.
              </p>
              {removeError && (
                <p role="alert" className="au-notice danger">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{removeError}</span>
                </p>
              )}
              <Field label="Audit reason">
                <input
                  ref={removeInputRef}
                  className="admin-input w-full"
                  value={removeReason}
                  onChange={(e) => setRemoveReason(e.target.value)}
                  minLength={3}
                  maxLength={500}
                  required
                  placeholder="Why this action is being taken"
                  disabled={removing}
                />
              </Field>
              <p className="m-0 text-xs text-[var(--muted)]">
                <ShieldCheck size={12} className="inline mr-1 align-[-2px]" aria-hidden="true" />
                Recorded in the admin audit trail.
              </p>
            </div>
            <div className="au-modal-foot">
              <button
                type="button"
                className="au-btn"
                onClick={() => setPendingRemove(null)}
                disabled={removing}
              >
                Cancel
              </button>
              <button
                type="button"
                className="au-btn au-btn-danger"
                onClick={() => void confirmRemove()}
                disabled={removing || removeReason.trim().length < 3}
              >
                {removing
                  ? area === 'connections' ? 'Disconnecting…' : 'Deleting…'
                  : area === 'connections' ? 'Disconnect' : 'Delete metadata'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
