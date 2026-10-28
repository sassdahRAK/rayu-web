'use client'
export const dynamic = 'force-dynamic'

import { useCallback, useEffect, useRef, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { useRayuToken } from '@/lib/useRayuToken'

interface MyReferralRow {
  id: number
  refereeName: string
  status: 'signed_up' | 'rewarded' | string
  createdAt: string
  rewardedAt?: string | null
  referrerRewardCredits?: number | null
}

/** A promo code an admin issued to (linked to) this account. */
interface MyPromoEntry {
  id: number
  code: string
  description: string | null
  discountType: 'percent' | 'fixed'
  discountValue: number
  ownerRewardCredits: number
  redeemerRewardCredits: number
  usedCount: number
  maxRedemptions: number | null
  active: boolean
  startsAt: string | null
  endsAt: string | null
  /** e.g. https://rayucode.com/plans?promo=CODE */
  shareLink: string
  /** Sum of applied redemptions with rewards granted. */
  creditsEarned: number
}

interface MyReferralsResponse {
  referralCode: string | null
  referralLink: string | null
  enabled: boolean
  refereeSignupCredits: number
  defaultReferrerRewardCredits: number
  stats: { invitedCount: number; rewardedCount: number; creditsEarned: number }
  referrals: MyReferralRow[]
  /** Returned even when the signup-referral program is paused. */
  promoCodes: MyPromoEntry[]
}

/**
 * Derived stock/validity state. `usedCount` is the single source of truth; the
 * per-account limit is structural (1), so `maxRedemptions` is the total cap.
 */
function promoStatus(p: MyPromoEntry): { label: string; color: string; border: string; background: string } {
  if (!p.active) {
    return { label: 'Paused', color: 'var(--muted)', border: 'var(--border)', background: 'transparent' }
  }
  const now = Date.now()
  if (p.endsAt && new Date(p.endsAt).getTime() <= now) {
    return { label: 'Expired', color: 'var(--red)', border: 'var(--border)', background: 'transparent' }
  }
  if (p.maxRedemptions != null && p.usedCount >= p.maxRedemptions) {
    return { label: 'Out of stock', color: 'var(--red)', border: 'var(--border)', background: 'transparent' }
  }
  if (p.startsAt && new Date(p.startsAt).getTime() > now) {
    return { label: 'Scheduled', color: 'var(--muted)', border: 'var(--border)', background: 'transparent' }
  }
  return { label: 'Active', color: 'var(--green)', border: 'var(--border-bright)', background: 'var(--green-glow)' }
}

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="card" style={{ padding: '1.1rem 1.25rem' }}>
      <div style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.55, marginBottom: 8 }}>{label}</div>
      <div style={{ fontFamily: 'DM Mono, monospace', fontSize: '1.7rem', fontWeight: 700, lineHeight: 1.1 }}>{value.toLocaleString()}</div>
    </div>
  )
}

