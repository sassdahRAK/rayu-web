'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Eye,
  Link2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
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

type RequestStatus = 'all' | 'pending' | 'approved' | 'rejected' | 'cancelled'
type ExpiryPreset = 'permanent' | '7d' | '14d' | '30d' | 'custom'

interface RequestListItem {
  id: number
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'
  userId: number
  userEmail: string | null
  userDisplayName: string | null
  userStatus: string
  modelId: number
  modelCode: string
  modelLabel: string
  policyId: number
  policyTitle: string
  policyVersion: number
  currentPolicyVersion: number
  policyRiskLevel: string
  recordPrompts: boolean
  submittedEmail: string
  emailMatchesAccount: boolean
  identityDocumentUrl: string | null
  hasUploadedIdCard?: boolean
  identityDocFilename?: string | null
  identityDocPurgedAt?: string | null
  identityDocDeleteAfter?: string | null
  purpose: string | null
  acceptedPolicyAt: string
  acknowledgedPromptRecording: boolean
  requesterIp: string | null
  reviewedByEmail: string | null
  reviewedAt: string | null
  reviewNote: string | null
  rejectionReason: string | null
  grantedExpiresAt: string | null
  createdAt: string
}

interface RequestListResponse {
  summary: {
    pending: number
    approved: number
    rejected: number
    cancelled: number
  }
  page: number
  pageSize: number
  total: number
  items: RequestListItem[]
}

interface RequestDetailExtra {
  id: number
  policyContentSha256: string
  policySnapshot: {
    title: string
    summary: string
    content: string
    recordingDisclosure: string | null
    recordPrompts: boolean
  } | null
  identityDocument?: {
    available: boolean
    filename: string | null
    mimeType: string | null
    sizeBytes: number | null
    deleteAfter: string | null
    purgedAt: string | null
    purgeReason: string | null
  } | null
  requesterUserAgent: string | null
}

