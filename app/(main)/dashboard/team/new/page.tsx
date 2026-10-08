'use client'
export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { apiUrl } from '@/lib/config'
import { isValidSlug, normalizeDomainInput, slugify } from '@/lib/team'
import { useRayuToken } from '@/lib/useRayuToken'

/**
 * Create-a-team form. The slug is derived from the name but stays editable, and
 * both the slug and the SSO domain are validated with the SAME rules the backend
 * enforces (lib/team) so a mistake is caught before a round trip.
 */
export default function NewTeamPage() {
  const router = useRouter()
  const { token, status } = useRayuToken()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [domain, setDomain] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const effectiveSlug = slugEdited ? slug : slugify(name)
  const slugOk = effectiveSlug === '' || isValidSlug(effectiveSlug)
  const canSubmit = !!token && name.trim().length > 0 && isValidSlug(effectiveSlug) && !busy

  async function submit() {
    if (!token) return
    setBusy(true)
    setError('')
    try {
      const body: Record<string, string> = { name: name.trim(), slug: effectiveSlug }
      const normalized = normalizeDomainInput(domain)
      if (normalized) body.ssoDomain = normalized
      const res = await fetch(apiUrl('/organizations'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const e = (await res.json().catch(() => ({}))) as { message?: string | string[] }
        const msg = Array.isArray(e.message) ? e.message.join(', ') : e.message
        setError(msg ?? `Could not create the team (${res.status})`)
        return
      }
      const team = (await res.json()) as { slug: string }
      // Straight to the team page, where an eligible personal plan can be
      // transferred or a new team plan/PAYG balance can be purchased.
      router.push(`/dashboard/team/${team.slug}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const cardClass =
    "relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]"
  const inputClass =
    "bg-[var(--bg3)] border border-[var(--border)] text-[var(--text)] rounded-lg px-[0.8rem] py-[0.6rem] font-['Times_New_Roman',serif] text-[1.08rem] [transition:border-color_0.15s_ease,box-shadow_0.15s_ease] focus:outline-none focus:border-[var(--green)] focus:shadow-[0_0_0_3px_var(--green-glow)]"
  const eyebrowClass =
    "font-['Times_New_Roman',monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]"

  // Auth here is a valid `rayu_session` in localStorage (see lib/useRayuToken):
  // an email/password user has one but no NextAuth cookie, so NextAuth's
  // `unauthenticated` status must NOT gate this page. Wait for the session
  // lookup to resolve, then only gate on the actual Rayu token.
  if (status === 'loading') {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className={eyebrowClass}>TEAM</span>
        <h1 className="mt-2">Create a team</h1>
        <p className="opacity-60">Loading…</p>
      </main>
    )
  }

  if (!token) {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className={eyebrowClass}>TEAM</span>
        <h1 className="mt-2">Create a team</h1>
        <p className="opacity-60">Please sign in first.</p>
      </main>
    )
  }

  return (
    <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16 !max-w-[680px]">
      <div className="mb-6">
        <span className={eyebrowClass}>TEAM</span>
        <h1 className="mt-2 mb-[0.35rem]">Create a team</h1>
        <p className="opacity-60 m-0">
          You become the team admin. Nothing is charged yet. On the next screen you can
          transfer your active personal plan with its original expiry, buy a team plan,
          or add permanent team PAYG credit.
        </p>
      </div>

      {error && (
        <div className={`${cardClass} mb-5 !border-[var(--red)] !bg-[rgba(255,51,102,0.05)]`}>
          <p className="text-[var(--red)] m-0">{error}</p>
        </div>
      )}

      <div className={`${cardClass} grid gap-[1.1rem]`}>
        <label className="grid gap-1.5">
          <span className="text-[0.8rem] opacity-70">Team name</span>
          <input
            className={inputClass}
            placeholder="Acme Corp"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <label className="grid gap-1.5">
          <span className="text-[0.8rem] opacity-70">Team address</span>
          <input
            className={inputClass}
            placeholder="acme-corp"
            value={effectiveSlug}
            onChange={(e) => {
              setSlugEdited(true)
              setSlug(e.target.value)
            }}
          />
          <span className="text-[0.75rem]" style={{ opacity: slugOk ? 0.45 : 1, color: slugOk ? undefined : 'var(--red)' }}>
            {slugOk
              ? `rayucode.com/dashboard/team/${effectiveSlug || '…'}`
              : '3–64 characters: lowercase letters, digits and dashes, not starting or ending with a dash'}
          </span>
        </label>

        <label className="grid gap-1.5">
          <span className="text-[0.8rem] opacity-70">
            Google Workspace domain <span className="opacity-60">(optional)</span>
          </span>
          <input
            className={inputClass}
            placeholder="company.com"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
          />
          <span className="text-[0.75rem] opacity-45">
            Anyone who signs in with a <strong>{normalizeDomainInput(domain) || '@company.com'}</strong> Google
            Workspace account joins this team automatically. Leave empty to invite people by
            email instead. Consumer domains (gmail.com and similar) cannot be used.
          </span>
        </label>

        <div className="flex gap-3 items-center">
          <button
            className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-[22px] py-2.5 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"
            disabled={!canSubmit}
            onClick={() => void submit()}
          >
            {busy ? 'Creating…' : 'Create team'}
          </button>
          <Link
            href="/dashboard/team"
            className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] px-[18px] py-[9px] text-[1.08rem] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)]"
          >
            Cancel
          </Link>
        </div>
      </div>
    </main>
  )
}
