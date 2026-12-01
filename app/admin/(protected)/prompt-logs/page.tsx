'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Eye,
  MessageSquareText,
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
  clientIp: string | null
  createdAt: string
}

interface PromptLogListResponse {
  summary: {
    totalLogs: number
    uniqueUsers: number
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
  clientIp: string | null
  userAgent: string | null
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
  const { apiFetch, token } = useAdmin()

  const [data, setData] = useState<PromptLogListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  // Filters
  const [userSearch, setUserSearch] = useState('')
  const [modelCode, setModelCode] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedFilters, setDebouncedFilters] = useState({
    userSearch: '',
    modelCode: '',
    search: '',
  })
  const [clientProduct, setClientProduct] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const loadSeqRef = useRef(0)

  // Detail drawer
  const [detail, setDetail] = useState<PromptLogDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [detailErr, setDetailErr] = useState('')
  const [showRawJson, setShowRawJson] = useState(false)
  const [copied, setCopied] = useState(false)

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
  }, [apiFetch, page, debouncedFilters, clientProduct, from, to])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  async function inspectPrompt(id: string) {
    setLoadingDetail(true)
    setDetail(null)
    setDetailErr('')
    setShowRawJson(false)
    try {
      const res = await apiFetch(`/admin/prompt-logs/${encodeURIComponent(id)}`)
      if (!res.ok) {
        setDetailErr(await errorText(res))
        return
      }
      setDetail((await res.json()) as PromptLogDetail)
    } catch (e) {
      setDetailErr(e instanceof Error ? e.message : 'Failed to load prompt details')
    } finally {
      setLoadingDetail(false)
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
        subtitle="Compliance log of user prompts sent to policy-audited restricted models (such as uncensored models). Every prompt detail inspection is recorded in the Admin Audit Trail."
        actions={
          <button type="button" className="btn-ghost text-xs" onClick={() => void load()}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        }
      />

      <div className="p-3 rounded-lg border border-amber-500/35 bg-amber-500/10 text-xs text-amber-200 flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
        <span>
          <strong>Super Admin Compliance Surface:</strong> Opening a prompt record automatically
          appends a <code>model_prompt_log.view</code> meta-audit event to the immutable Audit
          Trail.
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
          label="Unique Users"
          value={data?.summary.uniqueUsers ?? '—'}
          icon={<Users className="w-4 h-4 text-sky-400" />}
          tone="blue"
        />
        <StatCard
          label="Audited Models"
          value={data?.summary.auditedModels.length ?? '—'}
          hint={data?.summary.auditedModels.slice(0, 3).join(', ') || 'None yet'}
          icon={<Eye className="w-4 h-4 text-rose-400" />}
          tone="rose"
        />
      </StatGrid>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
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
                    setDetail(null)
                    setDetailErr('')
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