export default function ReferralsPage() {
  const { token, authError, status } = useRayuToken()
  const [data, setData] = useState<MyReferralsResponse | null>(null)
  const [loadError, setLoadError] = useState('')
  const [copied, setCopied] = useState(false)
  // Per-promo copied feedback, separate from the referral-link `copied` flag
  // above so one section's toast never lights up the other's buttons.
  const [promoCopied, setPromoCopied] = useState<{ id: number; kind: 'link' | 'code' } | null>(null)
  const promoCopyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (promoCopyTimer.current) clearTimeout(promoCopyTimer.current)
  }, [])

  const load = useCallback(async () => {
    if (!token) return
    try {
      const res = await fetch(apiUrl('/me/referrals'), {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        setLoadError(`Could not load your referrals (${res.status}).`)
        return
      }
      setData((await res.json()) as MyReferralsResponse)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err))
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  async function copyLink() {
    if (!data?.referralLink) return
    try {
      await navigator.clipboard.writeText(data.referralLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable (permissions/insecure context) — the link stays
      // selectable in the read-only input.
    }
  }

  async function copyPromo(id: number, kind: 'link' | 'code', text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setPromoCopied({ id, kind })
      if (promoCopyTimer.current) clearTimeout(promoCopyTimer.current)
      promoCopyTimer.current = setTimeout(() => setPromoCopied(null), 2000)
    } catch {
      // Clipboard unavailable — the share link stays selectable in the input
      // and the code is still visible on the card.
    }
  }

  // Authenticate the same way /dashboard does: a valid `rayu_session` in
  // localStorage is sufficient. NextAuth's `unauthenticated` status must NOT
  // gate this page — an email/password user holds a Rayu session but has no
  // NextAuth cookie, and would otherwise be wrongly told to sign in.
  if (status === 'loading') {
    return (
      <main className="container">
        <span className="section-eyebrow">REFERRALS</span>
        <h1 style={{ marginTop: '0.5rem' }}>Invite friends, earn credits</h1>
        <p style={{ opacity: 0.5 }}>Loading…</p>
      </main>
    )
  }
  if (authError) {
    return (
      <main className="container">
        <span className="section-eyebrow">REFERRALS</span>
        <h1 style={{ marginTop: '0.5rem' }}>Invite friends, earn credits</h1>
        <p style={{ color: 'var(--red)' }}>{authError}</p>
      </main>
    )
  }
  if (!token) {
    return (
      <main className="container">
        <span className="section-eyebrow">REFERRALS</span>
        <h1 style={{ marginTop: '0.5rem' }}>Invite friends, earn credits</h1>
        <p style={{ opacity: 0.6 }}>Please sign in to view your referrals.</p>
      </main>
    )
  }

  const enabled = data?.enabled ?? false

  return (
    <main className="container">
      <span className="section-eyebrow">REFERRALS</span>
      <h1 style={{ marginTop: '0.5rem', marginBottom: '0.75rem' }}>Invite friends, earn credits</h1>
      {/* Only promise credits once the program is known to be live. */}
      {(!data || enabled) && (
        <p style={{ maxWidth: 640, marginTop: 0, opacity: 0.65, lineHeight: 1.7 }}>
          Share your personal link — your friend gets{' '}
          <strong>{(data?.refereeSignupCredits ?? 0).toLocaleString()} free credits</strong> instantly
          when they sign up, and you earn credits when they make their first plan purchase.
        </p>
      )}

      {loadError && <p style={{ color: 'var(--red)' }}>{loadError}</p>}
      {!data && !loadError && <p style={{ opacity: 0.5 }}>Loading…</p>}

      {/* The user's own code/link is ALWAYS shown when we have it, whether or not
          the program is currently accepting signups: it is their permanent invite
          handle, and hiding it is exactly why nobody could find their referral. */}
      {data && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              readOnly
              value={data.referralLink ?? ''}
              placeholder={data.referralCode ? undefined : 'Your referral code is not ready yet'}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Your referral link"
              // Explicit colours: there is no global input styling on the site,
              // so a bare input renders as a white box with unreadable text.
              style={{
                flex: '1 1 320px',
                padding: '0.7rem 0.9rem',
                fontFamily: 'DM Mono, monospace',
                fontSize: '0.88rem',
                background: 'var(--bg3)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: 8,
              }}
            />
            <button className="btn-primary" onClick={() => void copyLink()} disabled={!data.referralLink}>
              {copied ? 'Copied!' : 'Copy link'}
            </button>
          </div>
          {data.referralCode && (
            <div style={{ marginTop: '0.6rem', fontSize: '0.78rem', opacity: 0.45 }}>
              Your code: <span style={{ fontFamily: 'DM Mono, monospace' }}>{data.referralCode}</span>
            </div>
          )}
        </div>
      )}

      {/* Paused notice — says the link works but the bonus is off, instead of
          hiding the link entirely. */}
      {data && !enabled && (
        <div className="card" style={{ borderColor: 'var(--border)', padding: '1.25rem 1.5rem', marginTop: '1rem' }}>
          <p style={{ margin: 0, opacity: 0.7 }}>
            <strong>The referral program is paused.</strong> Your link above still works, but new
            signups and rewards are not being paid out while it is off.
          </p>
          <p style={{ margin: '0.4rem 0 0', fontSize: '0.85rem', opacity: 0.45 }}>
            This can be switched back on at any time.
          </p>
        </div>
      )}

      {data && enabled && (
        <>
          {/* STATS */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem', margin: '1.5rem 0' }}>
            <StatTile label="Friends invited" value={data.stats.invitedCount} />
            <StatTile label="Earned rewards" value={data.stats.rewardedCount} />
            <StatTile label="Credits earned" value={data.stats.creditsEarned} />
          </div>

          {/* HOW IT WORKS */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ fontFamily: 'Orbitron, sans-serif', fontSize: '0.95rem', letterSpacing: '0.04em', marginBottom: '0.9rem' }}>How it works</div>
            <ol style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 2, fontSize: '0.9rem', opacity: 0.75 }}>
              <li>Share your link with a friend.</li>
              <li>
                They sign up and instantly get{' '}
                <strong>{data.refereeSignupCredits.toLocaleString()} free credits</strong>.
              </li>
              <li>
                When they make their first plan purchase, you earn{' '}
                <strong>{data.defaultReferrerRewardCredits.toLocaleString()} credits</strong>{' '}
                (some plans may pay a different reward).
              </li>
            </ol>
          </div>

          {/* HISTORY */}
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.9rem' }}>
              <span style={{ fontFamily: 'Orbitron, sans-serif', fontSize: '0.95rem', letterSpacing: '0.04em' }}>Your referrals</span>
              {data.referrals.length > 0 && <span style={{ fontSize: '0.72rem', opacity: 0.4 }}>{data.referrals.length} total</span>}
            </div>
            {data.referrals.length === 0 ? (
              <p style={{ opacity: 0.5 }}>No referrals yet.</p>
            ) : (
              <table>
                <thead>
                  <tr><th>Friend</th><th>Signed up</th><th>Status</th><th>Reward</th></tr>
                </thead>
                <tbody>
                  {data.referrals.map((r) => {
                    const rewarded = r.status === 'rewarded'
                    return (
                      <tr key={r.id}>
                        <td>{r.refereeName}</td>
                        <td style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.8rem' }}>{new Date(r.createdAt).toLocaleDateString()}</td>
                        <td>
                          {rewarded ? (
                            <span style={{
                              padding: '3px 9px',
                              borderRadius: 5,
                              fontSize: '0.72rem',
                              color: 'var(--green)',
                              border: '1px solid var(--border-bright)',
                              background: 'var(--green-glow)',
                            }}>
                              Rewarded
                            </span>
                          ) : (
                            <>
                              <span className="badge">Signed up</span>
                              <div style={{ marginTop: '0.35rem', fontSize: '0.72rem', opacity: 0.45 }}>
                                Reward when they make their first paid plan purchase.
                              </div>
                            </>
                          )}
                        </td>
                        <td style={{ fontFamily: 'DM Mono, monospace' }}>
                          {rewarded && r.referrerRewardCredits != null ? `+${r.referrerRewardCredits.toLocaleString()}` : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {/* PROMO CODES — issued to this account by Rayu. Rendered outside the
          `enabled` block above: codes are a separate program and keep working
          while the signup-referral program is paused. Only code/link/counts are
          shown — never redeemer identities. */}
      {data && !!data.promoCodes?.length && (
        <section style={{ marginTop: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <span style={{ fontFamily: 'Orbitron, sans-serif', fontSize: '0.95rem', letterSpacing: '0.04em' }}>Your promo codes</span>
            <span style={{ fontSize: '0.72rem', opacity: 0.4 }}>{data.promoCodes.length} total</span>
          </div>
          <p style={{ margin: '0 0 1rem', maxWidth: 640, fontSize: '0.85rem', opacity: 0.55, lineHeight: 1.7 }}>
            Codes are issued by Rayu. Buyers get the discount at checkout, and you earn credits
            after a real paid purchase.
          </p>
          <div style={{ display: 'grid', gap: '1rem' }}>
            {data.promoCodes.map((p) => {
              const status = promoStatus(p)
              const discount =
                p.discountType === 'fixed'
                  ? `$${(p.discountValue / 100).toFixed(2)} off`
                  : `${p.discountValue}% off`
              const usage =
                p.maxRedemptions != null
                  ? `${p.usedCount.toLocaleString()} / ${p.maxRedemptions.toLocaleString()}`
                  : `${p.usedCount.toLocaleString()} used (unlimited)`
              const linkCopied = promoCopied?.id === p.id && promoCopied.kind === 'link'
              const codeCopied = promoCopied?.id === p.id && promoCopied.kind === 'code'
              return (
                <div key={p.id} className="card" style={{ padding: '1.25rem 1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: 'DM Mono, monospace', fontSize: '1.05rem', fontWeight: 700 }}>{p.code}</span>
                    <span style={{
                      padding: '3px 9px',
                      borderRadius: 5,
                      fontSize: '0.72rem',
                      color: status.color,
                      border: `1px solid ${status.border}`,
                      background: status.background,
                    }}>
                      {status.label}
                    </span>
                    <span style={{ fontSize: '0.82rem', opacity: 0.6 }}>{discount}</span>
                  </div>
                  {p.description && (
                    <p style={{ margin: '0.5rem 0 0', fontSize: '0.88rem', opacity: 0.7, lineHeight: 1.6 }}>
                      {p.description}
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginTop: '0.75rem', fontSize: '0.82rem', opacity: 0.65 }}>
                    <span>
                      Usage:{' '}
                      <strong style={{ fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>{usage}</strong>
                    </span>
                    <span>
                      Credits earned:{' '}
                      <strong style={{ fontFamily: 'DM Mono, monospace', fontWeight: 600 }}>
                        {(p.creditsEarned ?? 0).toLocaleString()}
                      </strong>
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.9rem' }}>
                    <input
                      type="text"
                      readOnly
                      value={p.shareLink}
                      onFocus={(e) => e.currentTarget.select()}
                      aria-label={`Share link for promo code ${p.code}`}
                      // Explicit colours, matching the referral link above: there
                      // is no global input styling on the site.
                      style={{
                        flex: '1 1 320px',
                        padding: '0.6rem 0.8rem',
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.82rem',
                        background: 'var(--bg3)',
                        color: 'var(--text)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                      }}
                    />
                    <button className="btn-primary" onClick={() => void copyPromo(p.id, 'link', p.shareLink)}>
                      {linkCopied ? 'Copied!' : 'Copy Link'}
                    </button>
                    <button className="btn-ghost" onClick={() => void copyPromo(p.id, 'code', p.code)}>
                      {codeCopied ? 'Copied!' : 'Copy Code'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </main>
  )
}
