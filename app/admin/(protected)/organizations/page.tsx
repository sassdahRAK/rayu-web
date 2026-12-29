'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  EmptyState,
  Pagination,
  SectionHeader,
  Skeleton,
  StatCard,
  StatGrid,
  TableScroll,
  fmtDate,
  statusTone,
} from '@/components/admin/ui'
import { poolUsedPct, type Team } from '@/lib/team'
import { useAdmin } from '../../AdminProvider'
import {
  Building2,
  Search,
  Users,
  CreditCard,
  ArrowRight,
  Shield,
  Globe,
  X,
  Layers,
} from 'lucide-react'

interface AdminTeam extends Team {
  memberCount: number
}

interface TeamList {
  items: AdminTeam[]
  total: number
  page: number
  pageSize: number
}

export default function AdminOrganizationsPage() {
  const { apiFetch, token } = useAdmin()
  const [data, setData] = useState<TeamList | null>(null)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    const res = await apiFetch(
      `/admin/organizations?page=${page}&pageSize=20&search=${encodeURIComponent(query)}`,
    )
    if (res.ok) setData((await res.json()) as TeamList)
  }, [apiFetch, page, query])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  const items = data?.items ?? []
  const totalTeams = data?.total ?? 0
  const activeTeams = items.filter((i) => i.status === 'active').length
  const totalMembers = items.reduce((sum, i) => sum + (i.memberCount || 0), 0)

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Organizations & Teams"
        subtitle="Oversight of customer teams, SSO domain bindings, member seats, and shared credit allocations."
      />

      {/* KPI Stats Grid */}
      <StatGrid>
        <StatCard
          label="Total Teams"
          value={totalTeams.toLocaleString()}
          icon={<Building2 className="w-4 h-4 text-emerald-400" />}
          tone="green"
        />
        <StatCard
          label="Active In Page"
          value={activeTeams.toLocaleString()}
          icon={<Shield className="w-4 h-4 text-sky-400" />}
          tone="blue"
        />
        <StatCard
          label="Team Members"
          value={totalMembers.toLocaleString()}
          icon={<Users className="w-4 h-4 text-purple-400" />}
          tone="purple"
        />
      </StatGrid>

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            className="admin-input w-full pl-10 pr-10"
            placeholder="Search teams by name, slug, or SSO domain..."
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
              onClick={() => {
                setSearch('')
                setQuery('')
                setPage(1)
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          className="btn-primary text-xs py-2.5 px-4"
          onClick={() => {
            setPage(1)
            setQuery(search)
          }}
        >
          Search
        </button>
      </div>

      {/* Data Table */}
      {!data ? (
        <Skeleton height={260} />
      ) : items.length === 0 ? (
        <EmptyState>No teams matched your query.</EmptyState>
      ) : (
        <div className="table-scroll au-table-wrap au-paper border border-white/10 rounded-2xl overflow-hidden bg-[var(--bg2)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4">SSO Domain</th>
                <th className="py-3 px-4 text-center">Members</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Credit Pool</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {items.map((o) => {
                const usedPct = poolUsedPct(o.creditPool)
                return (
                  <tr key={o.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center font-mono font-bold text-emerald-400 text-xs uppercase flex-shrink-0">
                          {o.name.slice(0, 2)}
                        </div>
                        <div>
                          <Link
                            href={`/admin/organizations/${o.id}`}
                            className="font-bold text-white hover:text-emerald-400 transition-colors text-sm"
                          >
                            {o.name}
                          </Link>
                          <div className="text-[11px] font-mono text-slate-400">/{o.slug}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono text-slate-300">
                      {o.ssoDomain ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20">
                          <Globe className="w-3 h-3" />
                          <span>{o.ssoDomain}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center font-mono text-slate-200">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 border border-white/10">
                        <Users className="w-3 h-3 text-slate-400" />
                        <span>{o.memberCount}</span>
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      {o.plan ? (
                        <span className="font-medium text-slate-200">{o.plan.name}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 min-w-[160px]">
                      {o.creditPool ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
                            <span>{o.creditPool.usedCredits.toLocaleString()}</span>
                            <span className="text-slate-400">/ {o.creditPool.totalCredits.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                usedPct > 90
                                  ? 'bg-rose-500'
                                  : usedPct > 70
                                    ? 'bg-amber-400'
                                    : 'bg-[var(--green)]'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(0, usedPct))}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-xs font-mono text-slate-300">
                      {fmtDate(o.createdAt)}
                    </td>

                    <td className="py-3 px-4">
                      <Badge tone={statusTone(o.status)} dot>
                        {o.status}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/admin/organizations/${o.id}`}
                        className="inline-flex items-center gap-1 text-xs font-mono text-emerald-400 hover:text-emerald-300 hover:underline"
                      >
                        <span>Manage</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total > data.pageSize && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={setPage}
        />
      )}
    </div>
  )
}
