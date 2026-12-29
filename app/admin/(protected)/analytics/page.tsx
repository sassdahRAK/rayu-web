'use client'

import { useCallback, useEffect, useState } from 'react'
import { BarChart, Donut, HBar, LineChart } from '@/components/Charts'
import {
  CardSkeleton,
  EmptyState,
  Panel,
  StatCard,
  StatGrid,
  usd,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import { AdminAnalytics } from '../../types'
import { authMethodLabel, productLabel } from '@/lib/gatewayAttribution'
import {
  Users,
  Activity,
  Sparkles,
  DollarSign,
  Cpu,
  TrendingUp,
  RefreshCw,
  Calendar,
  Boxes,
} from 'lucide-react'

const RANGES = [7, 30, 90]

export default function AnalyticsPage() {
  const { apiFetch, token } = useAdmin()
  const [a, setA] = useState<AdminAnalytics | null>(null)
  const [days, setDays] = useState(30)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (d: number) => {
      setLoading(true)
      setError(null)
      try {
        const res = await apiFetch(`/admin/analytics?days=${d}`)
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}))
          throw new Error(errData.message || `Failed to load analytics (${res.status})`)
        }
        setA((await res.json()) as AdminAnalytics)
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setLoading(false)
      }
    },
    [apiFetch],
  )

  useEffect(() => {
    if (token) void load(days)
  }, [token, days, load])

  if (error) {
    return (
      <div className="card bg-[rgba(255,51,102,0.05)] border border-[rgba(255,51,102,0.3)] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-2 text-[var(--red)]">
          <TrendingUp size={18} />
          <h3 className="m-0 font-sans font-bold text-base">Failed to load analytics</h3>
        </div>
        <p className="text-sm opacity-80 mb-4 font-mono">{error}</p>
        <button
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-mono border border-white/10 transition-colors cursor-pointer"
          onClick={() => void load(days)}
        >
          <RefreshCw size={12} />
          <span>Retry loading</span>
        </button>
      </div>
    )
  }

  if (loading || !a) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-5 rounded-xl border border-[var(--border)]">
              <div className="skeleton h-4 w-1/2 mb-3" />
              <div className="skeleton h-8 w-3/4 mb-2" />
              <div className="skeleton h-3 w-1/3" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <CardSkeleton rows={5} />
          <CardSkeleton rows={5} />
        </div>
      </div>
    )
  }

  const planSlices = a.planDistribution
    .filter((p) => p.users > 0)
    .map((p, i) => ({
      label: p.name,
      value: p.users,
      color: [
        'var(--action)',
        'var(--info)',
        'var(--warn)',
        'var(--danger)',
        'var(--action-text)',
        'var(--ok)',
      ][i % 6],
    }))

  const marginPositive = a.profit.marginCents >= 0

  return (
    <div className="space-y-6">
      {/* Header with Time Window Switcher */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-[var(--border)]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-sans m-0">
            Analytics & Telemetry
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] font-sans m-0 mt-1">
            Consumption dynamics, provider model routing, and unit margin economics
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Time range toggle */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-[var(--bg3)] border border-[var(--border)]">
            <Calendar size={13} className="text-[var(--muted)] ml-1.5" />
            {RANGES.map((r) => (
              <button
                key={r}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-all cursor-pointer ${
                  days === r
                    ? 'bg-[var(--green)] text-white shadow-sm font-semibold'
                    : 'text-[var(--muted)] hover:text-white hover:bg-white/5'
                }`}
                onClick={() => setDays(r)}
              >
                {r} Days
              </button>
            ))}
          </div>

          <button
            onClick={() => void load(days)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <StatGrid>
        <StatCard
          label="Most Used Product"
          value={a.mostUsedProduct ? productLabel(a.mostUsedProduct.product) : 'No data'}
          hint={a.mostUsedProduct ? `${a.mostUsedProduct.requests.toLocaleString()} requests in ${days}d` : `No requests in ${days}d`}
          tone="green"
          icon={<Boxes size={16} />}
        />
        <StatCard
          label="Total Users"
          value={a.totals.totalUsers.toLocaleString()}
          hint="All registered"
          tone="blue"
          icon={<Users size={16} />}
        />
        <StatCard
          label={`Active (${days}d)`}
          value={a.totals.activeUsers30d.toLocaleString()}
          hint="Active accounts"
          tone="green"
          icon={<Activity size={16} />}
        />
        <StatCard
          label="Paid Users"
          value={a.paidVsFree.paid.toLocaleString()}
          hint="Subscriber base"
          tone="purple"
          icon={<Sparkles size={16} />}
        />
        <StatCard
          label="Gross Revenue"
          value={usd(a.profit.revenueCents)}
          hint="Collected fees"
          tone="amber"
          icon={<DollarSign size={16} />}
        />
        <StatCard
          label="AI Model Cost"
          value={usd(a.profit.aiCostCents)}
          hint="Upstream LLMs"
          tone="rose"
          icon={<Cpu size={16} />}
        />
        <StatCard
          label="Gross Margin"
          value={usd(a.profit.marginCents)}
          hint={`${a.profit.creditsConsumed.toLocaleString()} credits used`}
          tone={marginPositive ? 'green' : 'rose'}
          icon={<TrendingUp size={16} />}
        />
      </StatGrid>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Panel
          title="Requests by Rayu Product"
          subtitle={`Gateway-observed inference requests in the last ${days} days`}
        >
          {a.usageByProduct.length ? (
            <HBar
              data={a.usageByProduct.map((row) => ({
                label: productLabel(row.product),
                value: row.requests,
              }))}
              color="var(--action)"
            />
          ) : (
            <EmptyState>No gateway product events recorded in this period.</EmptyState>
          )}
        </Panel>

        <Panel
          title="Product Authentication Mix"
          subtitle="Product surface and verified credential type are tracked independently"
        >
          {a.usageByProductAuth.length ? (
            <HBar
              data={a.usageByProductAuth.map((row) => ({
                label: `${productLabel(row.product)} · ${authMethodLabel(row.authMethod)}${row.routeMode === 'byo' ? ' · BYO' : ''}`,
                value: row.requests,
              }))}
              color="var(--info)"
            />
          ) : (
            <EmptyState>No authentication breakdown recorded in this period.</EmptyState>
          )}
        </Panel>

        <Panel
          title={`Signups (last ${days} days)`}
          subtitle="New developer accounts created per day"
        >
          <BarChart data={a.signupsByDay.map((d) => ({ label: d.date.slice(5), value: d.count }))} />
        </Panel>

        <Panel
          title={`Active users (last ${days} days)`}
          subtitle="Daily active API / playground sessions"
        >
          <LineChart data={a.activeByDay.map((d) => ({ label: d.date, value: d.count }))} />
        </Panel>

        <Panel
          title="Revenue by month"
          subtitle="Historical gross recurring and credit purchases"
        >
          {a.revenue.byMonth.length ? (
            <BarChart
              data={a.revenue.byMonth.map((m) => ({ label: m.month, value: m.cents }))}
              valueFormat={usd}
            />
          ) : (
            <EmptyState>No paid transactions recorded yet.</EmptyState>
          )}
        </Panel>

        <Panel
          title="Plan distribution"
          subtitle="Subscriber count breakdown by tier"
        >
          <Donut data={planSlices} />
        </Panel>

        <Panel
          title="Paid vs Free ratio"
          subtitle="Conversion velocity of user accounts"
        >
          <Donut
            data={[
              { label: 'Free', value: a.paidVsFree.free, color: 'var(--info)' },
              { label: 'Paid', value: a.paidVsFree.paid, color: 'var(--action)' },
            ]}
          />
        </Panel>

        <Panel
          title="Account status distribution"
          subtitle="System moderation health breakdown"
        >
          <Donut
            data={[
              { label: 'Active', value: a.statusBreakdown.active, color: 'var(--ok)' },
              { label: 'Suspended', value: a.statusBreakdown.suspended, color: 'var(--warn)' },
              { label: 'Banned', value: a.statusBreakdown.banned, color: 'var(--danger)' },
            ]}
          />
        </Panel>

        <Panel
          title="Inference by Provider"
          subtitle="Upstream API call distribution across LLM providers"
        >
          <HBar data={a.usageByProvider.map((u) => ({ label: u.provider, value: u.count }))} />
        </Panel>

        <Panel
          title="Execution by Tool"
          subtitle="Usage frequency of agentic IDE capabilities"
        >
          <HBar
            data={(a.usageByTool ?? []).map((u) => ({ label: u.tool, value: u.count }))}
            color="var(--info)"
          />
        </Panel>

        <Panel
          title="Credits Consumed by Model"
          subtitle="Compute units burned across foundation models"
        >
          <HBar
            data={(a.creditsByModel ?? []).map((c) => ({ label: c.modelCode, value: c.credits }))}
            color="var(--warn)"
          />
        </Panel>

        <Panel
          title="Top Developers by Usage"
          subtitle="Highest token and execution volume accounts"
        >
          <HBar
            data={a.topUsers.map((u) => ({
              label: u.email ?? u.displayName ?? `#${u.id}`,
              value: u.count,
            }))}
            color="var(--action-text)"
          />
        </Panel>
      </div>
    </div>
  )
}