function resolveExpiry(preset: ExpiryPreset, customLocal: string): string | null {
  if (preset === 'permanent') return null
  if (preset === 'custom') {
    if (!customLocal.trim()) return null
    const d = new Date(customLocal)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  const days = preset === '7d' ? 7 : preset === '14d' ? 14 : 30
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
}

function statusBadge(status: RequestListItem['status']) {
  if (status === 'pending') return <Badge tone="warn">Pending</Badge>
  if (status === 'approved') return <Badge tone="active">Approved</Badge>
  if (status === 'rejected') return <Badge tone="danger">Rejected</Badge>
  return <Badge tone="default">Cancelled</Badge>
}

export default function ModelAccessRequestsPage() {
  const { apiFetch, token, can } = useAdmin()
  const canReview = can('model_access_requests.review')
  const canViewIdDoc = can('models.identity_docs.read')
  const canPurgeIdDoc = can('models.identity_docs.purge')
  const canViewPrompts = can('model_prompts.view')

  const [idPreviewUrl, setIdPreviewUrl] = useState<string | null>(null)
  const [idPreviewMime, setIdPreviewMime] = useState<string | null>(null)
  const [loadingIdDoc, setLoadingIdDoc] = useState(false)
  const [purgingIdDoc, setPurgingIdDoc] = useState(false)
  const [idDocErr, setIdDocErr] = useState('')

  useEffect(() => {
    return () => {
      if (idPreviewUrl) URL.revokeObjectURL(idPreviewUrl)
    }
  }, [idPreviewUrl])

  async function revealIdCard(requestId: number) {
    setIdDocErr('')
    setLoadingIdDoc(true)
    try {
      const res = await apiFetch(`/admin/model-access-requests/${requestId}/id-card`)
      if (!res.ok) {
        setIdDocErr(await errorText(res))
        return
      }
      const blob = await res.blob()
      if (idPreviewUrl) URL.revokeObjectURL(idPreviewUrl)
      setIdPreviewUrl(URL.createObjectURL(blob))
      setIdPreviewMime(res.headers.get('content-type') || blob.type)
    } catch (e) {
      setIdDocErr(e instanceof Error ? e.message : 'Failed to load ID card')
    } finally {
      setLoadingIdDoc(false)
    }
  }

  async function purgeIdCard(requestId: number) {
    setIdDocErr('')
    setPurgingIdDoc(true)
    try {
      const res = await apiFetch(`/admin/model-access-requests/${requestId}/id-card`, {
        method: 'DELETE',
        body: JSON.stringify({ reason: 'Manual System Admin purge after review' }),
      })
      if (!res.ok) {
        setIdDocErr(await errorText(res))
        return
      }
      if (idPreviewUrl) {
        URL.revokeObjectURL(idPreviewUrl)
        setIdPreviewUrl(null)
        setIdPreviewMime(null)
      }
      const updated = (await res.json()) as RequestDetailExtra
      setSelectedDetail(updated)
      setFlash('ID card document permanently purged from R2; review decision and audit log preserved.')
    } catch (e) {
      setIdDocErr(e instanceof Error ? e.message : 'Failed to purge ID card')
    } finally {
      setPurgingIdDoc(false)
    }
  }

  const [data, setData] = useState<RequestListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [flash, setFlash] = useState('')

  const [statusFilter, setStatusFilter] = useState<RequestStatus>('pending')
  const [modelCodeFilter, setModelCodeFilter] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const mc = new URLSearchParams(window.location.search).get('modelCode')?.trim() ?? ''
    if (mc) setModelCodeFilter(mc)
  }, [])

  // Review drawer
  const [selected, setSelected] = useState<RequestListItem | null>(null)
  useEffect(() => {
    if (idPreviewUrl) {
      URL.revokeObjectURL(idPreviewUrl)
      setIdPreviewUrl(null)
      setIdPreviewMime(null)
    }
    setIdDocErr('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id])
  const [selectedDetail, setSelectedDetail] = useState<RequestDetailExtra | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailErr, setDetailErr] = useState('')
  const detailSeqRef = useRef(0)
  const loadSeqRef = useRef(0)
  const [actionMode, setActionMode] = useState<'approve' | 'reject' | null>(null)
  const [expiryPreset, setExpiryPreset] = useState<ExpiryPreset>('permanent')
  const [customExpiry, setCustomExpiry] = useState('')
  const [reviewNote, setReviewNote] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [actionErr, setActionErr] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250)
    return () => clearTimeout(timer)
  }, [search])

  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current
    setLoading(true)
    setErr('')
    try {
      const qs = new URLSearchParams({
        status: statusFilter,
        page: String(page),
        pageSize: '25',
      })
      if (debouncedSearch) qs.set('search', debouncedSearch)
      if (modelCodeFilter) qs.set('modelCode', modelCodeFilter)
      const res = await apiFetch(`/admin/model-access-requests?${qs.toString()}`)
      if (seq !== loadSeqRef.current) return
      if (!res.ok) {
        setErr(await errorText(res))
        return
      }
      setData((await res.json()) as RequestListResponse)
    } catch (e) {
      if (seq !== loadSeqRef.current) return
      setErr(e instanceof Error ? e.message : 'Failed to load access requests')
    } finally {
      if (seq === loadSeqRef.current) setLoading(false)
    }
  }, [apiFetch, statusFilter, page, debouncedSearch, modelCodeFilter])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  function openDrawer(item: RequestListItem) {
    setSelected(item)
    setSelectedDetail(null)
    setDetailErr('')
    setLoadingDetail(true)
    setActionMode(null)
    setExpiryPreset('permanent')
    setCustomExpiry('')
    setReviewNote('')
    setRejectionReason('')
    setActionErr('')

    const seq = ++detailSeqRef.current
    void (async () => {
      try {
        const res = await apiFetch(`/admin/model-access-requests/${item.id}`)
        if (seq !== detailSeqRef.current) return
        if (!res.ok) {
          setDetailErr(await errorText(res))
          return
        }
        setSelectedDetail((await res.json()) as RequestDetailExtra)
      } catch (e) {
        if (seq !== detailSeqRef.current) return
        setDetailErr(e instanceof Error ? e.message : 'Failed to load signed policy snapshot')
      } finally {
        if (seq === detailSeqRef.current) setLoadingDetail(false)
      }
    })()
  }

  async function handleApprove() {
    if (!selected) return
    setSubmitting(true)
    setActionErr('')
    setFlash('')
    try {
      const expiresAt = resolveExpiry(expiryPreset, customExpiry)
      if (expiryPreset === 'custom' && !expiresAt) {
        setActionErr('Please choose a valid future expiration date.')
        return
      }
      const res = await apiFetch(`/admin/model-access-requests/${selected.id}/approve`, {
        method: 'POST',
        body: JSON.stringify({
          expiresAt,
          reviewNote: reviewNote.trim() || null,
        }),
      })
      if (!res.ok) {
        setActionErr(await errorText(res))
        return
      }
      setSelected(null)
      setFlash(
        `Approved request #${selected.id}: granted "${selected.modelCode}" access to ${selected.submittedEmail} and synced gateway cache.`,
      )
      await load()
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : 'Failed to approve request')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleReject() {
    if (!selected) return
    if (rejectionReason.trim().length < 3) {
      setActionErr('Please enter a clear rejection reason for the user (min 3 characters).')
      return
    }
    setSubmitting(true)
    setActionErr('')
    setFlash('')
    try {
      const res = await apiFetch(`/admin/model-access-requests/${selected.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({
          rejectionReason: rejectionReason.trim(),
          reviewNote: reviewNote.trim() || null,
        }),
      })
      if (!res.ok) {
        setActionErr(await errorText(res))
        return
      }
      setSelected(null)
      setFlash(`Rejected request #${selected.id} for ${selected.submittedEmail}.`)
      await load()
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : 'Failed to reject request')
    } finally {
      setSubmitting(false)
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Model Access Requests"
        subtitle="Review encrypted ID verification documents, verified RayuCode account emails, and signed policy agreements for assignment models."
        actions={
          <button type="button" className="btn-ghost text-xs" onClick={() => void load()}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        }
      />

      <StatGrid>
        <StatCard
          label="Pending Review"
          value={data?.summary.pending ?? '—'}
          icon={<Clock className="w-4 h-4 text-amber-400" />}
          tone="amber"
        />
        <StatCard
          label="Approved"
          value={data?.summary.approved ?? '—'}
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          tone="green"
        />
        <StatCard
          label="Rejected"
          value={data?.summary.rejected ?? '—'}
          icon={<XCircle className="w-4 h-4 text-rose-400" />}
          tone="rose"
        />
      </StatGrid>

      {flash && (
        <div className="p-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{flash}</span>
        </div>
      )}
      {err && (
        <div className="p-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['pending', 'approved', 'rejected', 'all'] as RequestStatus[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st)
                setPage(1)
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                statusFilter === st
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-white'
              }`}
            >
              {st}
              {st === 'pending' && data?.summary.pending ? ` (${data.summary.pending})` : ''}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            className="admin-input w-full pl-8 text-xs"
            placeholder="Search email, user ID, model…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
      </div>

      {loading ? (
        <CardSkeleton rows={5} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState>
          <div className="space-y-1.5">
            <div className="text-sm font-semibold text-white">
              No {statusFilter === 'all' ? '' : statusFilter} requests
            </div>
            <p className="text-xs text-slate-400">
              When users submit an access request form for a restricted model, it will appear here for review.
            </p>
          </div>
        </EmptyState>
      ) : (
        <>
          <TableScroll>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Submitted</th>
                  <th>User / RayuCode Email</th>
                  <th>Requested Model</th>
                  <th>Policy &amp; ID Link</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      #{item.id}
                      <div>{fmtDateTime(item.createdAt)}</div>
                    </td>
                    <td>
                      <Link
                        href={`/admin/users/${item.userId}`}
                        className="font-medium text-white hover:text-emerald-300"
                      >
                        {item.userDisplayName || item.userEmail || `User #${item.userId}`}
                      </Link>
                      <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                        <span>{item.submittedEmail}</span>
                        {item.emailMatchesAccount ? (
                          <span className="text-emerald-400" title="Matches signed-in RayuCode email">
                            ✓
                          </span>
                        ) : (
                          <span className="text-rose-400" title="Does not match account email">
                            !
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="font-medium text-slate-100">{item.modelLabel}</div>
                      <code className="text-[11px] text-slate-400">{item.modelCode}</code>
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge tone="default">v{item.policyVersion}</Badge>
                        {item.hasUploadedIdCard ? (
                          <Badge tone="info">ID Card</Badge>
                        ) : item.identityDocumentUrl ? (
                          <Badge tone="info">ID Link</Badge>
                        ) : null}
                      </div>
                      {item.purpose && (
                        <div className="text-[11px] text-slate-500 truncate max-w-[220px] mt-0.5">
                          {item.purpose}
                        </div>
                      )}
                    </td>
                    <td>
                      {statusBadge(item.status)}
                      {item.reviewedByEmail && (
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          by {item.reviewedByEmail}
                        </div>
                      )}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn-ghost text-xs py-1 px-2.5"
                        onClick={() => openDrawer(item)}
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        {item.status === 'pending' && canReview ? 'Review' : 'Inspect'}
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

      {/* Review Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Review access request #${selected.id}`}
        >
          <div className="w-full max-w-xl h-full bg-[#0e1015] border-l border-white/15 flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <h3 className="m-0 text-sm font-semibold text-white">
                  Access Request #{selected.id}
                </h3>
                {statusBadge(selected.status)}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-5 flex-1">
              {/* Requester & Model Info */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-500">User</div>
                  <Link
                    href={`/admin/users/${selected.userId}`}
                    className="text-emerald-300 font-medium hover:underline"
                  >
                    {selected.userDisplayName || selected.userEmail || `User #${selected.userId}`}
                  </Link>
                  <div className="text-[11px] font-mono text-slate-400">
                    ID #{selected.userId} · {selected.userStatus}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-500">Model</div>
                  <div className="text-white font-medium">{selected.modelLabel}</div>
                  <code className="text-[11px] text-slate-400">{selected.modelCode}</code>
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-500">
                    Submitted RayuCode Email
                  </div>
                  <div className="font-mono text-slate-200">{selected.submittedEmail}</div>
                  <div className="text-[10.5px] font-mono">
                    {selected.emailMatchesAccount ? (
                      <span className="text-emerald-400">Verified match with account</span>
                    ) : (
                      <span className="text-rose-400">Mismatch with account email</span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase text-slate-500">
                    Policy Consent
                  </div>
                  <div className="text-slate-200">
                    {selected.policyTitle} (v{selected.policyVersion})
                  </div>
                  <div className="text-[10.5px] font-mono text-slate-400">
                    Signed {fmtDateTime(selected.acceptedPolicyAt)}
                    {selected.acknowledgedPromptRecording ? ' · Recording ACK ✓' : ''}
                  </div>
                </div>
              </div>

              {selected.policyVersion < selected.currentPolicyVersion && (
                <div className="p-3 rounded-lg border border-amber-500/35 bg-amber-500/10 text-xs text-amber-200">
                  Policy has since been bumped to v{selected.currentPolicyVersion}. Approving
                  this request grants access, and the user will automatically be prompted to
                  accept v{selected.currentPolicyVersion} before sending prompts.
                </div>
              )}

              {/* Identity Card Document (Dedicated Private R2 / Legacy Link) */}
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                    <Link2 className="w-4 h-4" />
                    Identity Verification Document
                  </div>
                  {selectedDetail?.identityDocument?.deleteAfter &&
                    !selectedDetail.identityDocument.purgedAt && (
                      <span className="text-[10px] font-mono text-slate-400">
                        Auto-purges {fmtDateTime(selectedDetail.identityDocument.deleteAfter)}
                      </span>
                    )}
                </div>
                {selectedDetail?.identityDocument?.purgedAt ? (
                  <div className="text-xs text-slate-400">
                    Document permanently purged on{' '}
                    {fmtDateTime(selectedDetail.identityDocument.purgedAt)} (
                    {selectedDetail.identityDocument.purgeReason ?? 'retention'}). Review decision
                    and audit trail remain intact.
                  </div>
                ) : selectedDetail?.identityDocument?.available || selected.hasUploadedIdCard ? (
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono text-slate-300">
                      {selectedDetail?.identityDocument?.filename ??
                        selected.identityDocFilename ??
                        'Encrypted ID document'}
                      {selectedDetail?.identityDocument?.sizeBytes
                        ? ` · ${Math.max(1, Math.round(selectedDetail.identityDocument.sizeBytes / 1024))} KB`
                        : ''}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {canViewIdDoc ? (
                        <button
                          type="button"
                          disabled={loadingIdDoc}
                          onClick={() => revealIdCard(selected.id)}
                          className="btn-primary text-xs py-1.5 px-3"
                        >
                          {loadingIdDoc
                            ? 'Decrypting…'
                            : idPreviewUrl
                              ? 'Reload Preview'
                              : 'Preview ID Document (Audited)'}
                        </button>
                      ) : (
                        <span className="text-[11px] text-amber-300">
                          Requires designated System Admin permission (models.identity_docs.read).
                        </span>
                      )}
                      {canPurgeIdDoc && (
                        <button
                          type="button"
                          disabled={purgingIdDoc}
                          onClick={() => purgeIdCard(selected.id)}
                          className="btn-ghost text-xs py-1.5 px-3 text-rose-300 border border-rose-500/30"
                        >
                          {purgingIdDoc ? 'Purging…' : 'Purge ID Card'}
                        </button>
                      )}
                      {canViewPrompts && (
                        <Link
                          href={`/admin/prompt-logs?userSearch=${encodeURIComponent(selected.userEmail || String(selected.userId))}&modelCode=${encodeURIComponent(selected.modelCode)}`}
                          className="btn-ghost text-xs py-1.5 px-3 text-emerald-300 ml-auto"
                        >
                          View User Prompts →
                        </Link>
                      )}
                    </div>
                    {idDocErr && <div className="text-xs text-rose-300">{idDocErr}</div>}
                    {idPreviewUrl && (
                      <div className="rounded-xl border border-white/15 bg-black/70 p-3 space-y-2.5">
                        {idPreviewMime?.startsWith('image/') ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={idPreviewUrl}
                            alt="Uploaded ID verification document"
                            className="max-h-96 w-full rounded-lg object-contain bg-black/40"
                          />
                        ) : idPreviewMime === 'application/pdf' ? (
                          <iframe
                            src={idPreviewUrl}
                            title="Uploaded ID verification PDF"
                            className="w-full h-96 rounded-lg border border-white/15 bg-white"
                          />
                        ) : (
                          <div className="text-xs text-slate-300 font-mono">
                            Decrypted file ready ({idPreviewMime || 'binary'}).
                          </div>
                        )}
                        <div className="flex items-center justify-end gap-2 pt-1">
                          <a
                            href={idPreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-ghost text-xs py-1 px-2.5 text-sky-300"
                          >
                            Open Full Size <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={idPreviewUrl}
                            download={
                              selectedDetail?.identityDocument?.filename ??
                              selected.identityDocFilename ??
                              `id-card-${selected.id}`
                            }
                            className="btn-ghost text-xs py-1 px-2.5 text-emerald-300"
                          >
                            Download
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                ) : selected.identityDocumentUrl ? (
                  <>
                    <div className="text-[11px] font-mono break-all text-slate-200 bg-black/40 p-2.5 rounded-lg border border-white/10">
                      {selected.identityDocumentUrl}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">
                        Legacy external HTTPS link. Verify domain before opening.
                      </span>
                      {selected.identityDocumentUrl.startsWith('https://') ? (
                        <a
                          href={selected.identityDocumentUrl}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="btn-ghost text-xs py-1 px-2.5 text-sky-300 shrink-0"
                        >
                          Open Link <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-[11px] font-mono text-rose-300">
                          Invalid non-HTTPS link
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-slate-400">
                    No ID document submitted (not required for this model).
                  </div>
                )}
              </div>

              {/* Frozen Signed Policy Snapshot */}
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[10px] font-mono uppercase text-slate-500">
                    Signed Policy Snapshot (v{selected.policyVersion})
                  </div>
                  {selectedDetail?.policyContentSha256 && (
                    <span className="text-[10px] font-mono text-slate-500">
                      SHA-256: {selectedDetail.policyContentSha256.slice(0, 12)}…
                    </span>
                  )}
                </div>
                {loadingDetail ? (
                  <div className="text-xs text-slate-400">Loading frozen policy wording…</div>
                ) : detailErr ? (
                  <div className="text-xs text-rose-300">{detailErr}</div>
                ) : selectedDetail?.policySnapshot ? (
                  <div className="space-y-2 text-xs">
                    <div className="font-semibold text-white">
                      {selectedDetail.policySnapshot.title}
                    </div>
                    <p className="m-0 text-slate-300">{selectedDetail.policySnapshot.summary}</p>
                    <pre className="m-0 max-h-40 overflow-y-auto rounded-lg border border-white/10 bg-black/40 p-2.5 font-mono text-[11px] text-slate-300 whitespace-pre-wrap">
                      {selectedDetail.policySnapshot.content}
                    </pre>
                    {selectedDetail.requesterUserAgent && (
                      <div className="text-[10px] font-mono text-slate-500 break-all">
                        User-Agent: {selectedDetail.requesterUserAgent}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400">
                    No version snapshot archived for this policy version.
                  </div>
                )}
              </div>

              {selected.purpose && (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-1">
                  <div className="text-[10px] font-mono uppercase text-slate-500">
                    Stated Purpose / Intended Use
                  </div>
                  <p className="m-0 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {selected.purpose}
                  </p>
                </div>
              )}

              {selected.recordPrompts && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-center gap-2">
                  <Eye className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>
                    All prompts sent by this user to <code>{selected.modelCode}</code> will be
                    recorded in <strong>Prompt Audit Logs</strong>.
                  </span>
                </div>
              )}

              {/* Already reviewed summary */}
              {selected.status !== 'pending' && (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-1.5 text-xs">
                  <div className="text-[10px] font-mono uppercase text-slate-500">
                    Review Decision
                  </div>
                  <div className="text-slate-200">
                    {selected.status.toUpperCase()} by {selected.reviewedByEmail ?? 'Admin'} on{' '}
                    {fmtDateTime(selected.reviewedAt ?? selected.createdAt)}
                  </div>
                  {selected.grantedExpiresAt && (
                    <div className="text-slate-400 font-mono">
                      Grant expires: {fmtDateTime(selected.grantedExpiresAt)}
                    </div>
                  )}
                  {selected.rejectionReason && (
                    <div className="text-rose-300">
                      Rejection reason: {selected.rejectionReason}
                    </div>
                  )}
                  {selected.reviewNote && (
                    <div className="text-slate-400">Internal note: {selected.reviewNote}</div>
                  )}
                </div>
              )}

              {/* Pending Review Controls */}
              {selected.status === 'pending' && canReview && (
                <div className="rounded-xl border border-white/15 bg-white/[0.03] p-4 space-y-4">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActionMode('approve')
                        setActionErr('')
                      }}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 ${
                        actionMode === 'approve'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                          : 'bg-white/[0.03] text-slate-300 border-white/10 hover:border-emerald-500/40'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" /> Approve &amp; Grant Access
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionMode('reject')
                        setActionErr('')
                      }}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 ${
                        actionMode === 'reject'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/50'
                          : 'bg-white/[0.03] text-slate-300 border-white/10 hover:border-rose-500/40'
                      }`}
                    >
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  </div>

                  {actionMode === 'approve' && (
                    <div className="space-y-3">
                      <div>
                        <label className="admin-field-label block mb-1">Grant Duration</label>
                        <select
                          className="admin-select w-full text-xs"
                          value={expiryPreset}
                          onChange={(e) => setExpiryPreset(e.target.value as ExpiryPreset)}
                        >
                          <option value="permanent">Permanent (until revoked)</option>
                          <option value="7d">7 days</option>
                          <option value="14d">14 days</option>
                          <option value="30d">30 days</option>
                          <option value="custom">Custom date/time…</option>
                        </select>
                      </div>
                      {expiryPreset === 'custom' && (
                        <div>
                          <label className="admin-field-label block mb-1">Expires At</label>
                          <input
                            type="datetime-local"
                            className="admin-input w-full text-xs"
                            value={customExpiry}
                            onChange={(e) => setCustomExpiry(e.target.value)}
                          />
                        </div>
                      )}
                      <div>
                        <label className="admin-field-label block mb-1">
                          Admin Review Note (optional)
                        </label>
                        <input
                          type="text"
                          maxLength={500}
                          className="admin-input w-full text-xs"
                          value={reviewNote}
                          onChange={(e) => setReviewNote(e.target.value)}
                          placeholder="Verified ID card link"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleApprove()}
                        className="btn-primary w-full justify-center text-xs"
                      >
                        {submitting ? 'Approving…' : 'Confirm Approve & Grant Model Access'}
                      </button>
                    </div>
                  )}

                  {actionMode === 'reject' && (
                    <div className="space-y-3">
                      <div>
                        <label className="admin-field-label block mb-1">
                          Rejection Reason (shown to user) *
                        </label>
                        <textarea
                          rows={2}
                          required
                          maxLength={500}
                          className="admin-input w-full text-xs"
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Identity document link was inaccessible / private."
                        />
                      </div>
                      <div>
                        <label className="admin-field-label block mb-1">
                          Internal Note (optional)
                        </label>
                        <input
                          type="text"
                          maxLength={500}
                          className="admin-input w-full text-xs"
                          value={reviewNote}
                          onChange={(e) => setReviewNote(e.target.value)}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleReject()}
                        className="w-full py-2 px-4 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/45 text-rose-200 font-semibold text-xs"
                      >
                        {submitting ? 'Rejecting…' : 'Confirm Reject Request'}
                      </button>
                    </div>
                  )}

                  {actionErr && (
                    <div className="p-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-300">
                      {actionErr}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
