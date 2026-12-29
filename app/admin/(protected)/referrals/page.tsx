'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  CardSkeleton,
  EmptyState,
  Field,
  Panel,
  SectionHeader,
  StatCard,
  StatGrid,
  TableScroll,
  fmtDateTime,
  usd,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import type {
  AdminReferralRow,
  AdminReferralsResponse,
  ReferralPlanReward,
  ReferralSettings,
  ReferralSettingsPatch,
} from '../../types'
import {
  Gift,
  Users,
  Coins,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Settings,
  Sparkles,
  ArrowRight,
  TrendingUp,
} from 'lucide-react'

interface SettingsDraft {
  referralsEnabled: boolean
  refereeSignupCredits: string
  defaultReferrerRewardCredits: string
  maxRewardedReferralsPerUser: string
}

function draftFromSettings(s: ReferralSettings): SettingsDraft {
  return {
    referralsEnabled: s.referralsEnabled,
    refereeSignupCredits: String(s.refereeSignupCredits),
    defaultReferrerRewardCredits: String(s.defaultReferrerRewardCredits),
    maxRewardedReferralsPerUser: String(s.maxRewardedReferralsPerUser),
  }
}

function parseCredits(raw: string): number | null {
  if (raw.trim() === '') return null
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n)
}

export default function AdminReferralsPage() {
  const { apiFetch, token, can } = useAdmin()
  const canEditReferrals = can('referrals.edit')
  const [settings, setSettings] = useState<ReferralSettings | null>(null)
  const [draft, setDraft] = useState<SettingsDraft | null>(null)
  const [planInputs, setPlanInputs] = useState<Record<string, string>>({})
  const [recent, setRecent] = useState<AdminReferralRow[]>([])
  const [stats, setStats] = useState<AdminReferralsResponse['stats'] | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
  const [savingPlans, setSavingPlans] = useState(false)
  const [settingsMsg, setSettingsMsg] = useState('')
  const [plansMsg, setPlansMsg] = useState('')
  const [listError, setListError] = useState('')

  const reload = useCallback(async () => {
    const [settingsRes, listRes] = await Promise.all([
      apiFetch('/admin/referrals/settings'),
      apiFetch('/admin/referrals?limit=50'),
    ])
    if (settingsRes.ok) {
      const s = (await settingsRes.json()) as ReferralSettings
      setSettings(s)
      setDraft(draftFromSettings(s))
      const inputs: Record<string, string> = {}
      for (const p of s.plans) {
        if (p.referralRewardCredits != null) inputs[p.code] = String(p.referralRewardCredits)
      }
      setPlanInputs(inputs)
    } else {
      setSettingsMsg(`Error: could not load settings (${settingsRes.status})`)
    }
    if (listRes.ok) {
      const data = (await listRes.json()) as AdminReferralsResponse
      setStats(data.stats)
      setRecent(data.recent)
    } else {
      setListError(`Could not load recent referrals (${listRes.status}).`)
    }
    setLoaded(true)
  }, [apiFetch])

  useEffect(() => {
    if (token) void reload()
  }, [token, reload])

  async function saveSettings() {
    if (!draft) return
    const signup = parseCredits(draft.refereeSignupCredits)
    const reward = parseCredits(draft.defaultReferrerRewardCredits)
    const maxRewarded = parseCredits(draft.maxRewardedReferralsPerUser)
    if (signup == null || reward == null || maxRewarded == null) {
      setSettingsMsg('Error: credit amounts must be whole numbers of 0 or more.')
      return
    }
    setSavingSettings(true)
    setSettingsMsg('')
    try {
      const body: ReferralSettingsPatch = {
        referralsEnabled: draft.referralsEnabled,
        refereeSignupCredits: signup,
        defaultReferrerRewardCredits: reward,
        maxRewardedReferralsPerUser: maxRewarded,
      }
      const res = await apiFetch('/admin/referrals/settings', {
        method: 'PATCH',
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { message?: string }
        setSettingsMsg(`Error: ${err.message ?? res.status}`)
        return
      }
      const updated = (await res.json()) as ReferralSettings
      setSettings((prev) => (prev ? { ...prev, ...updated } : updated))
      setDraft(draftFromSettings(updated))
      setSettingsMsg('Settings saved successfully.')
    } finally {
      setSavingSettings(false)
    }
  }

  async function savePlanRewards() {
    if (!settings) return
    setSavingPlans(true)
    setPlansMsg('')
    try {
      const planRewards = settings.plans.map((p) => {
        const raw = (planInputs[p.code] ?? '').trim()
        return { planCode: p.code, referralRewardCredits: raw === '' ? null : parseCredits(raw) }
      })
      if (planRewards.some((r) => r.referralRewardCredits == null && (planInputs[r.planCode] ?? '').trim() !== '')) {
        setPlansMsg('Error: plan rewards must be whole numbers of 0 or more.')
        return
      }
      const res = await apiFetch('/admin/referrals/settings', {
        method: 'PATCH',
        body: JSON.stringify({ planRewards } satisfies ReferralSettingsPatch),
      })
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { message?: string }
        setPlansMsg(`Error: ${err.message ?? res.status}`)
        return
      }
      const updated = (await res.json()) as ReferralSettings
      setSettings((prev) => (prev ? { ...prev, ...updated } : updated))
      setPlansMsg('Plan rewards saved.')
    } finally {
      setSavingPlans(false)
    }
  }

  if (!loaded) return <CardSkeleton rows={6} />

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Referral & Affiliate Program"
        subtitle="Manage user invite incentives, referee welcome bonuses, per-plan conversion kickbacks, and lifetime referral caps."
      />

      {/* Stats Grid */}
      {stats && (
        <StatGrid>
          <StatCard
            label="Total Invites"
            value={stats.totalReferred.toLocaleString()}
            icon={<Users className="w-4 h-4 text-sky-400" />}
            tone="blue"
          />
          <StatCard
            label="Rewarded Conversions"
            value={stats.totalRewarded.toLocaleString()}
            icon={<Award className="w-4 h-4 text-emerald-400" />}
            tone="green"
          />
          <StatCard
            label="Bonus Credits to Referees"
            value={stats.creditsGrantedToReferees.toLocaleString()}
            hint="Welcome credits granted"
            icon={<Gift className="w-4 h-4 text-purple-400" />}
            tone="purple"
          />
          <StatCard
            label="Credits Earned by Referrers"
            value={stats.creditsGrantedToReferrers.toLocaleString()}
            hint="Conversion rewards paid"
            icon={<Coins className="w-4 h-4 text-amber-400" />}
            tone="amber"
          />
        </StatGrid>
      )}

      {/* Program Settings */}
      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-white/10 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white font-sans m-0">Program Rule Settings</h3>
              <p className="text-xs text-slate-400 font-sans mt-0.5 m-0">Global rules governing credits and caps.</p>
            </div>
          </div>
          {canEditReferrals && (
            <button
              className="btn-primary text-xs py-2 px-4"
              disabled={savingSettings || !draft}
              onClick={saveSettings}
            >
              {savingSettings ? 'Saving…' : 'Save Rules'}
            </button>
          )}
        </div>

        {draft && (
          <fieldset disabled={!canEditReferrals} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 border-0 p-0 m-0 disabled:opacity-80">
            <Field label="Referrals State">
              <label className="flex items-center gap-2.5 cursor-pointer h-10 text-xs font-mono text-slate-200">
                <input
                  type="checkbox"
                  className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                  checked={draft.referralsEnabled}
                  onChange={(e) => setDraft({ ...draft, referralsEnabled: e.target.checked })}
                />
                <span>{draft.referralsEnabled ? 'Enabled (Accepting)' : 'Disabled (Paused)'}</span>
              </label>
            </Field>

            <Field label="Friend Signup Bonus (Credits)">
              <input
                type="number"
                min={0}
                step={1}
                className="admin-input w-full font-mono text-xs"
                value={draft.refereeSignupCredits}
                onChange={(e) => setDraft({ ...draft, refereeSignupCredits: e.target.value })}
              />
            </Field>

            <Field label="Default Referrer Reward (Credits)">
              <input
                type="number"
                min={0}
                step={1}
                className="admin-input w-full font-mono text-xs"
                value={draft.defaultReferrerRewardCredits}
                onChange={(e) => setDraft({ ...draft, defaultReferrerRewardCredits: e.target.value })}
              />
            </Field>

            <Field label="Max Paid Referrals / User (0=∞)">
              <input
                type="number"
                min={0}
                step={1}
                className="admin-input w-full font-mono text-xs"
                value={draft.maxRewardedReferralsPerUser}
                onChange={(e) => setDraft({ ...draft, maxRewardedReferralsPerUser: e.target.value })}
              />
            </Field>
          </fieldset>
        )}

        {settingsMsg && (
          <div>
            <span
              className={`text-xs font-mono px-2 py-0.5 rounded border ${
                settingsMsg.startsWith('Error')
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {settingsMsg}
            </span>
          </div>
        )}
      </div>

      {/* Plan-Specific Override Rewards */}
      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-white/10 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-400">
              <Gift className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white font-sans m-0">Per-Plan Referrer Reward Overrides</h3>
              <p className="text-xs text-slate-400 font-sans mt-0.5 m-0">
                Grant custom credit bonuses when an invited friend purchases specific plans.
              </p>
            </div>
          </div>
          {canEditReferrals && (
            <button
              className="btn-primary text-xs py-2 px-4"
              disabled={savingPlans || !settings}
              onClick={savePlanRewards}
            >
              {savingPlans ? 'Saving…' : 'Save Plan Rewards'}
            </button>
          )}
        </div>

        {settings && settings.plans.length > 0 ? (
          <div className="table-scroll au-table-wrap au-paper border border-white/10 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                  <th className="py-2.5 px-3">Plan</th>
                  <th className="py-2.5 px-3">Monthly Price</th>
                  <th className="py-2.5 px-3">Reward Override (Credits)</th>
                  <th className="py-2.5 px-3 text-right">Effective Bounty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-sans">
                {settings.plans.map((p: ReferralPlanReward) => {
                  const raw = (planInputs[p.code] ?? '').trim()
                  const effective = raw === '' ? p.referralRewardCredits ?? settings.defaultReferrerRewardCredits : parseCredits(raw)
                  return (
                    <tr key={p.code} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-3">
                        <strong className="text-white">{p.name}</strong>{' '}
                        <span className="font-mono text-slate-400 text-[11px]">({p.code})</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">{usd(p.priceCents)}</td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          step={1}
                          disabled={!canEditReferrals}
                          className="admin-input font-mono text-xs w-48 disabled:opacity-60"
                          placeholder={`${settings.defaultReferrerRewardCredits} (default)`}
                          value={planInputs[p.code] ?? ''}
                          onChange={(e) => setPlanInputs((prev) => ({ ...prev, [p.code]: e.target.value }))}
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-400 font-semibold">
                        {effective == null ? '—' : `${effective.toLocaleString()} credits`}
                        {raw === '' && p.referralRewardCredits != null && (
                          <span className="text-slate-400 text-[10px] font-normal"> (override)</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState>No plans configured yet.</EmptyState>
        )}

        {plansMsg && (
          <div>
            <span
              className={`text-xs font-mono px-2 py-0.5 rounded border ${
                plansMsg.startsWith('Error')
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {plansMsg}
            </span>
          </div>
        )}
      </div>

      {/* Recent Referral Activity */}
      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
            <Users className="w-4 h-4 text-emerald-400" />
            <span>Recent Referrals Log</span>
          </div>
        </div>

        {listError && <div className="text-xs font-mono text-rose-400">{listError}</div>}

        {!listError && recent.length === 0 ? (
          <EmptyState>No referral activity recorded yet.</EmptyState>
        ) : (
          !listError && (
            <div className="table-scroll au-table-wrap au-paper border border-white/10 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                    <th className="py-2.5 px-3">Referrer</th>
                    <th className="py-2.5 px-3">Referred Friend</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Signed Up</th>
                    <th className="py-2.5 px-3">Rewarded Date</th>
                    <th className="py-2.5 px-3">Credits Paid</th>
                    <th className="py-2.5 px-3">Plan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-sans">
                  {recent.map((r: AdminReferralRow) => (
                    <tr key={r.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-3 font-medium text-white">{r.referrerName}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-200">{r.refereeName}</td>
                      <td className="py-2.5 px-3">
                        <Badge tone={r.status === 'rewarded' ? 'active' : 'default'} dot>
                          {r.status === 'rewarded' ? 'Rewarded' : 'Registered'}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-400">{fmtDateTime(r.createdAt)}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-400">
                        {r.rewardedAt ? fmtDateTime(r.rewardedAt) : '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-emerald-400 font-semibold">
                        {r.referrerRewardCredits != null ? `+${r.referrerRewardCredits.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">
                        {r.rewardedPlanCode ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </div>
  )
}
