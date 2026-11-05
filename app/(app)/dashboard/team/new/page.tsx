'use client'
export const dynamic = 'force-dynamic'

/**
 * Create-a-team form. The slug is derived from the name but stays editable, and
 * both the slug and the SSO domain are validated with the SAME rules the backend
 * enforces (lib/team) so a mistake is caught before a round trip.
 *
 * Packet C: only the chrome moved to the console's hairline primitives — every
 * validation rule, the POST /organizations call, and the redirect are unchanged.
 */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { apiUrl } from '@/lib/config'
import { isValidSlug, normalizeDomainInput, slugify } from '@/lib/team'
import { useCustomer } from '@/lib/useCustomer'
import { Button, Field, PageHeader, Skeleton, Surface } from '@/components/app/ui'

const inputClass =
  'w-full rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--primary)]'

export default function NewTeamPage() {
  const router = useRouter()
  const { token, status } = useCustomer()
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

  // Auth here is a valid `rayu_session` in localStorage (see lib/useRayuToken):
  // an email/password user has one but no NextAuth cookie, so NextAuth's
  // `unauthenticated` status must NOT gate this page. Wait for the session
  // lookup to resolve, then only gate on the actual Rayu token.
  if (status === 'loading' && !token) {
    return (
      <div className="space-y-6">
        <PageHeader title="Create a team" />
        <Skeleton h={280} />
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader title="Create a team" />
        <Surface>
          <p className="text-sm text-[var(--body)]">Please sign in first.</p>
        </Surface>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[680px] space-y-6">
      <PageHeader
        title="Create a team"
        description="You become the team admin. Nothing is charged yet. On the next screen you can transfer your active personal plan with its original expiry, buy a team plan, or add permanent team PAYG credit."
      />

      {error && (
        <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      <Surface className="space-y-5">
        <Field label="Team name">
          <input
            className={inputClass}
            placeholder="Acme Corp"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>

        <Field
          label="Team address"
          hint={
            slugOk
              ? `rayucode.com/dashboard/team/${effectiveSlug || '…'}`
              : '3–64 characters: lowercase letters, digits and dashes, not starting or ending with a dash'
          }
        >
          <input
            className={inputClass}
            placeholder="acme-corp"
            value={effectiveSlug}
            onChange={(e) => {
              setSlugEdited(true)
              setSlug(e.target.value)
            }}
            aria-invalid={!slugOk}
          />
        </Field>

        <Field
          label="Google Workspace domain (optional)"
          hint={
            <>
              Anyone who signs in with a <strong>{normalizeDomainInput(domain) || '@company.com'}</strong>{' '}
              Google Workspace account joins this team automatically. Leave empty to invite people
              with a shareable join link instead. Consumer domains (gmail.com and similar) cannot
              be used.
            </>
          }
        >
          <input
            className={inputClass}
            placeholder="company.com"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
          />
        </Field>

        <div className="flex items-center gap-3 pt-1">
          <Button onClick={() => void submit()} disabled={!canSubmit}>
            {busy ? 'Creating…' : 'Create team'}
          </Button>
          <Link
            href="/dashboard/team"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-4 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
          >
            Cancel
          </Link>
        </div>
      </Surface>
    </div>
  )
}
