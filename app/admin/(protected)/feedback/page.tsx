'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  EmptyState,
  Pagination,
  SectionHeader,
  Skeleton,
  TableScroll,
  fmtDate,
  fmtDateTime,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import { FeedbackItem } from '../../types'
import {
  MessageSquare,
  Bug,
  Lightbulb,
  HelpCircle,
  Star,
  User,
  Calendar,
} from 'lucide-react'

const TYPES = ['all', 'bug', 'idea', 'other'] as const

interface FeedbackList {
  items: FeedbackItem[]
  total: number
  page: number
  pageSize: number
}

export default function FeedbackPage() {
  const { apiFetch, token } = useAdmin()
  const [data, setData] = useState<FeedbackList | null>(null)
  const [page, setPage] = useState(1)
  const [type, setType] = useState<(typeof TYPES)[number]>('all')

  const load = useCallback(async () => {
    const q = type === 'all' ? '' : `&type=${type}`
    const res = await apiFetch(`/admin/feedback?page=${page}&pageSize=20${q}`)
    if (res.ok) setData((await res.json()) as FeedbackList)
  }, [apiFetch, page, type])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  useEffect(() => {
    setPage(1)
  }, [type])

  return (
    <div className="space-y-6">
      <SectionHeader
        title="User Feedback & Bug Reports"
        subtitle="In-app feedback, bug submissions, feature suggestions, and CSAT satisfaction ratings from users."
        actions={
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/50 border border-white/10">
            {TYPES.map((t) => {
              const active = type === t
              return (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-[0_0_10px_rgba(137,94,246,0.15)] font-bold'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  {t === 'bug' ? (
                    <Bug className="w-3.5 h-3.5 text-rose-400" />
                  ) : t === 'idea' ? (
                    <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                  ) : t === 'other' ? (
                    <HelpCircle className="w-3.5 h-3.5 text-sky-400" />
                  ) : (
                    <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span className="capitalize">{t}</span>
                </button>
              )
            })}
          </div>
        }
      />

      {!data ? (
        <Skeleton height={260} />
      ) : data.items.length === 0 ? (
        <EmptyState>No feedback records found for this filter.</EmptyState>
      ) : (
        <div className="table-scroll au-table-wrap au-paper border border-white/10 rounded-2xl overflow-hidden bg-[var(--bg2)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                <th className="py-3 px-4 w-28">Category</th>
                <th className="py-3 px-4 w-24">Source</th>
                <th className="py-3 px-4">User Message</th>
                <th className="py-3 px-4 w-28 text-center">Satisfaction</th>
                <th className="py-3 px-4 w-52">Submitter</th>
                <th className="py-3 px-4 w-32">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {data.items.map((f) => (
                <tr key={f.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium border ${
                        f.type === 'bug'
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                          : f.type === 'idea'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            : 'bg-white/5 text-slate-300 border-white/10'
                      }`}
                    >
                      {f.type === 'bug' ? (
                        <Bug className="w-3 h-3 text-rose-400" />
                      ) : f.type === 'idea' ? (
                        <Lightbulb className="w-3 h-3 text-amber-400" />
                      ) : (
                        <HelpCircle className="w-3 h-3 text-sky-400" />
                      )}
                      <span className="capitalize">{f.type}</span>
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium border bg-emerald-500/15 text-emerald-300 border-emerald-500/30">
                      <span>{f.source}</span>
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <p className="m-0 text-slate-200 text-xs leading-relaxed max-w-xl whitespace-pre-wrap">
                      {f.message}
                    </p>
                  </td>

                  <td className="py-3 px-4 text-center">
                    {f.rating != null ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-mono text-xs font-bold">
                        <Star className="w-3 h-3 fill-current" />
                        <span>{f.rating} / 5</span>
                      </span>
                    ) : (
                      <span className="text-slate-400 font-mono">—</span>
                    )}
                  </td>

                  <td className="py-3 px-4 font-mono text-xs text-slate-300">
                    <div className="flex items-center gap-2 truncate">
                      <div className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 flex-shrink-0 text-[10px]">
                        <User className="w-3 h-3" />
                      </div>
                      <span className="truncate">{f.userEmail ?? f.userName ?? `User #${f.userId}`}</span>
                    </div>
                  </td>

                  <td className="py-3 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                    {fmtDate(f.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}
    </div>
  )
}
