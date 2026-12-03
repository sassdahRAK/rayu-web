'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Image as ImageIcon,
  Loader2,
  MessageSquareText,
  Paperclip,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react'
import {
  Badge,
  CardSkeleton,
  EmptyState,
  Pagination,
  SectionHeader,
  StatCard,
  StatGrid,
  TableScroll,
  errorText,
  fmtDateTime,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'

type PromptReviewStatus = 'unreviewed' | 'reviewed' | 'flagged' | 'action_taken'

function reviewStatusLabel(status: PromptReviewStatus | string): string {
  if (status === 'reviewed') return 'Reviewed'
  if (status === 'flagged') return 'Flagged'
  if (status === 'action_taken') return 'Action Taken'
  return 'Unreviewed'
}

function reviewStatusTone(
  status: PromptReviewStatus | string,
): 'default' | 'active' | 'warn' | 'danger' {
  if (status === 'reviewed') return 'active'
  if (status === 'flagged') return 'warn'
  if (status === 'action_taken') return 'danger'
  return 'default'
}

const SAFE_PREVIEW_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
])

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function attachmentKindLabel(kind: string): string {
  if (kind === 'image') return 'Image'
  if (kind === 'document') return 'Document'
  if (kind === 'file') return 'File'
  if (kind === 'audio') return 'Audio'
  if (kind === 'full_transcript') return 'Full Transcript'
  return kind
}

interface PromptLogAttachment {
  id: string
  sha256: string
  kind: string
  filename: string | null
  mimeType: string
  sizeBytes: number
  messageIndex: number
  blockIndex: number
  createdAt: string
}

interface PromptLogListItem {
  id: string
  requestId: string
  sessionId: string | null
  userId: number
  userEmail: string | null
  userEmailSnapshot: string | null
  userDisplayName: string | null
  modelCode: string
  modelLabel: string
  policyId: number | null
  policyVersion: number | null
  organizationId: number | null
  apiKeyId: number | null
  clientProduct: string
  authMethod: string
  endpoint: string
  latestUserPromptPreview: string
  messageCount: number
  promptCharCount: number
  truncated: boolean
  attachmentCount?: number
  clientIp: string | null
  reviewStatus: PromptReviewStatus
  reviewedAt: string | null
  reviewedByEmail: string | null
  reviewNote: string | null
  createdAt: string
}

interface PromptLogListResponse {
  summary: {
    totalLogs: number
    uniqueUsers: number
    unreviewedCount?: number
    flaggedCount?: number
    reviewedCount?: number
    actionTakenCount?: number
    auditedModels: string[]
  }
  page: number
  pageSize: number
  total: number
  items: PromptLogListItem[]
}

interface PromptLogDetail {
  id: string
  requestId: string
  sessionId: string | null
  userId: number
  userEmail: string | null
  userEmailSnapshot: string | null
  userDisplayName: string | null
  userStatus: string | null
  modelCode: string
  modelLabel: string
  policyId: number | null
  policyVersion: number | null
  organizationId: number | null
  apiKeyId: number | null
  clientProduct: string
  authMethod: string
  endpoint: string
  systemPrompt: string | null
  latestUserPrompt: string | null
  messagesJson: unknown
  messageCount: number
  promptCharCount: number
  truncated: boolean
  attachmentCount?: number
  attachments?: PromptLogAttachment[]
  clientIp: string | null
  userAgent: string | null
  reviewStatus: PromptReviewStatus
  reviewedAt: string | null
  reviewedByEmail: string | null
  reviewNote: string | null
  createdAt: string
}

function renderMessageContent(content: unknown): string {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part
        if (part && typeof part === 'object') {
          const obj = part as Record<string, unknown>
          if (obj.stored === true) {
            const label =
              typeof obj.filename === 'string' && obj.filename
                ? obj.filename
                : String(obj.type ?? 'file')
            const mime = String(obj.media_type ?? 'application/octet-stream')
            const size = typeof obj.size_bytes === 'number' ? formatBytes(obj.size_bytes) : '0 B'
            const sha = typeof obj.sha256 === 'string' ? obj.sha256.slice(0, 10) : ''
            return `[Attached ${String(obj.type ?? 'file')}: ${label} · ${mime} · ${size}${sha ? ` · sha256:${sha}` : ''}]`
          }
          if (obj.omitted === true && (obj.type === 'image' || obj.type === 'document')) {
            return `[${obj.type} omitted: ${String(obj.media_type ?? 'unknown')}, ${String(obj.approx_bytes ?? 0)} B]`
          }
          if (typeof obj.text === 'string') return obj.text
          return JSON.stringify(obj, null, 2)
        }
        return String(part)
      })
      .join('\n')
  }
  if (content == null) return ''
  return JSON.stringify(content, null, 2)
}

