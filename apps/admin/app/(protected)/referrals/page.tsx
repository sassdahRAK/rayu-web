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
} from '../../../../../packages/shared/src/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import type {
  AdminReferralRow,
  AdminReferralsResponse,
  ReferralPlanReward,
  ReferralSettings,
  ReferralSettingsPatch,
} from '../../types'

const inputStyle: React.CSSProperties = {
  padding: '0.5rem 0.7rem',
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 6,
  color: 'inherit',
  fontSize: '0.9rem',
  width: '100%',
}

/** Local edit state for the settings form. Numeric fields stay as strings so a half-typed "1" isn't forced to 1 and blanks are representable. */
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

/** Non-negative integer from a text input, or null when invalid/blank. */
function parseCredits(raw: string): number | null {
  if (raw.trim() === '') return null
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n)
}

export default function AdminReferralsPage() {
  const { apiFetch, token } = useAdmin()
  const [settings, setSettings] = useState<ReferralSettings | null>(null)
  const [draft, setDraft] = useState<SettingsDraft | null>(null)
  // Per-plan override inputs, keyed by plan code. '' = inherit default (sent as null).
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
      // Blank input = inherit; only show an explicit value when an override exists.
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
      setSettingsMsg('Saved.')
    } finally {
      setSavingSettings(false)
    }
  }

  async function savePlanRewards() {
    if (!settings) return
    setSavingPlans(true)
    setPlansMsg('')
    try {
      // Every plan is sent: a filled input sets the override, a blank one
      // sends null to clear it and fall back to the default reward.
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
      setPlansMsg('Saved.')
    } finally {
      setSavingPlans(false)
    }
  }

  function statusBadge(status: string) {
    return status === 'rewarded' ? <Badge tone="active">Rewarded</Badge> : <Badge>Signed up</Badge>
  }

  if (!loaded) return <CardSkeleton rows={6} />

  return (
    <div>
      <SectionHeader
        title="Referrals"
        subtitle="Configure the invite program: the friend's signup bonus, what a referrer earns on their invitee's first plan purchase (default + per-plan overrides), and the cap on rewarded referrals per user."
      />

      {/* Settings */}
      <Panel title="Program settings" style={{ marginBottom: '1.5rem' }}>
        {draft && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
            <Field label="Referrals enabled">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', height: 38 }}>
                <input
                  type="checkbox"
                  checked={draft.referralsEnabled}
                  onChange={(e) => setDraft({ ...draft, referralsEnabled: e.target.checked })}
                />
                {draft.referralsEnabled ? 'Live — invites are accepted' : 'Off — invites are ignored'}
              </label>
            </Field>
            <Field label="Friend signup bonus (credits)">
              <input
                type="number"
                min={0}
                step={1}
                className="admin-input"
                style={inputStyle}
                value={draft.refereeSignupCredits}
                onChange={(e) => setDraft({ ...draft, refereeSignupCredits: e.target.value })}
              />
            </Field>
            <Field label="Default referrer reward (credits)">
              <input
                type="number"
                min={0}
                step={1}
                className="admin-input"
                style={inputStyle}
                value={draft.defaultReferrerRewardCredits}
                onChange={(e) => setDraft({ ...draft, defaultReferrerRewardCredits: e.target.value })}
              />
            </Field>
            <Field label="Max paid referrals per user (0 = unlimited)">
              <input
                type="number"
                min={0}
                step={1}
                className="admin-input"
                style={inputStyle}
                value={draft.maxRewardedReferralsPerUser}
                onChange={(e) => setDraft({ ...draft, maxRewardedReferralsPerUser: e.target.value })}
              />
            </Field>
          </div>
        )}
        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button className="btn-primary" disabled={savingSettings || !draft} onClick={saveSettings}>
            {savingSettings ? 'Saving…' : 'Save settings'}
          </button>
          {settingsMsg && (
            <span style={{ fontSize: '0.85rem', color: settingsMsg.startsWith('Error') ? 'var(--red)' : 'var(--green)' }}>
              {settingsMsg}
            </span>
          )}
        </div>
      </Panel>

      {/* Per-plan reward overrides */}
      <Panel title="Per-plan referrer rewards" style={{ marginBottom: '1.5rem' }}>
        {settings && settings.plans.length > 0 ? (
          <TableScroll>
            <table>
              <thead>
                <tr><th>Plan</th><th>Price</th><th>Reward override (credits)</th><th>Effective</th></tr>
              </thead>
              <tbody>
                {settings.plans.map((p: ReferralPlanReward) => {
                  const raw = (planInputs[p.code] ?? '').trim()
                  const effective = raw === '' ? p.referralRewardCredits ?? settings.defaultReferrerRewardCredits : parseCredits(raw)
                  return (
                    <tr key={p.code}>
                      <td>
                        <strong>{p.name}</strong>{' '}
                        <span style={{ opacity: 0.45, fontSize: '0.8rem' }}>{p.code}</span>
                      </td>
                      <td style={{ fontFamily: 'DM Mono, monospace' }}>{usd(p.priceCents)}</td>
                      <td style={{ maxWidth: 200 }}>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          className="admin-input"
                          style={inputStyle}
                          placeholder={`${settings.defaultReferrerRewardCredits} (default)`}
                          value={planInputs[p.code] ?? ''}
                          onChange={(e) => setPlanInputs((prev) => ({ ...prev, [p.code]: e.target.value }))}
                        />
                      </td>
                      <td style={{ fontFamily: 'DM Mono, monospace' }}>
                        {effective == null ? '—' : effective.toLocaleString()}
                        {raw === '' && p.referralRewardCredits != null && (
                          <span style={{ opacity: 0.45, fontSize: '0.75rem' }}> (override)</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TableScroll>
        ) : (
          <EmptyState>No plans yet.</EmptyState>
        )}
        <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', opacity: 0.45 }}>
          Blank = use the default referrer reward. Overrides apply when the referred friend buys that plan as their first purchase.
        </div>
        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button className="btn-primary" disabled={savingPlans || !settings} onClick={savePlanRewards}>
            {savingPlans ? 'Saving…' : 'Save plan rewards'}
          </button>
          {plansMsg && (
            <span style={{ fontSize: '0.85rem', color: plansMsg.startsWith('Error') ? 'var(--red)' : 'var(--green)' }}>
              {plansMsg}
            </span>
          )}
        </div>
      </Panel>

      {/* Recent referrals + stats */}
      <Panel title="Recent referrals">
        {stats && (
          <StatGrid>
            <StatCard label="Referred signups" value={stats.totalReferred.toLocaleString()} />
            <StatCard label="Rewarded" value={stats.totalRewarded.toLocaleString()} />
            <StatCard label="Credits to referees" value={stats.creditsGrantedToReferees.toLocaleString()} hint="signup bonuses granted" />
            <StatCard label="Credits to referrers" value={stats.creditsGrantedToReferrers.toLocaleString()} hint="first-purchase rewards" />
          </StatGrid>
        )}
        {listError && (
          <p style={{ color: 'var(--red)', marginTop: '1rem', marginBottom: 0 }}>{listError}</p>
        )}
        {!listError && recent.length === 0 ? (
          <div style={{ marginTop: '1rem' }}>
            <EmptyState>No referrals yet.</EmptyState>
          </div>
        ) : (
          !listError && (
            <div style={{ marginTop: '1.25rem' }}>
              <TableScroll>
                <table>
                  <thead>
                    <tr><th>Referrer</th><th>Friend</th><th>Status</th><th>Signed up</th><th>Rewarded</th><th>Reward</th><th>Plan</th></tr>
                  </thead>
                  <tbody>
                    {recent.map((r: AdminReferralRow) => (
                      <tr key={r.id}>
                        <td>{r.referrerName}</td>
                        <td>{r.refereeName}</td>
                        <td>{statusBadge(r.status)}</td>
                        <td style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.8rem' }}>{fmtDateTime(r.createdAt)}</td>
                        <td style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.8rem' }}>{r.rewardedAt ? fmtDateTime(r.rewardedAt) : '—'}</td>
                        <td style={{ fontFamily: 'DM Mono, monospace' }}>{r.referrerRewardCredits != null ? `+${r.referrerRewardCredits.toLocaleString()}` : '—'}</td>
                        <td style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.8rem' }}>{r.rewardedPlanCode ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            </div>
          )
        )}
      </Panel>
    </div>
  )
}
