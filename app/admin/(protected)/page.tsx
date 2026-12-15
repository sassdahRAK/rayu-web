'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { BarChart, Donut, HBar, LineChart } from '@/components/Charts'
import {
  Badge,
  CardSkeleton,
  EmptyState,
  Panel,
  StatCard,
  StatGrid,
  TableScroll,
  fmtDate,
  usd,
} from '@/components/admin/ui'
import { useAdmin } from '../AdminProvider'
import { AdminAnalytics, AdminUser, UserList } from '../types'
import { Activity, ArrowRight, BarChart3, Building2, Calendar, CheckCircle2, Cpu, CreditCard, FileText, Layers, LayoutDashboard, RefreshCw, Scale, Shield, Sliders, Sparkles, Tag, TrendingUp, Users, Zap } from 'lucide-react'

type ChartTab = 'signups' | 'active' | 'revenue'

interface BasicAdminStats {
  totalUsers: number
  activeUsers24h: number
  activeUsers7d: number
  usageByProvider: Array<{ provider: string; count: number }>
}

export default function OverviewPage() {
  const { apiFetch, token, can } = useAdmin()
  const canAnalytics = can('analytics.view')
  const canUsers = can('users.view')
  const [a, setA] = useState<AdminAnalytics | null>(null)
  const [stats, setStats] = useState<BasicAdminStats | null>(null)
  const [recent, setRecent] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [chartTab, setChartTab] = useState<ChartTab>('signups')
  const [lastSync, setLastSync] = useState<Date | null>(null)

  const loadData = useCallback(
    async (isManualRefresh = false) => {
      if (!token) return
      if (isManualRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setError(null)
      try {
        const usersPromise = canUsers
          ? apiFetch('/admin/users?pageSize=7')
          : Promise.resolve(null)
        if (canAnalytics) {
          const [aRes, uRes] = await Promise.all([
            apiFetch('/admin/analytics'),
            usersPromise,
          ])
          if (!aRes.ok) {
            const errData = await aRes.json().catch(() => ({}))
            throw new Error(errData.message || `Failed to load analytics (${aRes.status})`)
          }
          setA((await aRes.json()) as AdminAnalytics)
          setStats(null)
          if (uRes?.ok) {
            const uData = (await uRes.json()) as UserList
            setRecent(uData.items)
          } else if (!canUsers) {
            setRecent([])
          }
        } else {
          const [sRes, uRes] = await Promise.all([
            apiFetch('/admin/stats'),
            usersPromise,
          ])
          if (!sRes.ok) {
            const errData = await sRes.json().catch(() => ({}))
            throw new Error(errData.message || `Failed to load overview stats (${sRes.status})`)
          }
          setStats((await sRes.json()) as BasicAdminStats)
          setA(null)
          if (uRes?.ok) {
            const uData = (await uRes.json()) as UserList
            setRecent(uData.items)
          } else if (!canUsers) {
            setRecent([])
          }
        }
        setLastSync(new Date())
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [apiFetch, token, canAnalytics, canUsers],
  )

  useEffect(() => {
    void loadData()
  }, [loadData])

  if (error) {
    return (
      <div className="card bg-[rgba(255,51,102,0.05)] border border-[rgba(255,51,102,0.3)] rounded-xl p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-2 text-[var(--red)]">
          <TrendingUp size={18} />
          <h3 className="m-0 font-sans font-bold text-base">Failed to load admin overview</h3>
        </div>
        <p className="text-sm text-slate-300 mb-4 font-mono">{error}</p>
        <button
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-mono border border-white/10 transition-colors cursor-pointer"
          onClick={() => void loadData(true)}
        >
          <RefreshCw size={12} />
          <span>Retry loading</span>
        </button>
      </div>
    )
  }

  if (loading || (!a && !stats)) {
    return (
      <div className="space-y-6">
        {/* Skeleton Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
          <div className="space-y-2">
            <div className="skeleton h-7 w-48 rounded" />
            <div className="skeleton h-4 w-72 rounded" />
          </div>
          <div className="skeleton h-8 w-28 rounded-lg" />
        </div>
        {/* Skeleton Stat Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card p-5 rounded-xl border border-[var(--border)]">
              <div className="skeleton h-4 w-1/2 mb-3 rounded" />
              <div className="skeleton h-8 w-3/4 mb-2 rounded" />
              <div className="skeleton h-3 w-1/3 rounded" />
            </div>
          ))}
        </div>
        {/* Skeleton Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            <CardSkeleton rows={6} />
          </div>
          <div className="lg:col-span-4">
            <CardSkeleton rows={6} />
          </div>
        </div>
      </div>
    )
  }

  const quickNavItems = [
    {
      href: '/admin/providers',
      label: 'AI Providers',
      desc: 'LLM Keys & Rotation',
      icon: Cpu,
      permission: 'providers.view',
      color: 'text-[#895ef6]',
      borderHover: 'hover:border-[rgba(137,94,246,0.4)]',
    },
    {
      href: '/admin/plans',
      label: 'Plans & Credits',
      desc: 'Tiers & Limits',
      icon: Sliders,
      permission: 'plans.view',
      color: 'text-[#36c5ff]',
      borderHover: 'hover:border-[rgba(54,197,255,0.4)]',
    },
    {
      href: '/admin/promo-codes',
      label: 'Promo Codes',
      desc: 'Campaign Discounts',
      icon: Tag,
      permission: 'promo.view',
      color: 'text-[#ffbd2e]',
      borderHover: 'hover:border-[rgba(255,189,46,0.4)]',
    },
    {
      href: '/admin/organizations',
      label: 'Teams & Orgs',
      desc: 'Workspaces & Seats',
      icon: Building2,
      permission: 'organizations.view',
      color: 'text-[#9b8cff]',
      borderHover: 'hover:border-[rgba(155,140,255,0.4)]',
    },
    {
      href: '/admin/billing',
      label: 'Billing Ops',
      desc: 'Ledger Adjustments',
      icon: Scale,
      permission: 'billing.view',
      color: 'text-[#FF3366]',
      borderHover: 'hover:border-[rgba(255,51,102,0.4)]',
    },
    {
      href: '/admin/audit',
      label: 'Audit Trail',
      desc: 'Compliance Events',
      icon: FileText,
      permission: 'audit.view',
      color: 'text-emerald-400',
      borderHover: 'hover:border-[rgba(137,94,246,0.4)]',
    },
  ].filter((item) => can(item.permission))

  // Overview-only view for custom roles with `overview.view` but without `analytics.view`.
  if (!a && stats) {
    return (
      <div className="space-y-6 pb-12">
        <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[rgba(137,94,246,0.15)] to-[rgba(137,94,246,0.02)] border border-[rgba(137,94,246,0.3)] flex items-center justify-center text-[var(--green)] shadow-[0_0_20px_rgba(137,94,246,0.12)] shrink-0">
              <LayoutDashboard size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-sans m-0">
                Admin Overview
              </h1>
              <p className="text-xs sm:text-sm text-[var(--muted)] font-sans m-0 mt-0.5">
                Core platform heartbeat (scoped to your role permissions)
              </p>
            </div>
          </div>
          <button
            onClick={() => void loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] hover:border-[var(--green)] transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-[var(--green)]' : 'text-[var(--muted)]'} />
            <span>{refreshing ? 'Syncing…' : 'Refresh'}</span>
          </button>
        </div>

        <StatGrid>
          <StatCard
            label="Total Accounts"
            value={stats.totalUsers.toLocaleString()}
            hint="Registered accounts"
            tone="blue"
            icon={<Users size={16} />}
          />
          <StatCard
            label="Active (24h)"
            value={stats.activeUsers24h.toLocaleString()}
            hint="Daily active users"
            tone="green"
            icon={<Activity size={16} />}
          />
          <StatCard
            label="Active (7d)"
            value={stats.activeUsers7d.toLocaleString()}
            hint="Weekly active users"
            tone="purple"
            icon={<TrendingUp size={16} />}
          />
        </StatGrid>

        {quickNavItems.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {quickNavItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex flex-col justify-between p-3.5 rounded-xl bg-[var(--bg2)] border border-[var(--border)] ${item.borderHover} hover:bg-white/[0.03] transition-all duration-200 shadow-sm`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className={`w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center ${item.color}`}>
                      <Icon size={15} />
                    </div>
                    <ArrowRight size={12} className="text-[var(--muted)] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div>
                    <div className="text-xs font-mono font-bold text-white group-hover:text-[var(--green)] transition-colors">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[var(--muted)] font-sans mt-0.5 truncate">
                      {item.desc}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}

        <Panel
          title="Inference by Provider"
          subtitle="Model requests routed across upstream AI providers"
        >
          {(stats.usageByProvider ?? []).length > 0 ? (
            <HBar
              data={stats.usageByProvider.map((u) => ({
                label: u.provider,
                value: u.count,
              }))}
              color="#895ef6"
            />
          ) : (
            <EmptyState>No provider execution events recorded.</EmptyState>
          )}
        </Panel>
      </div>
    )
  }

  if (!a) return null

  // Derived metrics
  const totalUsers = a.totals?.totalUsers ?? 0
  const active24h = a.totals?.activeUsers24h ?? 0
  const active7d = a.totals?.activeUsers7d ?? 0
  const active30d = a.totals?.activeUsers30d ?? 0
  const activePercent = Math.round((active30d / Math.max(1, totalUsers)) * 100)

  const paidCount = a.paidVsFree?.paid ?? 0
  const freeCount = a.paidVsFree?.free ?? 0
  const paidPercent = Math.round((paidCount / Math.max(1, totalUsers)) * 100)

  const totalRevCents = a.profit?.revenueCents ?? a.revenue?.totalCents ?? 0
  const settledOrders = a.revenue?.paidCount ?? 0
  const avgOrderCents = settledOrders > 0 ? Math.round(totalRevCents / settledOrders) : 0

  const aiCostCents = a.profit?.aiCostCents ?? 0
  const marginCents = a.profit?.marginCents ?? totalRevCents - aiCostCents
  const marginPercent = totalRevCents > 0 ? Math.round((marginCents / totalRevCents) * 100) : 0
  const marginPositive = marginCents >= 0

  const activeAccounts = a.statusBreakdown?.active ?? 0
  const suspendedAccounts = a.statusBreakdown?.suspended ?? 0
  const bannedAccounts = a.statusBreakdown?.banned ?? 0
  const flaggedAccounts = suspendedAccounts + bannedAccounts
  const goodStandingPercent = Math.round((activeAccounts / Math.max(1, totalUsers)) * 100)

  const planSlices = (a.planDistribution ?? [])
    .filter((p) => p.users > 0)
    .map((p, i) => ({
      label: p.name,
      value: p.users,
      color: ['#895ef6', '#36c5ff', '#ffbd2e', '#FF3366', '#9b8cff', '#a582ff'][i % 6],
    }))

  const computeUsers = a.topComputeUsers ?? []
  const useRealCompute = computeUsers.length > 0
  const maxTopCount = useRealCompute
    ? Math.max(1, ...computeUsers.map((u) => u.totalTokens))
    : Math.max(1, ...(a.topUsers ?? []).map((u) => u.count))

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header & Live Telemetry Ribbon */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[rgba(137,94,246,0.15)] to-[rgba(137,94,246,0.02)] border border-[rgba(137,94,246,0.3)] flex items-center justify-center text-[var(--green)] shadow-[0_0_20px_rgba(137,94,246,0.12)] shrink-0">
            <LayoutDashboard size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-sans m-0">
                Executive Overview
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[rgba(137,94,246,0.1)] text-[var(--green)] border border-[rgba(137,94,246,0.25)] tracking-wider uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)] animate-pulse" />
                Live Telemetry
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--muted)] font-sans m-0 mt-0.5">
              Infrastructure heartbeat, subscriber velocity, and upstream unit economics
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg2)] border border-[var(--border)] text-xs font-mono text-[var(--muted)]">
            <CheckCircle2 size={13} className="text-[var(--green)]" />
            <span className="text-slate-200">Gateway Status:</span>
            <span className="text-[var(--green)] font-semibold">100% Online</span>
          </div>

          <Link
            href="/admin/analytics"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium text-slate-200 bg-white/5 hover:bg-white/10 border border-[var(--border)] hover:border-white/20 transition-colors"
          >
            <BarChart3 size={13} className="text-[#36c5ff]" />
            <span>Deep Analytics</span>
            <ArrowRight size={12} className="text-[var(--muted)]" />
          </Link>

          <button
            onClick={() => void loadData(true)}
            disabled={refreshing}
            title={lastSync ? `Last synced at ${lastSync.toLocaleTimeString()}` : 'Sync metrics'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] hover:border-[var(--green)] transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-[var(--green)]' : 'text-[var(--muted)]'} />
            <span>{refreshing ? 'Syncing…' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* 2. Executive KPI Stat Grid (5 Cards) */}
      <StatGrid>
        <StatCard
          label="Total Accounts"
          value={totalUsers.toLocaleString()}
          trend={{ value: `${activePercent}% 30d act`, positive: true }}
          hint={`24h DAU: ${active24h.toLocaleString()} · 7d WAU: ${active7d.toLocaleString()}`}
          tone="blue"
          icon={<Users size={16} />}
        />
        <StatCard
          label="Gross Revenue"
          value={usd(totalRevCents)}
          trend={{ value: `${settledOrders} orders`, positive: true }}
          hint={`Avg ticket: ${usd(avgOrderCents)} / settlement`}
          tone="amber"
          icon={<CreditCard size={16} />}
        />
        <StatCard
          label="AI Net Margin"
          value={usd(marginCents)}
          trend={{ value: `${marginPercent}% margin`, positive: marginPositive }}
          hint={`Upstream AI cost: ${usd(aiCostCents)}`}
          tone={marginPositive ? 'green' : 'rose'}
          icon={<TrendingUp size={16} />}
        />
        <StatCard
          label="Paid Subscribers"
          value={paidCount.toLocaleString()}
          trend={{ value: `${paidPercent}% rate`, positive: true }}
          hint={`${freeCount.toLocaleString()} on free community tier`}
          tone="purple"
          icon={<Sparkles size={16} />}
        />
        <StatCard
          label="Platform Standing"
          value={`${activeAccounts.toLocaleString()} Ok`}
          trend={{ value: `${goodStandingPercent}% health`, positive: goodStandingPercent >= 95 }}
          hint={`${a.canceledSubscriptions} churned · ${flaggedAccounts} flagged`}
          tone="default"
          icon={<Shield size={16} />}
        />
      </StatGrid>

      {/* 3. Operational Command Hub (Quick Navigation Grid) */}
      {quickNavItems.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickNavItems.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex flex-col justify-between p-3.5 rounded-xl bg-[var(--bg2)] border border-[var(--border)] ${item.borderHover} hover:bg-white/[0.03] transition-all duration-200 shadow-sm`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className={`w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center ${item.color}`}>
                    <Icon size={15} />
                  </div>
                  <ArrowRight size={12} className="text-[var(--muted)] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
                <div>
                  <div className="text-xs font-mono font-bold text-white group-hover:text-[var(--green)] transition-colors">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-[var(--muted)] font-sans mt-0.5 truncate">
                    {item.desc}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {/* 4. Visual Analytics & Conversion Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Tabbed Telemetry Chart (Signups / Active / Revenue) */}
        <div className="lg:col-span-7 xl:col-span-8">
          <Panel
            title="Platform Velocity & Growth"
            subtitle={
              chartTab === 'signups'
                ? 'Daily new developer account creations over the last 30 days'
                : chartTab === 'active'
                ? 'Daily active sessions and API executions across the platform'
                : 'Settled gross transaction volume grouped by calendar month'
            }
            right={
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg3)] border border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setChartTab('signups')}
                  className={`px-2.5 py-1 text-xs font-mono rounded transition-all cursor-pointer ${
                    chartTab === 'signups'
                      ? 'bg-[var(--green)] text-white font-bold shadow-sm'
                      : 'text-[var(--muted)] hover:text-white hover:bg-white/5'
                  }`}
                >
                  Signups
                </button>
                <button
                  type="button"
                  onClick={() => setChartTab('active')}
                  className={`px-2.5 py-1 text-xs font-mono rounded transition-all cursor-pointer ${
                    chartTab === 'active'
                      ? 'bg-[var(--green)] text-white font-bold shadow-sm'
                      : 'text-[var(--muted)] hover:text-white hover:bg-white/5'
                  }`}
                >
                  Active DAU
                </button>
                <button
                  type="button"
                  onClick={() => setChartTab('revenue')}
                  className={`px-2.5 py-1 text-xs font-mono rounded transition-all cursor-pointer ${
                    chartTab === 'revenue'
                      ? 'bg-[var(--green)] text-white font-bold shadow-sm'
                      : 'text-[var(--muted)] hover:text-white hover:bg-white/5'
                  }`}
                >
                  Revenue
                </button>
              </div>
            }
          >
            <div className="pt-2">
              {chartTab === 'signups' && (
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)] mb-3 px-1">
                    <span>Account Creation Velocity</span>
                    <span className="text-white font-semibold">
                      {(a.signupsByDay ?? []).reduce((s, d) => s + d.count, 0)} Total Signups (30d)
                    </span>
                  </div>
                  {(a.signupsByDay ?? []).length > 0 ? (
                    <BarChart
                      data={a.signupsByDay.map((d) => ({
                        label: d.date.slice(5),
                        value: d.count,
                      }))}
                      color="#895ef6"
                      height={200}
                    />
                  ) : (
                    <EmptyState>No recent signup telemetry available.</EmptyState>
                  )}
                </div>
              )}

              {chartTab === 'active' && (
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)] mb-3 px-1">
                    <span>Active Session Trend</span>
                    <span className="text-white font-semibold">
                      {active30d.toLocaleString()} 30-Day Active Users
                    </span>
                  </div>
                  {(a.activeByDay ?? []).length > 0 ? (
                    <LineChart
                      data={a.activeByDay.map((d) => ({
                        label: d.date,
                        value: d.count,
                      }))}
                      color="#36c5ff"
                      height={200}
                    />
                  ) : (
                    <EmptyState>No active session telemetry recorded.</EmptyState>
                  )}
                </div>
              )}

              {chartTab === 'revenue' && (
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)] mb-3 px-1">
                    <span>Settled Historical Run-rate</span>
                    <span className="text-white font-semibold">{usd(totalRevCents)} Total Settled</span>
                  </div>
                  {(a.revenue?.byMonth ?? []).length > 0 ? (
                    <BarChart
                      data={a.revenue.byMonth.map((m) => ({
                        label: m.month,
                        value: m.cents,
                      }))}
                      valueFormat={usd}
                      color="#ffbd2e"
                      height={200}
                    />
                  ) : (
                    <EmptyState>No paid monthly revenue recorded yet.</EmptyState>
                  )}
                </div>
              )}
            </div>
          </Panel>
        </div>

        {/* Right: Plan Distribution & Paid Conversion */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          <Panel
            title="Subscriber Distribution"
            subtitle="Tier share and paid vs free conversion"
          >
            <div className="space-y-5">
              {/* Paid vs Free conversion bar */}
              <div className="p-3 rounded-lg bg-[var(--bg3)] border border-[var(--border)]">
                <div className="flex items-center justify-between text-xs font-mono mb-2">
                  <span className="text-[var(--muted)]">Paid Conversion Rate</span>
                  <span className="font-bold text-[var(--green)]">{paidPercent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden flex">
                  <div
                    style={{ width: `${paidPercent}%` }}
                    className="h-full bg-[var(--green)] transition-all duration-500"
                  />
                  <div
                    style={{ width: `${100 - paidPercent}%` }}
                    className="h-full bg-[#36c5ff]/50 transition-all duration-500"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted)] mt-2">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[var(--green)]" />
                    <span>Paid: {paidCount.toLocaleString()}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#36c5ff]" />
                    <span>Free: {freeCount.toLocaleString()}</span>
                  </span>
                </div>
              </div>

              {/* Plan Distribution Donut */}
              <div>
                <div className="text-xs uppercase tracking-wider font-mono text-[var(--muted)] mb-3">
                  Tier Breakdown
                </div>
                {planSlices.length > 0 ? (
                  <Donut data={planSlices} size={150} />
                ) : (
                  <EmptyState>No active subscriptions assigned.</EmptyState>
                )}
              </div>
            </div>
          </Panel>
        </div>
      </div>

      {/* 5. Inference & Workload Telemetry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Panel
          title="Inference by Provider"
          subtitle="Model requests routed across upstream AI providers"
          right={
            <Link
              href="/admin/providers"
              className="text-xs font-mono text-[var(--muted)] hover:text-[var(--green)] inline-flex items-center gap-1 transition-colors"
            >
              <span>Manage</span>
              <ArrowRight size={12} />
            </Link>
          }
        >
          {(a.usageByProvider ?? []).length > 0 ? (
            <HBar
              data={a.usageByProvider.map((u) => ({
                label: u.provider,
                value: u.count,
              }))}
              color="#895ef6"
            />
          ) : (
            <EmptyState>No provider execution events recorded.</EmptyState>
          )}
        </Panel>

        <Panel
          title="Execution by Tool"
          subtitle="Frequency of autonomous agent tool invocations"
          right={
            <Link
              href="/admin/analytics"
              className="text-xs font-mono text-[var(--muted)] hover:text-[#36c5ff] inline-flex items-center gap-1 transition-colors"
            >
              <span>Details</span>
              <ArrowRight size={12} />
            </Link>
          }
        >
          {(a.usageByTool ?? []).length > 0 ? (
            <HBar
              data={a.usageByTool.map((u) => ({
                label: u.tool,
                value: u.count,
              }))}
              color="#36c5ff"
            />
          ) : (
            <EmptyState>No agent tool execution events recorded.</EmptyState>
          )}
        </Panel>
      </div>

      {/* 6. Two-Column Intelligence: Recent Signups & Top Consumers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Developer Signups Table */}
        <div className="lg:col-span-8">
          <Panel
            title="Recent Developer Signups"
            subtitle="Latest registered accounts and verification status"
            right={
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-1 text-xs font-mono font-medium text-[var(--green)] hover:underline"
              >
                <span>View all users</span>
                <ArrowRight size={13} />
              </Link>
            }
          >
            {recent.length === 0 ? (
              <EmptyState>No recent users found.</EmptyState>
            ) : (
              <TableScroll>
                <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[rgba(3,5,7,0.4)]">
                  <table className="w-full text-left border-collapse text-sm m-0 border-0 bg-transparent">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-white/[0.03]">
                        <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                          User
                        </th>
                        <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                          Role
                        </th>
                        <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                          Status
                        </th>
                        <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                          Registered
                        </th>
                        <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider text-right">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {recent.map((u) => {
                        const isAdminRole = u.role === 'admin' || u.role === 'superadmin'
                        const isSuspended = u.status === 'suspended'
                        const isBanned = u.status === 'banned'
                        const avatarLetter = (u.displayName?.[0] || u.email?.[0] || '?').toUpperCase()

                        return (
                          <tr key={u.id} className="hover:bg-white/[0.03] transition-colors group">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[rgba(137,94,246,0.18)] to-white/5 border border-[rgba(137,94,246,0.3)] flex items-center justify-center text-xs font-mono font-bold text-[var(--green)] shrink-0 shadow-sm">
                                  {avatarLetter}
                                </div>
                                <div className="min-w-0">
                                  <Link
                                    href={`/admin/users/${u.id}`}
                                    className="font-mono text-sm text-white group-hover:text-[var(--green)] transition-colors truncate block max-w-[200px]"
                                  >
                                    {u.email ?? '—'}
                                  </Link>
                                  {u.displayName && (
                                    <span className="text-[11px] text-[var(--muted)] font-sans truncate block">
                                      {u.displayName}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <Badge tone={isAdminRole ? 'purple' : 'default'} dot={isAdminRole}>
                                {u.role.toUpperCase()}
                              </Badge>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-mono font-medium border ${
                                  isBanned
                                    ? 'bg-[rgba(255,51,102,0.1)] text-[var(--red)] border-[rgba(255,51,102,0.3)]'
                                    : isSuspended
                                    ? 'bg-[rgba(255,189,46,0.1)] text-[#ffbd2e] border-[rgba(255,189,46,0.3)]'
                                    : 'bg-[rgba(137,94,246,0.08)] text-[var(--green)] border-[rgba(137,94,246,0.2)]'
                                }`}
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                {u.status || 'active'}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-[var(--muted)]">
                              {fmtDate(u.createdAt)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <Link
                                href={`/admin/users/${u.id}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-xs font-mono text-slate-300 hover:text-[var(--green)] border border-white/5 hover:border-[var(--green)]/30 transition-all"
                              >
                                <span>Inspect</span>
                                <ArrowRight size={12} />
                              </Link>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </TableScroll>
            )}
          </Panel>
        </div>

        {/* Top API Consumers Leaderboard */}
        <div className="lg:col-span-4">
          <Panel
            title="Top Compute Consumers"
            subtitle={
              useRealCompute
                ? 'Highest token & credit volume (last 30 days)'
                : 'Accounts with highest execution volume'
            }
            right={
              <Link
                href="/admin/model-analytics"
                className="text-xs font-mono text-[var(--muted)] hover:text-[var(--green)] inline-flex items-center gap-1 transition-colors"
              >
                <span>Model &amp; Cost</span>
                <ArrowRight size={12} />
              </Link>
            }
          >
            {useRealCompute ? (
              <div className="divide-y divide-[var(--border)]">
                {computeUsers.slice(0, 6).map((u, i) => {
                  const percent = Math.round((u.totalTokens / maxTopCount) * 100)
                  const rankBadge =
                    i === 0
                      ? 'bg-[rgba(255,189,46,0.15)] text-[#ffbd2e] border-[rgba(255,189,46,0.4)]'
                      : i === 1
                      ? 'bg-white/10 text-slate-200 border-white/20'
                      : i === 2
                      ? 'bg-[rgba(155,140,255,0.15)] text-[#9b8cff] border-[rgba(155,140,255,0.3)]'
                      : 'bg-white/5 text-[var(--muted)] border-white/5'
                  const tokLabel =
                    u.totalTokens >= 1e9
                      ? `${(u.totalTokens / 1e9).toFixed(2)}B`
                      : u.totalTokens >= 1e6
                        ? `${(u.totalTokens / 1e6).toFixed(2)}M`
                        : u.totalTokens >= 1e3
                          ? `${(u.totalTokens / 1e3).toFixed(1)}K`
                          : String(u.totalTokens)

                  return (
                    <div key={u.id} className="py-3 first:pt-0 last:pb-0 group">
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-mono font-bold border shrink-0 ${rankBadge}`}
                          >
                            #{i + 1}
                          </span>
                          <Link
                            href={`/admin/users/${u.id}`}
                            className="text-xs font-mono text-white group-hover:text-[var(--green)] transition-colors truncate max-w-[150px]"
                            title={u.email ?? u.displayName ?? `#${u.id}`}
                          >
                            {u.email ?? u.displayName ?? `User #${u.id}`}
                          </Link>
                        </div>
                        <span className="text-xs font-mono font-semibold text-white shrink-0">
                          {tokLabel}{' '}
                          <span className="text-[10px] text-[var(--muted)] font-normal">
                            tok · {Math.round(u.credits).toLocaleString()} cr
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className="h-full bg-gradient-to-r from-[var(--green)] to-[#36c5ff] rounded-full transition-all duration-500"
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (a.topUsers ?? []).length === 0 ? (
              <EmptyState>No consumer volume recorded yet.</EmptyState>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {a.topUsers.slice(0, 6).map((u, i) => {
                  const percent = Math.round((u.count / maxTopCount) * 100)
                  const rankBadge =
                    i === 0
                      ? 'bg-[rgba(255,189,46,0.15)] text-[#ffbd2e] border-[rgba(255,189,46,0.4)]'
                      : i === 1
                      ? 'bg-white/10 text-slate-200 border-white/20'
                      : i === 2
                      ? 'bg-[rgba(155,140,255,0.15)] text-[#9b8cff] border-[rgba(155,140,255,0.3)]'
                      : 'bg-white/5 text-[var(--muted)] border-white/5'

                  return (
                    <div key={u.id} className="py-3 first:pt-0 last:pb-0 group">
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-mono font-bold border shrink-0 ${rankBadge}`}
                          >
                            #{i + 1}
                          </span>
                          <Link
                            href={`/admin/users/${u.id}`}
                            className="text-xs font-mono text-white group-hover:text-[var(--green)] transition-colors truncate max-w-[160px]"
                            title={u.email ?? u.displayName ?? `#${u.id}`}
                          >
                            {u.email ?? u.displayName ?? `User #${u.id}`}
                          </Link>
                        </div>
                        <span className="text-xs font-mono font-semibold text-white shrink-0">
                          {u.count.toLocaleString()} <span className="text-[10px] text-[var(--muted)] font-normal">runs</span>
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className="h-full bg-gradient-to-r from-[var(--green)] to-[#36c5ff] rounded-full transition-all duration-500"
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Panel>
        </div>
      </div>

      {/* 7. System Health & Platform Integrity Footer Banner */}
      <div className="p-4 rounded-xl bg-[var(--bg2)] border border-[var(--border)] flex items-center justify-between gap-4 flex-wrap text-xs font-mono text-[var(--muted)]">
        <div className="flex items-center gap-2">
          <Shield size={15} className="text-[var(--green)]" />
          <span className="text-white font-semibold">Platform Integrity:</span>
          <span>
            {activeAccounts.toLocaleString()} active accounts ({goodStandingPercent}%)
          </span>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--green)]" />
            <span className="text-slate-300">Active: {activeAccounts.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#ffbd2e]" />
            <span className="text-slate-300">Suspended: {suspendedAccounts.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[var(--red)]" />
            <span className="text-slate-300">Banned: {bannedAccounts.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