export default function PromptLogsPage() {
  const { apiFetch, token, can } = useAdmin()
  const canManage = can('model_prompts.manage')

  const [data, setData] = useState<PromptLogListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [flash, setFlash] = useState('')
  const [exporting, setExporting] = useState<'csv' | 'json' | null>(null)

  // Filters (initialized from URL query params when linked from Users or Model Assignments)
  const [userSearch, setUserSearch] = useState(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('userSearch') ?? ''
      : '',
  )
  const [modelCode, setModelCode] = useState(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('modelCode') ?? ''
      : '',
  )
  const [search, setSearch] = useState('')
  const [debouncedFilters, setDebouncedFilters] = useState(() => ({
    userSearch:
      typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('userSearch') ?? '').trim()
        : '',
    modelCode:
      typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('modelCode') ?? '').trim()
        : '',
    search: '',
  }))
  const [clientProduct, setClientProduct] = useState('')
  const [reviewStatus, setReviewStatus] = useState('')
  const [hasAttachments, setHasAttachments] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const loadSeqRef = useRef(0)

  // Detail drawer + triage + R2 attachment previews
  const [detail, setDetail] = useState<PromptLogDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailErr, setDetailErr] = useState('')
  const [showRawJson, setShowRawJson] = useState(false)
  const [copied, setCopied] = useState(false)
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({})
  const [loadingAttId, setLoadingAttId] = useState<string | null>(null)
  const [attErr, setAttErr] = useState('')
  const previewUrlsRef = useRef<Record<string, string>>({})
  const activeDetailIdRef = useRef<string | null>(null)
  const [triageStatus, setTriageStatus] = useState<PromptReviewStatus>('unreviewed')
  const [triageNote, setTriageNote] = useState('')
  const [savingTriage, setSavingTriage] = useState(false)
  const [triageMsg, setTriageMsg] = useState('')
  const [revokeOpen, setRevokeOpen] = useState(false)
  const [revokeReason, setRevokeReason] = useState(
    'Violated assignment model usage policy during prompt audit review.',
  )
  const [revoking, setRevoking] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters({
        userSearch: userSearch.trim(),
        modelCode: modelCode.trim(),
        search: search.trim(),
      })
    }, 250)
    return () => clearTimeout(timer)
  }, [userSearch, modelCode, search])

  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current
    setLoading(true)
    setErr('')
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: '25',
      })
      if (debouncedFilters.userSearch) qs.set('userSearch', debouncedFilters.userSearch)
      if (debouncedFilters.modelCode) qs.set('modelCode', debouncedFilters.modelCode)
      if (debouncedFilters.search) qs.set('search', debouncedFilters.search)
      if (clientProduct) qs.set('clientProduct', clientProduct)
      if (reviewStatus) qs.set('reviewStatus', reviewStatus)
      if (hasAttachments) qs.set('hasAttachments', hasAttachments)
      if (from) qs.set('from', `${from}T00:00:00.000Z`)
      if (to) qs.set('to', `${to}T23:59:59.999Z`)

      const res = await apiFetch(`/admin/prompt-logs?${qs.toString()}`)
      if (seq !== loadSeqRef.current) return
      if (!res.ok) {
        setErr(await errorText(res))
        return
      }
      setData((await res.json()) as PromptLogListResponse)
    } catch (e) {
      if (seq !== loadSeqRef.current) return
      setErr(e instanceof Error ? e.message : 'Failed to load prompt audit logs')
    } finally {
      if (seq === loadSeqRef.current) setLoading(false)
    }
  }, [apiFetch, page, debouncedFilters, clientProduct, reviewStatus, hasAttachments, from, to])

  const revokeAllPreviews = useCallback(() => {
    for (const url of Object.values(previewUrlsRef.current)) {
      URL.revokeObjectURL(url)
    }
    previewUrlsRef.current = {}
    setPreviewUrls({})
  }, [])

  useEffect(() => {
    return () => {
      for (const url of Object.values(previewUrlsRef.current)) {
        URL.revokeObjectURL(url)
      }
    }
  }, [])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  async function inspectPrompt(id: string) {
    activeDetailIdRef.current = id
    revokeAllPreviews()
    setLoadingDetail(true)
    setDetail(null)
    setDetailErr('')
    setAttErr('')
    setShowRawJson(false)
    setTriageMsg('')
    setRevokeOpen(false)
    try {
      const res = await apiFetch(`/admin/prompt-logs/${encodeURIComponent(id)}`)
      if (!res.ok) {
        setDetailErr(await errorText(res))
        return
      }
      const loaded = (await res.json()) as PromptLogDetail
      setDetail(loaded)
      setTriageStatus(loaded.reviewStatus ?? 'unreviewed')
      setTriageNote(loaded.reviewNote ?? '')
    } catch (e) {
      setDetailErr(e instanceof Error ? e.message : 'Failed to load prompt details')
    } finally {
      setLoadingDetail(false)
    }
  }

  async function handleSaveTriage() {
    if (!detail) return
    setSavingTriage(true)
    setDetailErr('')
    setTriageMsg('')
    try {
      const res = await apiFetch(`/admin/prompt-logs/${encodeURIComponent(detail.id)}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          reviewStatus: triageStatus,
          reviewNote: triageNote.trim() || null,
        }),
      })
      if (!res.ok) {
        setDetailErr(await errorText(res))
        return
      }
      const updated = (await res.json()) as PromptLogDetail
      setDetail(updated)
      setTriageStatus(updated.reviewStatus)
      setTriageNote(updated.reviewNote ?? '')
      setTriageMsg('Review status saved and recorded in Admin Audit Trail.')
      await load()
    } catch (e) {
      setDetailErr(e instanceof Error ? e.message : 'Failed to update review status')
    } finally {
      setSavingTriage(false)
    }
  }

  async function handleRevokeAccess() {
    if (!detail) return
    const reason = revokeReason.trim()
    if (reason.length < 3) {
      setDetailErr('Please enter a short reason for revoking access.')
      return
    }
    setRevoking(true)
    setDetailErr('')
    setTriageMsg('')
    try {
      const res = await apiFetch(
        `/admin/prompt-logs/${encodeURIComponent(detail.id)}/revoke-access`,
        {
          method: 'POST',
          body: JSON.stringify({
            reason,
            reviewNote: triageNote.trim() || reason,
          }),
        },
      )
      if (!res.ok) {
        setDetailErr(await errorText(res))
        return
      }
      setRevokeOpen(false)
      setTriageStatus('action_taken')
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              reviewStatus: 'action_taken',
              reviewNote: triageNote.trim() || reason,
              reviewedAt: new Date().toISOString(),
            }
          : prev,
      )
      setTriageMsg(
        `Revoked ${detail.userEmail || `User #${detail.userId}`}'s access to ${detail.modelCode} and notified the user.`,
      )
      setFlash(`Revoked access to ${detail.modelCode} for user #${detail.userId}.`)
      await load()
    } catch (e) {
      setDetailErr(e instanceof Error ? e.message : 'Failed to revoke user model access')
    } finally {
      setRevoking(false)
    }
  }

  async function handleExport(format: 'csv' | 'json') {
    setExporting(format)
    setErr('')
    setFlash('')
    try {
      const qs = new URLSearchParams({ format })
      if (debouncedFilters.userSearch) qs.set('userSearch', debouncedFilters.userSearch)
      if (debouncedFilters.modelCode) qs.set('modelCode', debouncedFilters.modelCode)
      if (debouncedFilters.search) qs.set('search', debouncedFilters.search)
      if (clientProduct) qs.set('clientProduct', clientProduct)
      if (reviewStatus) qs.set('reviewStatus', reviewStatus)
      if (hasAttachments) qs.set('hasAttachments', hasAttachments)
      if (from) qs.set('from', `${from}T00:00:00.000Z`)
      if (to) qs.set('to', `${to}T23:59:59.999Z`)

      const res = await apiFetch(`/admin/prompt-logs/export?${qs.toString()}`)
      if (!res.ok) {
        setErr(await errorText(res))
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `prompt-audit-logs-${new Date().toISOString().slice(0, 10)}.${format}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setFlash(`Exported prompt audit logs (${format.toUpperCase()}). Export recorded in Audit Trail.`)
    } catch (e) {
      setErr(e instanceof Error ? e.message : `Failed to export ${format.toUpperCase()}`)
    } finally {
      setExporting(null)
    }
  }

  async function handleRevealImage(att: PromptLogAttachment) {
    if (!detail) return
    const expectedDetailId = detail.id
    if (previewUrlsRef.current[att.id]) {
      URL.revokeObjectURL(previewUrlsRef.current[att.id])
      const next = { ...previewUrlsRef.current }
      delete next[att.id]
      previewUrlsRef.current = next
      setPreviewUrls(next)
      return
    }
    setLoadingAttId(att.id)
    setAttErr('')
    try {
      const res = await apiFetch(
        `/admin/prompt-logs/${encodeURIComponent(expectedDetailId)}/attachments/${encodeURIComponent(att.id)}`,
      )
      if (activeDetailIdRef.current !== expectedDetailId) return
      if (!res.ok) {
        setAttErr(await errorText(res))
        return
      }
      const blob = await res.blob()
      if (activeDetailIdRef.current !== expectedDetailId) return
      const objectUrl = URL.createObjectURL(blob)
      const next = { ...previewUrlsRef.current, [att.id]: objectUrl }
      previewUrlsRef.current = next
      setPreviewUrls(next)
    } catch (e) {
      if (activeDetailIdRef.current === expectedDetailId) {
        setAttErr(e instanceof Error ? e.message : 'Failed to load image preview')
      }
    } finally {
      if (activeDetailIdRef.current === expectedDetailId) {
        setLoadingAttId(null)
      }
    }
  }

  async function handleDownloadAttachment(att: PromptLogAttachment) {
    if (!detail) return
    const expectedDetailId = detail.id
    setLoadingAttId(att.id)
    setAttErr('')
    try {
      const res = await apiFetch(
        `/admin/prompt-logs/${encodeURIComponent(expectedDetailId)}/attachments/${encodeURIComponent(att.id)}?download=1`,
      )
      if (activeDetailIdRef.current !== expectedDetailId) return
      if (!res.ok) {
        setAttErr(await errorText(res))
        return
      }
      const blob = await res.blob()
      const objectUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = objectUrl
      a.download = att.filename || `${att.kind}-${att.id}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(objectUrl)
    } catch (e) {
      if (activeDetailIdRef.current === expectedDetailId) {
        setAttErr(e instanceof Error ? e.message : 'Failed to download attachment')
      }
    } finally {
      if (activeDetailIdRef.current === expectedDetailId) {
        setLoadingAttId(null)
      }
    }
  }

  function copyPrompt(text: string) {
    if (!navigator.clipboard?.writeText) return
    void navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      })
      .catch(() => {})
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const messageArray = Array.isArray(detail?.messagesJson)
    ? (detail.messagesJson as Array<{ role?: string; content?: unknown }>)
    : []

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Prompt Audit Logs"
        subtitle="Compliance log of user prompts sent to policy-audited assignment models. Every prompt detail inspection is recorded in the Admin Audit Trail."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-ghost text-xs"
              disabled={exporting !== null}
              onClick={() => void handleExport('csv')}
            >
              {exporting === 'csv' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              Export CSV
            </button>
            <button
              type="button"
              className="btn-ghost text-xs"
              disabled={exporting !== null}
              onClick={() => void handleExport('json')}
            >
              {exporting === 'json' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              Export JSON
            </button>
            <button type="button" className="btn-ghost text-xs" onClick={() => void load()}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
        }
      />

      {flash && (
        <div className="p-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{flash}</span>
        </div>
      )}

      <div className="p-3 rounded-lg border border-amber-500/35 bg-amber-500/10 text-xs text-amber-200 flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
        <span>
          <strong>Super Admin Compliance Surface:</strong> Opening, triaging, exporting, or revoking
          from a prompt record automatically appends a meta-audit event to the immutable Audit Trail.
        </span>
      </div>

      <StatGrid>
        <StatCard
          label="Matching Recorded Prompts"
          value={data?.summary.totalLogs ?? '—'}
          icon={<MessageSquareText className="w-4 h-4 text-emerald-400" />}
          tone="green"
        />
        <StatCard
          label="Unreviewed"
          value={data?.summary.unreviewedCount ?? '—'}
          icon={<Eye className="w-4 h-4 text-amber-400" />}
          tone="amber"
        />
        <StatCard
          label="Flagged"
          value={data?.summary.flaggedCount ?? '—'}
          hint={
            data?.summary.actionTakenCount
              ? `${data.summary.actionTakenCount} action taken`
              : undefined
          }
          icon={<Flag className="w-4 h-4 text-rose-400" />}
          tone="rose"
        />
        <StatCard
          label="Unique Users"
          value={data?.summary.uniqueUsers ?? '—'}
          hint={data?.summary.auditedModels.slice(0, 2).join(', ') || 'No models yet'}
          icon={<Users className="w-4 h-4 text-sky-400" />}
          tone="blue"
        />
      </StatGrid>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            className="admin-input w-full pl-8 text-xs"
            placeholder="User email or ID…"
            value={userSearch}
            onChange={(e) => {
              setUserSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <input
          type="text"
          className="admin-input w-full text-xs font-mono"
          placeholder="Model code…"
          value={modelCode}
          onChange={(e) => {
            setModelCode(e.target.value)
            setPage(1)
          }}
        />
        <input
          type="text"
          className="admin-input w-full text-xs"
          placeholder="Keyword in prompt…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
        <select
          className="admin-select w-full text-xs"
          value={clientProduct}
          onChange={(e) => {
            setClientProduct(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All clients</option>
          <option value="cli">cli</option>
          <option value="vscode">vscode</option>
          <option value="desktop">desktop</option>
          <option value="api">api</option>
          <option value="studio">studio</option>
        </select>
        <select
          className="admin-select w-full text-xs"
          aria-label="Review status"
          value={reviewStatus}
          onChange={(e) => {
            setReviewStatus(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All review states</option>
          <option value="unreviewed">Unreviewed</option>
          <option value="flagged">Flagged</option>
          <option value="reviewed">Reviewed</option>
          <option value="action_taken">Action Taken</option>
        </select>
        <select
          className="admin-select w-full text-xs"
          aria-label="Attachments filter"
          value={hasAttachments}
          onChange={(e) => {
            setHasAttachments(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All prompts</option>
          <option value="true">With files</option>
          <option value="false">Text only</option>
        </select>
        <input
          type="date"
          className="admin-input w-full text-xs"
          aria-label="From date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value)
            setPage(1)
          }}
        />
        <input
          type="date"
          className="admin-input w-full text-xs"
          aria-label="To date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value)
            setPage(1)
          }}
        />
      </div>

      {err && (
        <div className="p-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {loading ? (
        <CardSkeleton rows={6} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState>
          <div className="space-y-1.5">
            <div className="text-sm font-semibold text-white">
              No recorded prompts match these filters
            </div>
            <p className="text-xs text-slate-400">
              Prompts are automatically logged here whenever a user sends a request to a hosted model whose active policy enables Prompt Recording.
            </p>
          </div>
        </EmptyState>
      ) : (
        <>
          <TableScroll>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>User</th>
                  <th>Model / Policy</th>
                  <th>Client</th>
                  <th>Review</th>
                  <th>Latest User Prompt</th>
                  <th className="text-right">Inspect</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.id}>
                    <td className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {fmtDateTime(row.createdAt)}
                      <div className="text-[10px] text-slate-500">{row.requestId}</div>
                    </td>
                    <td>
                      <Link
                        href={`/admin/users/${row.userId}`}
                        className="text-slate-100 hover:text-emerald-300 font-medium text-xs"
                      >
                        {row.userEmail || row.userEmailSnapshot || `User #${row.userId}`}
                      </Link>
                      <div className="text-[10px] font-mono text-slate-500">
                        #{row.userId}
                        {row.clientIp ? ` · ${row.clientIp}` : ''}
                      </div>
                    </td>
                    <td>
                      <code className="text-xs text-slate-200">{row.modelCode}</code>
                      <div className="flex items-center gap-1 mt-0.5">
                        {row.policyVersion != null && (
                          <Badge tone="default">v{row.policyVersion}</Badge>
                        )}
                        <span className="text-[10px] font-mono text-slate-500">
                          {row.messageCount} msg{row.messageCount === 1 ? '' : 's'}
                        </span>
                        {(row.attachmentCount ?? 0) > 0 && (
                          <Badge tone="info">
                            <span className="inline-flex items-center gap-1">
                              <Paperclip className="w-2.5 h-2.5" />
                              {row.attachmentCount} file{row.attachmentCount === 1 ? '' : 's'}
                            </span>
                          </Badge>
                        )}
                        {row.truncated && <Badge tone="warn">Truncated</Badge>}
                      </div>
                    </td>
                    <td>
                      <div className="flex flex-col gap-0.5 items-start">
                        <Badge tone="info">{row.clientProduct}</Badge>
                        <span className="text-[10px] font-mono text-slate-500">
                          {row.authMethod}
                        </span>
                      </div>
                    </td>
                    <td>
                      <Badge tone={reviewStatusTone(row.reviewStatus)}>
                        {reviewStatusLabel(row.reviewStatus)}
                      </Badge>
                      {row.reviewedByEmail && (
                        <div className="text-[10px] text-slate-500 truncate max-w-[120px] mt-0.5">
                          {row.reviewedByEmail}
                        </div>
                      )}
                    </td>
                    <td className="max-w-md">
                      <p className="m-0 text-xs text-slate-300 line-clamp-2 break-words">
                        {row.latestUserPromptPreview || (
                          <span className="text-slate-500 italic">(empty user prompt)</span>
                        )}
                      </p>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn-ghost text-xs py-1 px-2.5"
                        onClick={() => void inspectPrompt(row.id)}
                      >
                        <Eye className="w-3.5 h-3.5" /> Read
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
          {totalPages > 1 && (
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
          )}
        </>
      )}

      {/* Prompt Inspector Drawer */}
      {(loadingDetail || detail || detailErr) && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Prompt Audit Inspector"
        >
          <div className="w-full max-w-3xl h-full bg-[#0e1015] border-l border-white/15 flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-rose-400 shrink-0" />
                  <h3 className="m-0 text-sm font-semibold text-white truncate">
                    Recorded Prompt Transcript
                  </h3>
                  {detail?.truncated && <Badge tone="warn">Truncated</Badge>}
                </div>
                {detail && (
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                    {detail.requestId} · {detail.modelCode} · {fmtDateTime(detail.createdAt)}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {detail && (
                  <button
                    type="button"
                    className="btn-ghost text-xs py-1 px-2.5"
                    onClick={() => setShowRawJson((v) => !v)}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    {showRawJson ? 'Formatted' : 'Raw JSON'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    activeDetailIdRef.current = null
                    revokeAllPreviews()
                    setDetail(null)
                    setDetailErr('')
                    setAttErr('')
                    setTriageMsg('')
                    setRevokeOpen(false)
                  }}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-6 space-y-5 flex-1">
              {loadingDetail ? (
                <CardSkeleton rows={5} />
              ) : detailErr ? (
                <div className="p-4 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-300">
                  {detailErr}
                </div>
              ) : detail ? (
                <>
                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500">User</div>
                      <Link
                        href={`/admin/users/${detail.userId}`}
                        className="text-emerald-300 hover:underline font-medium break-all"
                      >
                        {detail.userEmail || detail.userEmailSnapshot || `User #${detail.userId}`}
                      </Link>
                      <div className="text-[10.5px] font-mono text-slate-500">
                        ID #{detail.userId}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500">
                        Model / Policy
                      </div>
                      <div className="font-mono text-slate-100">{detail.modelCode}</div>
                      <div className="text-[10.5px] font-mono text-slate-500">
                        {detail.policyVersion != null
                          ? `Policy v${detail.policyVersion}`
                          : 'No policy version'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500">
                        Client / Auth
                      </div>
                      <div className="font-mono text-slate-200">
                        {detail.clientProduct} · {detail.authMethod}
                      </div>
                      <div className="text-[10.5px] font-mono text-slate-500">
                        {detail.endpoint}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500">
                        Session ID
                      </div>
                      <div className="font-mono text-slate-300 truncate">
                        {detail.sessionId || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500">
                        Client IP
                      </div>
                      <div className="font-mono text-slate-300">{detail.clientIp || '—'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase text-slate-500">
                        Volume
                      </div>
                      <div className="font-mono text-slate-300">
                        {detail.messageCount} msgs · {detail.promptCharCount.toLocaleString()} chars
                      </div>
                    </div>
                  </div>

                  {/* Admin Compliance Triage & Enforcement */}
                  {canManage && (
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-300 font-semibold">
                            Compliance Triage
                          </span>
                          <Badge tone={reviewStatusTone(detail.reviewStatus)}>
                            {reviewStatusLabel(detail.reviewStatus)}
                          </Badge>
                        </div>
                        {detail.reviewedAt && (
                          <span className="text-[10.5px] font-mono text-slate-500">
                            Last triaged {fmtDateTime(detail.reviewedAt)}
                            {detail.reviewedByEmail ? ` by ${detail.reviewedByEmail}` : ''}
                          </span>
                        )}
                      </div>

                      {triageMsg && (
                        <div className="p-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-xs text-emerald-300 flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{triageMsg}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <select
                          className="admin-select text-xs"
                          aria-label="Set review status"
                          value={triageStatus}
                          onChange={(e) => setTriageStatus(e.target.value as PromptReviewStatus)}
                        >
                          <option value="unreviewed">Unreviewed</option>
                          <option value="reviewed">Reviewed (OK)</option>
                          <option value="flagged">Flagged for Escalation</option>
                          <option value="action_taken">Action Taken</option>
                        </select>
                        <input
                          type="text"
                          className="admin-input text-xs sm:col-span-2"
                          placeholder="Internal review note (optional)…"
                          maxLength={1000}
                          value={triageNote}
                          onChange={(e) => setTriageNote(e.target.value)}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          disabled={savingTriage}
                          onClick={() => void handleSaveTriage()}
                          className="btn-primary text-xs py-1.5 px-3"
                        >
                          {savingTriage && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          Save Triage
                        </button>
                        <button
                          type="button"
                          onClick={() => setRevokeOpen((v) => !v)}
                          className="btn-ghost text-xs py-1.5 px-3 border border-rose-500/40 text-rose-300 hover:bg-rose-500/15"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Revoke User&apos;s Model Access
                        </button>
                      </div>

                      {revokeOpen && (
                        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 space-y-2.5">
                          <div className="text-xs font-semibold text-rose-200">
                            Confirm Immediate Access Revocation for {detail.modelCode}
                          </div>
                          <p className="m-0 text-[11.5px] text-rose-200/85">
                            This immediately denies{' '}
                            <strong>{detail.userEmail || `User #${detail.userId}`}</strong> from
                            using <code>{detail.modelCode}</code>, revokes active policy
                            acceptances, marks this log as <em>Action Taken</em>, clears gateway
                            caches, and notifies the user.
                          </p>
                          <input
                            type="text"
                            className="admin-input w-full text-xs"
                            placeholder="Reason shown to user & recorded in audit log…"
                            maxLength={500}
                            value={revokeReason}
                            onChange={(e) => setRevokeReason(e.target.value)}
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={revoking}
                              onClick={() => void handleRevokeAccess()}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                            >
                              {revoking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              Confirm Revoke Access
                            </button>
                            <button
                              type="button"
                              disabled={revoking}
                              onClick={() => setRevokeOpen(false)}
                              className="btn-ghost text-xs py-1.5 px-2.5"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Attached Files & Spillover Snapshots (Private Cloudflare R2) */}
                  {detail.attachments && detail.attachments.length > 0 && (
                    <div className="rounded-xl border border-sky-500/30 bg-sky-500/[0.04] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Paperclip className="w-3.5 h-3.5 text-sky-400" />
                          <span className="text-[11px] font-mono uppercase tracking-wider text-sky-300 font-semibold">
                            Attached Files &amp; Snapshots ({detail.attachments.length})
                          </span>
                        </div>
                        <span className="text-[10.5px] text-slate-400">
                          Encrypted in private R2 · every view/download is audit-logged
                        </span>
                      </div>

                      {attErr && (
                        <div className="p-2.5 rounded-lg border border-rose-500/35 bg-rose-500/10 text-xs text-rose-300 flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{attErr}</span>
                        </div>
                      )}

                      <div className="space-y-2.5">
                        {detail.attachments.map((att) => {
                          const isPreviewableImage = SAFE_PREVIEW_IMAGE_MIMES.has(
                            att.mimeType.toLowerCase(),
                          )
                          const previewUrl = previewUrls[att.id]
                          const isBusy = loadingAttId === att.id
                          return (
                            <div
                              key={att.id}
                              className="rounded-lg border border-white/10 bg-black/30 p-3 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {att.kind === 'image' ? (
                                      <ImageIcon className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                                    ) : (
                                      <FileText className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                                    )}
                                    <span className="text-xs font-medium text-white truncate max-w-xs">
                                      {att.filename || `${attachmentKindLabel(att.kind)} #${att.id}`}
                                    </span>
                                    <Badge tone={att.kind === 'full_transcript' ? 'warn' : 'info'}>
                                      {attachmentKindLabel(att.kind)}
                                    </Badge>
                                  </div>
                                  <div className="text-[10.5px] font-mono text-slate-400">
                                    {att.mimeType} · {formatBytes(att.sizeBytes)} · sha256:{' '}
                                    {att.sha256.slice(0, 12)}…
                                    {att.messageIndex >= 0 ? ` · Turn #${att.messageIndex + 1}` : ''}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {isPreviewableImage && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void handleRevealImage(att)}
                                      className="btn-ghost text-[11px] py-1 px-2.5 border border-amber-500/35 text-amber-200 hover:bg-amber-500/15"
                                    >
                                      {isBusy ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : previewUrl ? (
                                        <EyeOff className="w-3 h-3" />
                                      ) : (
                                        <Eye className="w-3 h-3" />
                                      )}
                                      {previewUrl ? 'Hide' : 'Reveal Preview'}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleDownloadAttachment(att)}
                                    className="btn-ghost text-[11px] py-1 px-2.5"
                                  >
                                    {isBusy && !isPreviewableImage ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Download className="w-3 h-3" />
                                    )}
                                    Download
                                  </button>
                                </div>
                              </div>

                              {isPreviewableImage && !previewUrl && (
                                <div className="rounded-md border border-amber-500/20 bg-amber-500/[0.05] px-3 py-2 text-[11px] text-amber-200/80">
                                  Preview hidden for reviewer safety — click <strong>Reveal Preview</strong> to fetch &amp; inspect this image.
                                </div>
                              )}

                              {previewUrl && (
                                <div className="rounded-lg border border-white/10 bg-black/60 p-2 flex justify-center">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={previewUrl}
                                    alt={att.filename || `Attachment #${att.id}`}
                                    className="max-h-96 max-w-full rounded object-contain"
                                  />
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Highlighted Latest User Prompt */}
                  {detail.latestUserPrompt && (
                    <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/5 p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-300 font-semibold">
                          Latest User Prompt
                        </span>
                        <button
                          type="button"
                          onClick={() => copyPrompt(detail.latestUserPrompt || '')}
                          className="btn-ghost text-[11px] py-0.5 px-2"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="m-0 text-xs text-slate-100 whitespace-pre-wrap break-words font-mono leading-relaxed">
                        {detail.latestUserPrompt}
                      </pre>
                    </div>
                  )}

                  {/* System Prompt */}
                  {detail.systemPrompt && (
                    <details className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                      <summary className="cursor-pointer text-xs font-mono uppercase tracking-wider text-slate-400 hover:text-white">
                        System Prompt ({detail.systemPrompt.length.toLocaleString()} chars)
                      </summary>
                      <pre className="mt-3 mb-0 text-xs text-slate-300 whitespace-pre-wrap break-words font-mono leading-relaxed max-h-72 overflow-y-auto">
                        {detail.systemPrompt}
                      </pre>
                    </details>
                  )}

                  {/* Full Conversation Context */}
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      Conversation Context ({messageArray.length} turn
                      {messageArray.length === 1 ? '' : 's'})
                    </div>
                    {showRawJson ? (
                      <pre className="m-0 p-4 rounded-xl bg-black/50 border border-white/10 text-[11px] text-slate-300 overflow-x-auto font-mono">
                        {JSON.stringify(detail.messagesJson, null, 2)}
                      </pre>
                    ) : (
                      <div className="space-y-2.5">
                        {messageArray.map((msg, idx) => (
                          <div
                            key={idx}
                            className={`rounded-xl border p-3.5 space-y-1.5 ${
                              msg.role === 'user'
                                ? 'border-emerald-500/25 bg-emerald-500/[0.04]'
                                : 'border-white/10 bg-white/[0.02]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <Badge tone={msg.role === 'user' ? 'active' : 'default'}>
                                {msg.role || 'unknown'}
                              </Badge>
                              <span className="text-[10px] font-mono text-slate-500">
                                Turn #{idx + 1}
                              </span>
                            </div>
                            <pre className="m-0 text-xs text-slate-200 whitespace-pre-wrap break-words font-mono leading-relaxed">
                              {renderMessageContent(msg.content)}
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
