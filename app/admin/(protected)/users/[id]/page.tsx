'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  Field,
  Panel,
  Skeleton,
  Tabs,
  errorText,
  fmtDate,
  fmtDateTime,
  statusTone,
  usd,
} from '@/components/admin/ui'
import PlanOverridePicker, {
  type OverridePlanOption,
} from '@/components/admin/PlanOverridePicker'
import type { BillingInterval } from '@/lib/plans'
import { useAdmin } from '../../../AdminProvider'
import { StudioManagement } from '../../../StudioManagement'
import {
  ArrowLeft,
  Building2,
  User,
  Mail,
  Calendar,
  Clock,
  Shield,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Sparkles,
} from 'lucide-react'
import { AuditTable } from '@/components/admin/AuditTable'
import { UserCreditsPanel } from '@/components/admin/UserCreditsPanel'
import { UserModelUsagePanel } from '@/components/admin/UserModelUsagePanel'
import { UserBillingPanel } from '@/components/admin/UserBillingPanel'
import { UserAccessPanel } from '@/components/admin/UserAccessPanel'
import { UserModelAccessPanel } from '@/components/admin/UserModelAccessPanel'
import { UserActivityPanel } from '@/components/admin/UserActivityPanel'
import {
  CreditAdjustDialog,
  type AdjustRequest,
} from '@/components/admin/CreditAdjustDialog'
import {
  RefundDialog,
  type RefundRequest,
} from '@/components/admin/RefundDialog'
import {
  LifecycleDialog,
  TemporaryPasswordDialog,
  type LifecycleRequest,
} from '@/components/admin/LifecycleDialog'
import {
  DeleteUserDialog,
  type DeleteRequest,
} from '@/components/admin/DeleteUserDialog'
import {
  AdminUserSubscriptionItem,
  AppSettings,
  AuditList,
  DeleteMode,
  PaymentItem,
  UserAccess,
  UserActivity,
  UserBilling,
  UserCredits,
  UserDetail,
  readPlansResponse,
} from '../../../types'
import { TEAM_SLUG_RE, suggestTeamDefaults } from '../../../planOverride'

/**
 * The six sections of the user console.
 *
 * Declared outside the component so the array identity is stable — it feeds a
 * `useState` initialiser and a render loop, and rebuilding it every render would
 * make both churn for no reason.
 */
const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'credits', label: 'Credits' },
  { id: 'model-usage', label: 'Model Usage' },
  { id: 'model-access', label: 'Model Assignment' },
  { id: 'billing', label: 'Billing' },
  { id: 'access', label: 'Access' },
  { id: 'activity', label: 'Activity' },
  { id: 'audit', label: 'Audit' },
  { id: 'studio', label: 'Studio' },
] as const

type TabId = (typeof TABS)[number]['id']

export default function UserDetailPage() {
  const { apiFetch, token, can } = useAdmin()
  const canModerate = can('users.moderate')
  const canManageOrg = can('organizations.manage')
  const canDelete = can('users.delete')
  const canCredits = can('credits.manage')
  const canRefunds = can('refunds.manage')
  const canAudit = can('audit.view')
  const canStudio = can('studio.view')
  const canPlans = can('plans.view')
  const canReviewIdentity = can('model_access_requests.review')
  const params = useParams<{ id: string }>()
  const id = params.id
  const [detail, setDetail] = useState<UserDetail | null>(null)
  const [payments, setPayments] = useState<PaymentItem[]>([])
  const [planOptions, setPlanOptions] = useState<OverridePlanOption[]>([])
  const [addonPlansEnabled, setAddonPlansEnabled] = useState(false)
  const [primaryPlanScope, setPrimaryPlanScope] = useState<'personal' | 'team'>('personal')
  const [personalPlanBusy, setPersonalPlanBusy] = useState(false)
  const [teamPlanBusy, setTeamPlanBusy] = useState(false)
  const [addonPlanBusy, setAddonPlanBusy] = useState(false)
  const [newTeamName, setNewTeamName] = useState('')
  const [newTeamSlug, setNewTeamSlug] = useState('')
  const [newTeamSsoDomain, setNewTeamSsoDomain] = useState('')
  const [audit, setAudit] = useState<AuditList | null>(null)
  const [credits, setCredits] = useState<UserCredits | null>(null)
  const [billing, setBilling] = useState<UserBilling | null>(null)
  const [access, setAccess] = useState<UserAccess | null>(null)
  const [activity, setActivity] = useState<UserActivity | null>(null)
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [tab, setTab] = useState<TabId>('overview')
  const [msg, setMsg] = useState('')
  // Which credit adjustment is being confirmed, and its in-flight state.
  const [adjust, setAdjust] = useState<AdjustRequest | null>(null)
  const [adjustBusy, setAdjustBusy] = useState(false)
  const [adjustError, setAdjustError] = useState('')
  // Refund confirmation state, kept separate from credit adjustment: a refund
  // reverses a real payment, so it has its own dialog and its own typed guard.
  const [refund, setRefund] = useState<RefundRequest | null>(null)
  const [refundBusy, setRefundBusy] = useState(false)
  const [refundError, setRefundError] = useState('')
  // Lifecycle actions (sign out, revoke key, verification, password reset).
  const [lifecycle, setLifecycle] = useState<LifecycleRequest | null>(null)
  const [lifecycleBusy, setLifecycleBusy] = useState(false)
  const [lifecycleError, setLifecycleError] = useState('')
  // Held only long enough to show once; never persisted anywhere.
  const [tempPassword, setTempPassword] = useState<{
    password: string
    note: string
  } | null>(null)
  // Account removal, kept separate from the other lifecycle actions: it is the one
  // action with two modes and an irreversible variant.
  const [del, setDel] = useState<DeleteRequest | null>(null)
  const [delBusy, setDelBusy] = useState(false)
  const [delError, setDelError] = useState('')
  // Per-subscription cancel-at-period-end / immediate revoke confirmation modal.
  const [subAction, setSubAction] = useState<{
    kind: 'cancel-at-period-end' | 'revoke'
    sub: AdminUserSubscriptionItem
  } | null>(null)
  const [subActionReason, setSubActionReason] = useState('')
  const [subActionBusy, setSubActionBusy] = useState(false)
  const [subActionError, setSubActionError] = useState('')
  // Decoupled identity verification revocation modal.
  const [revokeIdOpen, setRevokeIdOpen] = useState(false)
  const [revokeIdReason, setRevokeIdReason] = useState('')
  const [revokeIdBusy, setRevokeIdBusy] = useState(false)
  const [revokeIdError, setRevokeIdError] = useState('')
  // Set after a successful removal. The page stops rendering the account panels at
  // that point — re-fetching an anonymized user would show a hollowed-out record,
  // and a hard-deleted one 404s.
  const [deleted, setDeleted] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [d, p, plans, a, c, s, b, ac, act] = await Promise.all([
      apiFetch(`/admin/users/${id}`),
      apiFetch(`/admin/users/${id}/payments`),
      canPlans ? apiFetch('/admin/plans') : Promise.resolve(null),
      canAudit ? apiFetch(`/admin/users/${id}/audit?pageSize=25`) : Promise.resolve(null),
      apiFetch(`/admin/users/${id}/credits`),
      canPlans ? apiFetch('/admin/credit-settings') : Promise.resolve(null),
      apiFetch(`/admin/users/${id}/billing`),
      apiFetch(`/admin/users/${id}/access`),
      apiFetch(`/admin/users/${id}/activity?days=30`),
    ])
    if (d.ok) {
      const loaded = (await d.json()) as UserDetail
      setDetail(loaded)
      if (!loaded.team) {
        const defaults = suggestTeamDefaults(loaded.user)
        setNewTeamName((prev) => prev || defaults.name)
        setNewTeamSlug((prev) => prev || defaults.slug)
      }
    }
    if (p.ok) setPayments(((await p.json()) as { items: PaymentItem[] }).items)
    if (plans?.ok) {
      const parsed = readPlansResponse(await plans.json())
      setAddonPlansEnabled(Boolean(parsed.addonPlansEnabled))
      setPlanOptions(
        parsed.plans.map((x) => ({
          code: x.code,
          name: x.name,
          visibility: x.visibility,
          availability: x.availability,
          planKind: x.planKind,
          isTeamPlan: x.isTeamPlan,
          stackGroup: x.stackGroup,
        })),
      )
    }
    if (a?.ok) setAudit((await a.json()) as AuditList)
    if (c.ok) setCredits((await c.json()) as UserCredits)
    if (s?.ok) setSettings((await s.json()) as AppSettings)
    if (b.ok) setBilling((await b.json()) as UserBilling)
    if (ac.ok) setAccess((await ac.json()) as UserAccess)
    if (act.ok) setActivity((await act.json()) as UserActivity)
  }, [apiFetch, id, canAudit, canPlans])

  useEffect(() => {
    setNewTeamName('')
    setNewTeamSlug('')
    setNewTeamSsoDomain('')
    setMsg('')
  }, [id])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  useEffect(() => {
    if (!canModerate && canManageOrg) {
      setPrimaryPlanScope('team')
    }
  }, [canModerate, canManageOrg])

  async function changePersonalPlan(code: string, billingInterval: BillingInterval) {
    setMsg('')
    setPersonalPlanBusy(true)
    try {
      const res = await apiFetch(`/admin/users/${id}/plan`, {
        method: 'PATCH',
        body: JSON.stringify({
          planCode: code,
          billingInterval,
          expectedPlanKind: 'base',
        }),
      })
      if (!res.ok) {
        setMsg(`Error: ${await errorText(res)}`)
        return
      }
      setMsg(`Personal base plan updated to ${code} (${billingInterval}).`)
      await load()
    } catch (e) {
      setMsg(`Error: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setPersonalPlanBusy(false)
    }
  }

  async function assignAddonPlan(code: string, billingInterval: BillingInterval) {
    setMsg('')
    setAddonPlanBusy(true)
    try {
      const res = await apiFetch(`/admin/users/${id}/plan`, {
        method: 'PATCH',
        body: JSON.stringify({
          planCode: code,
          billingInterval,
          expectedPlanKind: 'addon',
        }),
      })
      if (!res.ok) {
        setMsg(`Error: ${await errorText(res)}`)
        return
      }
      setMsg(`Add-on plan ${code} (${billingInterval}) assigned. Base and Team plans left untouched.`)
      await load()
    } catch (e) {
      setMsg(`Error: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setAddonPlanBusy(false)
    }
  }

  async function assignTeamPlan(code: string, billingInterval: BillingInterval) {
    setMsg('')
    const creatingTeam = !detail?.team
    const trimmedName = newTeamName.trim()
    const trimmedSlug = newTeamSlug.trim().toLowerCase()
    const trimmedSso = newTeamSsoDomain.trim()
    if (creatingTeam) {
      if (!trimmedName) {
        setMsg('Error: Team name is required when creating a team for this user.')
        return
      }
      if (!TEAM_SLUG_RE.test(trimmedSlug)) {
        setMsg(
          'Error: Team slug must be 3-64 characters of lowercase letters, digits, or dashes (cannot start or end with a dash).',
        )
        return
      }
    }
    setTeamPlanBusy(true)
    try {
      const res = await apiFetch(`/admin/users/${id}/team-plan`, {
        method: 'POST',
        body: JSON.stringify({
          planCode: code,
          billingInterval,
          ...(creatingTeam
            ? {
                teamName: trimmedName,
                teamSlug: trimmedSlug,
                ...(trimmedSso ? { ssoDomain: trimmedSso } : {}),
              }
            : {}),
        }),
      })
      if (!res.ok) {
        setMsg(`Error: ${await errorText(res)}`)
        return
      }
      const body = (await res.json().catch(() => ({}))) as {
        teamAssignment?: {
          organizationName: string
          organizationSlug: string
          createdOrganization: boolean
          planCode: string
          billingInterval: string
          totalCredits: number
        }
      }
      const info = body.teamAssignment
      if (info?.createdOrganization) {
        setMsg(
          `Created team "${info.organizationName}" (/${info.organizationSlug}) and assigned ${info.planCode} (${info.billingInterval}, ${info.totalCredits.toLocaleString()} pool credits).`,
        )
      } else if (info) {
        setMsg(
          `Team "${info.organizationName}" (/${info.organizationSlug}) updated to ${info.planCode} (${info.billingInterval}, ${info.totalCredits.toLocaleString()} pool credits).`,
        )
      } else {
        setMsg(`Team plan updated to ${code} (${billingInterval}).`)
      }
      await load()
    } catch (e) {
      setMsg(`Error: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setTeamPlanBusy(false)
    }
  }

  async function changeStatus(status: string) {
    setMsg('')
    const res = await apiFetch(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
    setMsg(res.ok ? 'Status updated.' : `Error (${res.status})`)
    if (res.ok) await load()
  }

  async function submitSubscriptionAction() {
    if (!subAction) return
    const reason = subActionReason.trim()
    if (!reason) {
      setSubActionError('Please enter a reason for the audit log.')
      return
    }
    setSubActionBusy(true)
    setSubActionError('')
    setMsg('')
    try {
      const endpoint =
        subAction.kind === 'revoke'
          ? `/admin/users/${id}/subscriptions/${subAction.sub.id}/revoke`
          : `/admin/users/${id}/subscriptions/${subAction.sub.id}/cancel-at-period-end`
      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      })
      if (!res.ok) {
        setSubActionError(await errorText(res))
        return
      }
      setMsg(
        subAction.kind === 'revoke'
          ? `Subscription #${subAction.sub.id} (${subAction.sub.planName}) revoked immediately. Gateway cache flushed.`
          : `Subscription #${subAction.sub.id} (${subAction.sub.planName}) scheduled to cancel at period end.`,
      )
      setSubAction(null)
      setSubActionReason('')
      await load()
    } catch (e) {
      setSubActionError(e instanceof Error ? e.message : String(e))
    } finally {
      setSubActionBusy(false)
    }
  }

  async function submitRevokeIdentityVerification() {
    const reason = revokeIdReason.trim()
    if (!reason) {
      setRevokeIdError('Please enter a reason for revoking identity verification.')
      return
    }
    setRevokeIdBusy(true)
    setRevokeIdError('')
    setMsg('')
    try {
      const res = await apiFetch(
        `/admin/model-access-requests/identity-verifications/${id}/revoke`,
        {
          method: 'POST',
          body: JSON.stringify({ reason }),
        },
      )
      if (!res.ok) {
        setRevokeIdError(await errorText(res))
        return
      }
      setMsg('Identity verification revoked. Gateway cache flushed and legacy records overridden.')
      setRevokeIdOpen(false)
      setRevokeIdReason('')
      await load()
    } catch (e) {
      setRevokeIdError(e instanceof Error ? e.message : String(e))
    } finally {
      setRevokeIdBusy(false)
    }
  }

  /**
   * Submit whichever credit adjustment is open.
   *
   * All four routes share this one handler because they share the contract that
   * matters: a mandatory reason, a server-side cap check, and an audit row written
   * in the same transaction as the balance change. The error body is surfaced
   * verbatim — a rejection here is usually "over the cap" or "adjustment disabled",
   * and both are things the operator can act on.
   */
  async function submitAdjustment(
    creditsAmount: number | undefined,
    reason: string,
  ) {
    if (!adjust) return
    setAdjustBusy(true)
    setAdjustError('')
    try {
      const routes: Record<string, { path: string; body: Record<string, unknown> }> = {
        grant: {
          path: `/admin/users/${id}/credits/grant`,
          body: { credits: creditsAmount, reason },
        },
        deduct: {
          path: `/admin/users/${id}/credits/deduct`,
          body: { credits: creditsAmount, reason },
        },
        compensate: {
          path: `/admin/users/${id}/credits/compensate`,
          body: {
            creditLedgerId: adjust.creditLedgerId,
            credits: creditsAmount,
            reason,
          },
        },
        void: {
          path: `/admin/topups/${adjust.topupId}/void`,
          body: { reason },
        },
      }
      const route = routes[adjust.kind]
      const res = await apiFetch(route.path, {
        method: 'POST',
        body: JSON.stringify(route.body),
      })
      if (!res.ok) {
        setAdjustError(await errorText(res))
        return
      }
      // A void replay reports voided:false and changes nothing; say so rather
      // than claiming success.
      if (adjust.kind === 'void') {
        const result = (await res.json()) as { voided: boolean }
        setMsg(
          result.voided
            ? 'Grant voided.'
            : 'Already voided — nothing changed.',
        )
      } else {
        const result = (await res.json()) as {
          appliedCredits: number
          balanceAfter: number
          clamped: boolean
        }
        setMsg(
          `${result.appliedCredits > 0 ? '+' : ''}${result.appliedCredits} credits applied. New balance: ${result.balanceAfter}.${
            result.clamped ? ' (clamped to the available balance)' : ''
          }`,
        )
      }
      setAdjust(null)
      await load()
    } finally {
      setAdjustBusy(false)
    }
  }

  /**
   * Claw back a paid credit purchase.
   *
   * A replay reports `clawedBack: false` — the backend guards on `status='paid'` —
   * so the message distinguishes "refunded" from "already refunded, nothing
   * changed" instead of claiming success either way.
   *
   * Dodo payments take a different route: the refund is initiated at the
   * processor and credits reverse only when Dodo's refund.succeeded webhook
   * arrives, so the message says "initiated", never "refunded".
   */
  async function submitRefund(reason: string, ref: string) {
    if (!refund) return
    setRefundBusy(true)
    setRefundError('')
    try {
      if (refund.provider === 'dodo') {
        const res = await apiFetch(
          `/admin/payments/${refund.paymentId}/refund-dodo`,
          {
            method: 'POST',
            body: JSON.stringify({ reason }),
          },
        )
        if (!res.ok) {
          setRefundError(await errorText(res))
          return
        }
        const result = (await res.json()) as {
          paymentId: number
          refundId: string
          status: string
        }
        setMsg(
          `Payment #${refund.paymentId}: refund initiated at Dodo (${result.refundId}) — credits reverse when Dodo confirms.`,
        )
        setRefund(null)
        await load()
        return
      }
      const res = await apiFetch(
        `/admin/payments/${refund.paymentId}/refund-topup`,
        {
          method: 'POST',
          body: JSON.stringify({ reason, ref: ref || undefined }),
        },
      )
      if (!res.ok) {
        setRefundError(await errorText(res))
        return
      }
      const result = (await res.json()) as {
        clawedBack: boolean
        credits: number
        topupBalance: number
      }
      setMsg(
        result.clawedBack
          ? `Refunded ${result.credits} credits. New balance: ${result.topupBalance}.`
          : 'Already refunded — nothing changed.',
      )
      setRefund(null)
      await load()
    } finally {
      setRefundBusy(false)
    }
  }

  /**
   * Run whichever lifecycle action is open.
   *
   * All five share the reason contract, so they share one handler. Each result is
   * reported specifically rather than as a generic "done": a no-op replay (key
   * already revoked, flag already set) must not read as a change, and a password
   * reset has a payload that is only ever shown once.
   */
  async function submitLifecycle(reason: string) {
    if (!lifecycle) return
    setLifecycleBusy(true)
    setLifecycleError('')
    try {
      const routes: Record<
        string,
        { path: string; method: 'POST' | 'PATCH'; body: Record<string, unknown> }
      > = {
        'force-logout': {
          path: `/admin/users/${id}/force-logout`,
          method: 'POST',
          body: { reason },
        },
        'revoke-key': {
          path: `/admin/users/${id}/api-keys/${lifecycle.keyId}/revoke`,
          method: 'POST',
          body: { reason },
        },
        'verify-email': {
          path: `/admin/users/${id}/email-verified`,
          method: 'PATCH',
          body: { emailVerified: true, reason },
        },
        'unverify-email': {
          path: `/admin/users/${id}/email-verified`,
          method: 'PATCH',
          body: { emailVerified: false, reason },
        },
        'password-reset': {
          path: `/admin/users/${id}/password-reset`,
          method: 'POST',
          body: { reason },
        },
      }
      const route = routes[lifecycle.kind]
      const res = await apiFetch(route.path, {
        method: route.method,
        body: JSON.stringify(route.body),
      })
      if (!res.ok) {
        setLifecycleError(await errorText(res))
        return
      }

      if (lifecycle.kind === 'password-reset') {
        const result = (await res.json()) as {
          temporaryPassword: string
          note: string
        }
        // Surfaced immediately and once. Not stored, not logged, not re-fetchable.
        setTempPassword({
          password: result.temporaryPassword,
          note: result.note,
        })
        setMsg('Password reset. All sessions invalidated.')
      } else if (lifecycle.kind === 'revoke-key') {
        const result = (await res.json()) as { revoked: boolean; name: string }
        setMsg(
          result.revoked
            ? `API key "${result.name}" revoked.`
            : `API key "${result.name}" was already revoked; nothing changed.`,
        )
      } else if (lifecycle.kind === 'force-logout') {
        const result = (await res.json()) as { tokenVersion: number }
        setMsg(
          `Signed out everywhere (session epoch ${result.tokenVersion}). Gateway traffic on an existing token continues until it expires.`,
        )
      } else {
        const result = (await res.json()) as {
          emailVerified: boolean
          changed: boolean
        }
        setMsg(
          result.changed
            ? `Email marked ${result.emailVerified ? 'verified' : 'unverified'}.`
            : 'Already in that state; nothing changed.',
        )
      }

      setLifecycle(null)
      await load()
    } finally {
      setLifecycleBusy(false)
    }
  }

  /**
   * Remove the account.
   *
   * On success the page switches to a terminal summary rather than reloading. A
   * reload would either show a hollowed-out anonymized record as though it were a
   * normal account, or 404 on a hard delete — neither tells the operator what
   * actually happened.
   */
  async function submitDelete(
    mode: DeleteMode,
    reason: string,
    confirmEmail: string,
  ) {
    if (!del) return
    setDelBusy(true)
    setDelError('')
    try {
      const res = await apiFetch(`/admin/users/${id}?mode=${mode}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason, confirmEmail }),
      })
      if (!res.ok) {
        setDelError(await errorText(res))
        return
      }
      const result = (await res.json()) as {
        mode: DeleteMode
        retained: { payments: number; creditLedger: number } | null
        destroyed: { payments: number; creditLedger: number } | null
        ownedOrganizations?: Array<{ name: string }>
      }
      setDel(null)
      const teams = result.ownedOrganizations ?? []
      setDeleted(
        result.mode === 'hard'
          ? `Account hard-deleted. ${result.destroyed?.payments ?? 0} payment(s) and ${result.destroyed?.creditLedger ?? 0} ledger row(s) were destroyed — historical revenue totals have changed.`
          : `Account anonymized. Personal data erased; ${result.retained?.payments ?? 0} payment(s) and ${result.retained?.creditLedger ?? 0} ledger row(s) retained for the financial record.${
              teams.length > 0
                ? ` ⚠️ This account still administers ${teams.map((t) => t.name).join(', ')} — reassign ownership.`
                : ''
            }`,
      )
    } finally {
      setDelBusy(false)
    }
  }

  if (!detail) return <Skeleton height={300} />

  const u = detail.user

  // Terminal state after a successful removal. Deliberately replaces the whole page
  // rather than reloading it: an anonymized record would otherwise render as a
  // normal account with blank fields, which reads as a bug rather than as the
  // intended outcome.
  if (deleted) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <Link
          href="/admin/users"
          className="admin-nav-link"
          style={{ opacity: 0.7, width: 'fit-content' }}
        >
          ← Back to users
        </Link>
        <Panel title={`User #${u.id} removed`}>
          <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.7 }}>{deleted}</p>
          <p style={{ fontSize: '0.82rem', opacity: 0.6, marginBottom: 0 }}>
            The action is recorded in the{' '}
            <Link href="/admin/audit" style={{ color: 'var(--green)' }}>
              audit trail
            </Link>{' '}
            with the operator and reason.
          </p>
        </Panel>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Users</span>
        </Link>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10 flex-wrap">
          <div className="flex items-center gap-3.5 flex-wrap">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center font-mono font-bold text-emerald-400 text-lg uppercase flex-shrink-0">
              {(u.displayName || u.email || 'U').slice(0, 2)}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl font-bold text-white font-sans tracking-tight m-0">
                  {u.displayName || u.email || `User #${u.id}`}
                </h2>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                  #{u.id}
                </span>
                <Badge tone={statusTone(u.status)} dot>
                  {u.status}
                </Badge>
                {u.role === 'admin' && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30">
                    Administrator
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400 font-mono mt-1 flex items-center gap-3 flex-wrap">
                <span>{u.email ?? 'No email configured'}</span>
                <span>·</span>
                <span>Plan: {detail.plan ? `${detail.plan.name} (${usd(detail.plan.priceCents)}/mo)` : 'Free / Pay-as-you-go'}</span>
                {detail.team && (
                  <>
                    <span>·</span>
                    <Link
                      href={`/admin/organizations/${detail.team.organizationId}`}
                      className="text-sky-300 hover:underline"
                    >
                      Team: {detail.team.name}
                      {detail.team.plan ? ` (${detail.team.plan.name})` : ' (No tier)'}
                      {' · '}
                      {detail.team.isOwner
                        ? 'Owner'
                        : detail.team.role === 'admin'
                          ? 'Admin'
                          : 'Member'}
                    </Link>
                  </>
                )}
                {(detail.subscriptions ?? []).filter((s) => s.slotKey !== 'base').length > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-emerald-300">
                      Add-ons:{' '}
                      {(detail.subscriptions ?? [])
                        .filter((s) => s.slotKey !== 'base')
                        .map((s) => s.planName)
                        .join(', ')}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 text-xs font-mono">
          <div className="p-3 rounded-xl bg-black/40 border border-white/5">
            <span className="text-slate-400 text-[11px] uppercase">Email</span>
            <div className="text-slate-200 font-semibold truncate mt-0.5">{u.email ?? '—'}</div>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/5">
            <span className="text-slate-400 text-[11px] uppercase">Display Name</span>
            <div className="text-slate-200 font-semibold truncate mt-0.5">{u.displayName ?? '—'}</div>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/5">
            <span className="text-slate-400 text-[11px] uppercase">Role</span>
            <div className="text-slate-200 font-semibold uppercase mt-0.5">{u.role}</div>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/5">
            <span className="text-slate-400 text-[11px] uppercase">Status</span>
            <div className="mt-0.5"><Badge tone={statusTone(u.status)}>{u.status}</Badge></div>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/5">
            <span className="text-slate-400 text-[11px] uppercase">Assigned Plan</span>
            <div className="text-emerald-400 font-semibold truncate mt-0.5">
              {detail.plan ? detail.plan.name : 'None'}
            </div>
            {detail.team?.plan && (
              <div
                className={`text-[10px] truncate ${
                  detail.team.status === 'active' ? 'text-sky-300' : 'text-amber-300'
                }`}
              >
                Team: {detail.team.plan.name}
                {detail.team.status !== 'active' ? ` (${detail.team.status})` : ''}
              </div>
            )}
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/5">
            <span className="text-slate-400 text-[11px] uppercase">Joined</span>
            <div className="text-slate-200 font-semibold mt-0.5">{fmtDate(u.createdAt)}</div>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/5">
            <span className="text-slate-400 text-[11px] uppercase">Last Active</span>
            <div className="text-slate-200 font-semibold mt-0.5">{fmtDateTime(u.lastActiveAt)}</div>
          </div>
        </div>
      </div>

      {/* The identity header above stays OUTSIDE the tabs: who this account is
          remains relevant whichever section is open, and re-reading it after every
          tab switch is what makes a tabbed console tiring to use. */}
      <Tabs
        tabs={TABS.filter((t) => {
          if (t.id === 'audit') return canAudit
          if (t.id === 'studio') return canStudio
          return true
        }).map((t) => ({ ...t }))}
        active={tab}
        onChange={(id) => setTab(id as TabId)}
      />

      {msg && <p role="status" style={{ color: msg.startsWith('Error') ? 'var(--red)' : msg.includes('initiated') ? 'var(--warn)' : 'var(--green)', fontSize: '0.9rem' }}>{msg}</p>}
      {tab === 'studio' && canStudio && <StudioManagement userId={id} />}

      {tab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Active Subscriptions (Personal Base + Stackable Add-ons + Team) */}
          <Panel
            title={`Active subscriptions (${
              (detail.subscriptions ?? []).length +
              (detail.team?.status === 'active' &&
              detail.team.subscription?.status === 'active'
                ? 1
                : 0)
            })`}
          >
            {(detail.subscriptions ?? []).length === 0 && !detail.team ? (
              <p className="m-0 text-xs text-slate-400 font-mono">
                No active paid subscriptions (Free / Pay-as-you-go).
              </p>
            ) : (
              <div className="space-y-3">
                {detail.team && (
                  <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-4 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Building2 className="w-4 h-4 text-sky-400" />
                        <span className="font-semibold text-white text-sm">
                          {detail.team.plan?.name ?? 'Team (No tier assigned)'}
                        </span>
                        {detail.team.plan && (
                          <code className="text-[11px] text-slate-400">
                            {detail.team.plan.code}
                          </code>
                        )}
                        <Badge tone="info">
                          Team · {detail.team.isOwner ? 'Owner' : detail.team.role === 'admin' ? 'Admin' : 'Member'}
                        </Badge>
                        <Badge tone={statusTone(detail.team.status)}>
                          org: {detail.team.status}
                        </Badge>
                        {detail.team.subscription && (
                          <Badge tone={statusTone(detail.team.subscription.status)}>
                            sub: {detail.team.subscription.status}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 font-mono text-xs text-slate-300">
                        <span>
                          {detail.team.name} (/{detail.team.slug})
                          {detail.team.plan && detail.team.subscription
                            ? ` · ${usd(detail.team.plan.priceCents)}/mo · ${detail.team.subscription.billingInterval} (${detail.team.subscription.billingMonths}m)`
                            : ''}
                        </span>
                        <Link
                          href={`/admin/organizations/${detail.team.organizationId}`}
                          className="text-sky-300 hover:underline whitespace-nowrap"
                        >
                          Manage Team →
                        </Link>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Team Pool Remaining</div>
                        <div className="text-sky-300 font-semibold">
                          {detail.team.credits.remaining.toLocaleString()} / {(detail.team.credits.total + detail.team.credits.extra).toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {detail.team.credits.used.toLocaleString()} used
                          {detail.team.credits.extra > 0
                            ? ` · +${detail.team.credits.extra.toLocaleString()} extra`
                            : ''}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Term End</div>
                        <div className="text-slate-200">
                          {detail.team.subscription?.currentPeriodEnd
                            ? fmtDate(detail.team.subscription.currentPeriodEnd)
                            : '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Credit Cycle End</div>
                        <div className="text-slate-200">
                          {detail.team.subscription?.creditCycleEnd
                            ? fmtDate(detail.team.subscription.creditCycleEnd)
                            : fmtDate(detail.team.credits.periodEnd)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Billing Source</div>
                        <div className="text-slate-200 uppercase">
                          {detail.team.billingSource} ({detail.team.funding}-funded)
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {(detail.subscriptions ?? []).map((sub) => {
                  const isAddon = sub.slotKey !== 'base' || sub.planKind === 'addon'
                  const isFree = sub.planCode === 'free'
                  return (
                    <div
                      key={sub.id}
                      className="rounded-xl border border-white/10 bg-black/30 p-4 flex flex-col gap-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white text-sm">
                            {sub.planName}
                          </span>
                          <code className="text-[11px] text-slate-400">{sub.planCode}</code>
                          <Badge tone={isAddon ? 'info' : 'default'}>
                            {isAddon ? `Add-on · ${sub.slotKey}` : 'Base'}
                          </Badge>
                          <Badge tone={statusTone(sub.status)}>{sub.status}</Badge>
                          {sub.cancelAtPeriodEnd && (
                            <Badge tone="warn">Cancels at period end</Badge>
                          )}
                        </div>
                        <span className="font-mono text-xs text-slate-300">
                          #{sub.id} · {usd(sub.priceCents)}/mo · {sub.billingInterval} ({sub.billingMonths}m)
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                        <div>
                          <div className="text-[10px] uppercase text-slate-500">Credits Remaining</div>
                          <div className="text-emerald-300 font-semibold">
                            {sub.credits.remaining.toLocaleString()} / {sub.credits.allocated.toLocaleString()}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {sub.credits.used.toLocaleString()} used
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-slate-500">Term End</div>
                          <div className="text-slate-200">
                            {sub.currentPeriodEnd ? fmtDate(sub.currentPeriodEnd) : 'No expiry'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-slate-500">Credit Cycle End</div>
                          <div className="text-slate-200">
                            {sub.creditCycleEnd ? fmtDate(sub.creditCycleEnd) : '—'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-slate-500">Rail</div>
                          <div className="text-slate-200 uppercase">{sub.billingRail}</div>
                        </div>
                      </div>

                      {canModerate && !isFree && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/5">
                          <button
                            type="button"
                            className="btn-ghost text-xs py-1 px-3"
                            disabled={sub.cancelAtPeriodEnd}
                            onClick={() => {
                              setSubAction({ kind: 'cancel-at-period-end', sub })
                              setSubActionReason('')
                              setSubActionError('')
                            }}
                          >
                            {sub.cancelAtPeriodEnd
                              ? 'Already scheduled to cancel'
                              : 'Cancel at Period End'}
                          </button>
                          <button
                            type="button"
                            className="btn-ghost text-xs py-1 px-3"
                            style={{ color: 'var(--red)', borderColor: 'var(--danger-line)' }}
                            onClick={() => {
                              setSubAction({ kind: 'revoke', sub })
                              setSubActionReason('')
                              setSubActionError('')
                            }}
                          >
                            Revoke Immediately
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </Panel>

          {/* Dedicated Decoupled Identity Verification Panel */}
          <Panel title="Identity verification (decoupled from model grants)">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Status:</span>
                  {detail.identityVerification?.status === 'verified' ? (
                    <Badge tone="active">Verified</Badge>
                  ) : detail.identityVerification?.status === 'revoked' ? (
                    <Badge tone="danger">Revoked</Badge>
                  ) : (
                    <Badge tone="default">Not verified</Badge>
                  )}
                </div>
                {detail.identityVerification?.verifiedAt && (
                  <div className="text-slate-400">
                    Verified: <span className="text-slate-200">{fmtDateTime(detail.identityVerification.verifiedAt)}</span>
                    {detail.identityVerification.expiresAt
                      ? ` · Expires ${fmtDateTime(detail.identityVerification.expiresAt)}`
                      : ''}
                  </div>
                )}
                {detail.identityVerification?.revokedAt && (
                  <div className="text-rose-300">
                    Revoked: {fmtDateTime(detail.identityVerification.revokedAt)}
                    {detail.identityVerification.revokedReason
                      ? ` — ${detail.identityVerification.revokedReason}`
                      : ''}
                  </div>
                )}
                <p className="m-0 pt-1 text-[11px] text-slate-500">
                  Identity verification is stored separately from per-model grants so expiring an Add-on removes model access without creating permanent grants, and revoking ID verification overrides legacy records.
                </p>
              </div>
              {canReviewIdentity && detail.identityVerification?.status === 'verified' && (
                <button
                  type="button"
                  className="btn-ghost text-xs py-1.5 px-3"
                  style={{ color: 'var(--red)', borderColor: 'rgba(255,51,102,0.3)' }}
                  onClick={() => {
                    setRevokeIdOpen(true)
                    setRevokeIdReason('')
                    setRevokeIdError('')
                  }}
                >
                  Revoke Identity Verification
                </button>
              )}
            </div>
          </Panel>

          {canModerate || canManageOrg ? (
            <div className="space-y-6">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
                {/* Control 1: Personal Base OR Team Plan (separate selection + action button) */}
                <Panel title="Assign Personal or Team Plan">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!canModerate}
                        onClick={() => setPrimaryPlanScope('personal')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                          primaryPlanScope === 'personal'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-semibold'
                            : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                        } disabled:opacity-40`}
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>Personal Plan</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canManageOrg}
                        onClick={() => setPrimaryPlanScope('team')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                          primaryPlanScope === 'team'
                            ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 font-semibold'
                            : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                        } disabled:opacity-40`}
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>Team Plan</span>
                      </button>
                      {!canManageOrg && (
                        <span className="text-[11px] font-mono text-slate-500">
                          (Team plans require <code>organizations.manage</code>)
                        </span>
                      )}
                    </div>

                    {primaryPlanScope === 'personal' && canModerate ? (
                      <PlanOverridePicker
                        key={`personal:${detail.plan?.code ?? 'free'}`}
                        mode="personal-base"
                        currentCode={detail.plan?.code ?? 'free'}
                        plans={planOptions}
                        busy={personalPlanBusy}
                        label="Personal Base Plan"
                        submitLabel="Apply Personal Plan"
                        helperText="Replaces the user's personal Base subscription slot without touching active Add-on plans or Team memberships. Multi-month terms refresh credits every 30 days."
                        onApply={(code, interval) => changePersonalPlan(code, interval)}
                      />
                    ) : canManageOrg ? (
                      <div className="space-y-4">
                        {detail.team && !detail.team.canManagePlan ? (
                          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs font-mono text-amber-200 space-y-1.5">
                            <div className="font-semibold flex items-center gap-1.5">
                              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                              <span>
                                {detail.team.status === 'suspended'
                                  ? `Team "${detail.team.name}" (/${detail.team.slug}) is suspended.`
                                  : detail.team.isOwner
                                    ? `User owns "${detail.team.name}" (/${detail.team.slug}) without an active seat.`
                                    : `User is a regular member of "${detail.team.name}" (/${detail.team.slug}).`}
                              </span>
                            </div>
                            <p className="m-0 text-amber-200/80">
                              {detail.team.status === 'suspended'
                                ? 'Resume the suspended team before assigning or changing its team plan.'
                                : detail.team.isOwner
                                  ? 'Manage this team directly on its organization console.'
                                  : 'Accounts can belong to only one active team. Remove this user from that team first, or change that team\'s plan on its organization console.'}
                            </p>
                            <Link
                              href={`/admin/organizations/${detail.team.organizationId}`}
                              className="inline-block text-sky-300 hover:underline pt-1"
                            >
                              Open Team Console →
                            </Link>
                          </div>
                        ) : detail.team ? (
                          <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 px-3.5 py-2.5 text-xs font-mono flex flex-wrap items-center justify-between gap-2">
                            <span className="text-slate-300">
                              Target team:{' '}
                              <strong className="text-white">{detail.team.name}</strong>{' '}
                              <span className="text-slate-400">(/{detail.team.slug})</span>
                              {detail.team.plan
                                ? ` · Current: ${detail.team.plan.name}`
                                : ' · No tier yet'}
                            </span>
                            <Link
                              href={`/admin/organizations/${detail.team.organizationId}`}
                              className="text-sky-300 hover:underline"
                            >
                              Manage / Renew →
                            </Link>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-white/10 bg-black/30 p-3.5 space-y-3">
                            <div className="text-[11px] font-mono text-slate-300">
                              This user does not own a team yet. Assigning a Team plan will create a new team owned by this user and activate the selected tier immediately.
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <Field label="New team name">
                                <input
                                  type="text"
                                  className="admin-input w-full text-sm"
                                  value={newTeamName}
                                  disabled={teamPlanBusy}
                                  placeholder="e.g. Acme Engineering"
                                  onChange={(e) => setNewTeamName(e.target.value)}
                                />
                              </Field>
                              <Field label="Team slug (URL address)">
                                <input
                                  type="text"
                                  className="admin-input w-full text-sm font-mono"
                                  value={newTeamSlug}
                                  disabled={teamPlanBusy}
                                  placeholder="e.g. acme-team"
                                  onChange={(e) =>
                                    setNewTeamSlug(
                                      e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                                    )
                                  }
                                />
                              </Field>
                            </div>
                            <Field label="SSO domain (optional, leave blank for invite-only)">
                              <input
                                type="text"
                                className="admin-input w-full text-sm font-mono"
                                value={newTeamSsoDomain}
                                disabled={teamPlanBusy}
                                placeholder="company.com"
                                onChange={(e) => setNewTeamSsoDomain(e.target.value)}
                              />
                            </Field>
                            {newTeamSlug && !TEAM_SLUG_RE.test(newTeamSlug.trim().toLowerCase()) && (
                              <div className="text-[11px] font-mono text-rose-300">
                                Slug must be 3–64 lowercase letters, digits, or dashes (cannot start or end with a dash).
                              </div>
                            )}
                          </div>
                        )}

                        <PlanOverridePicker
                          key={`team:${detail.team?.organizationId ?? 'new'}:${detail.team?.plan?.code ?? ''}`}
                          mode="team"
                          currentCode={detail.team?.plan?.code ?? ''}
                          plans={planOptions}
                          busy={teamPlanBusy}
                          disabled={Boolean(detail.team && !detail.team.canManagePlan)}
                          submitDisabled={
                            !detail.team &&
                            (!newTeamName.trim() ||
                              !TEAM_SLUG_RE.test(newTeamSlug.trim().toLowerCase()))
                          }
                          label="Team Plan"
                          submitLabel={
                            detail.team ? 'Apply Team Plan' : 'Create Team & Apply Plan'
                          }
                          helperText="Team plans are stored on the user's Organization subscription and shared credit pool (never inside personal subscriptions). Unused team pool credits carry forward; personal Add-ons remain untouched."
                          onApply={(code, interval) => assignTeamPlan(code, interval)}
                        />
                      </div>
                    ) : null}
                  </div>
                </Panel>

                {/* Control 2: Dedicated Add-on Plan Assignment (separate selection + action button) */}
                {canModerate && (
                  <Panel title="Assign Add-on Plan (stackable)">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                        <span className="inline-flex items-center gap-1.5 text-emerald-300">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Stacks alongside Personal Base and Team plans</span>
                        </span>
                        <span className="text-slate-400">
                          Active add-ons:{' '}
                          <strong className="text-slate-200">
                            {(detail.subscriptions ?? []).filter((s) => s.slotKey !== 'base').length}
                          </strong>
                        </span>
                      </div>

                      {!addonPlansEnabled && (
                        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs font-mono text-amber-200 flex flex-wrap items-center justify-between gap-2">
                          <span>
                            Add-on plans feature flag is currently <strong>DISABLED</strong>. Enable it before assigning add-ons.
                          </span>
                          <Link href="/admin/plans" className="text-emerald-300 hover:underline">
                            Plan Settings →
                          </Link>
                        </div>
                      )}

                      <PlanOverridePicker
                        key={`addon:${(detail.subscriptions ?? []).filter((s) => s.slotKey !== 'base').map((s) => s.planCode).join(',')}`}
                        mode="addon"
                        currentCode=""
                        plans={planOptions}
                        busy={addonPlanBusy}
                        disabled={!addonPlansEnabled}
                        label="Add-on Plan"
                        submitLabel="Assign Add-on Plan"
                        helperText="Assigns a stackable Add-on in its own slot without replacing the user's Personal Base or Team plan. Assigning another plan in the same stack group replaces only that slot."
                        onApply={(code, interval) => assignAddonPlan(code, interval)}
                      />
                    </div>
                  </Panel>
                )}
              </div>

              {canModerate && (
                <Panel title="Moderation">
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button className="btn-ghost" onClick={() => changeStatus('active')}>Activate</button>
                    <button className="btn-ghost" style={{ color: 'var(--warn)', borderColor: 'var(--warn-line)' }} onClick={() => changeStatus('suspended')}>Suspend</button>
                    <button className="btn-ghost" style={{ color: 'var(--red)', borderColor: 'var(--danger-line)' }} onClick={() => changeStatus('banned')}>Ban</button>
                  </div>
                </Panel>
              )}
            </div>
          ) : (
            <Panel title="Account Overview (Read-Only)">
              <p className="m-0 text-xs text-[var(--muted)] font-mono">
                You have read-only visibility into this account. Plan assignment requires <code>users.moderate</code> or <code>organizations.manage</code>.
              </p>
            </Panel>
          )}
        </div>
      )}

      {/* The full billing surface replaces the old five-column payment table:
          same history, plus the rails used, the processor references needed to
          reconcile a dispute, subscription history and promo redemptions. */}
      {tab === 'billing' && billing && (
        <UserBillingPanel
          billing={billing}
          payments={payments}
          onRefundTopup={
            canRefunds
              ? (paymentId, amountCents) => {
                  const payment = payments.find((p) => p.id === paymentId)
                  setRefund({
                    paymentId,
                    amountCents,
                    userEmail: detail.user.email,
                    provider: payment?.provider,
                  })
                }
              : undefined
          }
        />
      )}

      {tab === 'activity' &&
        (activity ? (
          <UserActivityPanel activity={activity} />
        ) : (
          <Skeleton height={280} />
        ))}

      {/* Dialogs live outside the tab switches: an in-flight confirmation must not
          be unmounted by a stray tab click mid-action. */}
      <RefundDialog
        request={refund}
        busy={refundBusy}
        error={refundError}
        onConfirm={submitRefund}
        onCancel={() => {
          setRefund(null)
          setRefundError('')
        }}
      />

      {tab === 'credits' && credits && (
        <UserCreditsPanel
          credits={credits}
          actions={
            canCredits ? (
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  className="btn-ghost"
                  style={{ padding: '4px 12px', fontSize: '0.8rem' }}
                  onClick={() => setAdjust({ kind: 'grant' })}
                >
                  Grant
                </button>
                <button
                  className="btn-ghost"
                  style={{
                    padding: '4px 12px',
                    fontSize: '0.8rem',
                    color: 'var(--red)',
                    borderColor: 'rgba(255,51,102,0.3)',
                  }}
                  onClick={() => setAdjust({ kind: 'deduct' })}
                >
                  Deduct
                </button>
              </div>
            ) : undefined
          }
          onVoidTopup={canCredits ? (topupId) => setAdjust({ kind: 'void', topupId }) : undefined}
          onCompensate={
            canCredits
              ? (creditLedgerId, amount) =>
                  setAdjust({ kind: 'compensate', creditLedgerId, credits: amount })
              : undefined
          }
        />
      )}

      <CreditAdjustDialog
        request={adjust}
        cap={settings?.maxAdminCreditGrant ?? 0}
        busy={adjustBusy}
        error={adjustError}
        onConfirm={submitAdjustment}
        onCancel={() => {
          setAdjust(null)
          setAdjustError('')
        }}
      />

      {tab === 'model-usage' && <UserModelUsagePanel userId={Number(id)} />}

      {tab === 'model-access' && (
        <UserModelAccessPanel userId={Number(id)} onChanged={() => void load()} />
      )}

      {tab === 'access' && access && (
        <UserAccessPanel
          access={access}
          actions={
            canModerate ? (
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button
                  className="btn-ghost"
                  style={{
                    padding: '4px 12px',
                    fontSize: '0.8rem',
                    color: 'var(--red)',
                    borderColor: 'rgba(255,51,102,0.3)',
                  }}
                  onClick={() => setLifecycle({ kind: 'force-logout' })}
                >
                  Sign out everywhere
                </button>
                <button
                  className="btn-ghost"
                  style={{ padding: '4px 12px', fontSize: '0.8rem' }}
                  onClick={() =>
                    setLifecycle({
                      kind: access.identity.emailVerified
                        ? 'unverify-email'
                        : 'verify-email',
                    })
                  }
                >
                  {access.identity.emailVerified
                    ? 'Mark unverified'
                    : 'Mark verified'}
                </button>
                {access.identity.hasPassword && (
                  <button
                    className="btn-ghost"
                    style={{
                      padding: '4px 12px',
                      fontSize: '0.8rem',
                      color: 'var(--red)',
                      borderColor: 'rgba(255,51,102,0.3)',
                    }}
                    onClick={() => setLifecycle({ kind: 'password-reset' })}
                  >
                    Reset password
                  </button>
                )}
              </div>
            ) : undefined
          }
          onRevokeKey={
            canModerate
              ? (keyId, name) =>
                  setLifecycle({
                    kind: 'revoke-key',
                    keyId,
                    label: `Key "${name}" (#${keyId})`,
                  })
              : undefined
          }
        />
      )}

      <LifecycleDialog
        request={lifecycle}
        busy={lifecycleBusy}
        error={lifecycleError}
        onConfirm={submitLifecycle}
        onCancel={() => {
          setLifecycle(null)
          setLifecycleError('')
        }}
      />

      <TemporaryPasswordDialog
        password={tempPassword?.password ?? null}
        note={tempPassword?.note ?? ''}
        onClose={() => setTempPassword(null)}
      />

      {tab === 'audit' && canAudit && (
        <Panel title="Admin activity on this account">
          {/* Target column omitted: every row here has the same target. */}
          <AuditTable items={audit?.items ?? []} showTarget={false} />
        </Panel>
      )}

      {/* Placed last, and visually separated, because it is the only control on
          this page with an irreversible variant. Kept on the Overview tab so it is
          not stumbled upon while reading billing or usage data. */}
      {tab === 'overview' && canDelete && (
        <Panel
          title="Danger zone"
          style={{ borderColor: 'var(--danger-line)' }}
        >
          <p
            style={{
              margin: '0 0 0.9rem',
              fontSize: '0.85rem',
              opacity: 0.7,
              lineHeight: 1.65,
            }}
          >
            Anonymizing satisfies an erasure request: personal data is cleared while
            payments and credit history are retained for the financial record. Hard
            deletion removes everything and changes reported revenue retroactively.
            Both require typing the account email.
          </p>
          <button
            className="btn-ghost"
            style={{
              color: 'var(--red)',
              borderColor: 'rgba(255,51,102,0.3)',
            }}
            onClick={() =>
              setDel({
                userId: u.id,
                email: u.email,
                // Teams this user ADMINISTERS. Hard delete is refused for these
                // server-side, because Organization.admin cascades — passing them
                // in lets the dialog say so before the operator types anything.
                ownedTeams: (access?.memberships ?? [])
                  .filter((m) => m.role === 'admin' && m.status === 'active')
                  .map((m) => m.organizationName),
              })
            }
          >
            Delete account…
          </button>
        </Panel>
      )}

      <DeleteUserDialog
        request={del}
        busy={delBusy}
        error={delError}
        onConfirm={submitDelete}
        onCancel={() => {
          setDel(null)
          setDelError('')
        }}
      />

      {/* Per-subscription cancel-at-period-end / immediate revoke confirmation modal */}
      {subAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={
            subAction.kind === 'revoke'
              ? `Revoke subscription #${subAction.sub.id}`
              : `Cancel subscription #${subAction.sub.id} at period end`
          }
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0e1015] p-6 space-y-4 shadow-2xl">
            <h3 className="m-0 text-base font-semibold text-white">
              {subAction.kind === 'revoke'
                ? `Revoke ${subAction.sub.planName} immediately?`
                : `Schedule cancellation for ${subAction.sub.planName}?`}
            </h3>
            <p className="m-0 text-xs leading-relaxed text-slate-300">
              {subAction.kind === 'revoke'
                ? `Subscription #${subAction.sub.id} (slot: ${subAction.sub.slotKey}) will be canceled immediately, its active period credits will be voided, and the gateway entitlement cache will be flushed. Other subscriptions in other slots stay untouched.`
                : `Subscription #${subAction.sub.id} (slot: ${subAction.sub.slotKey}) will remain active with all remaining credits until ${subAction.sub.currentPeriodEnd ? fmtDate(subAction.sub.currentPeriodEnd) : 'period end'}.`}
            </p>
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5">
                Audit Reason *
              </label>
              <input
                type="text"
                className="admin-input w-full text-xs"
                value={subActionReason}
                onChange={(e) => setSubActionReason(e.target.value)}
                placeholder="e.g. Customer support request / Chargeback"
                disabled={subActionBusy}
              />
            </div>
            {subActionError && (
              <p className="m-0 text-xs text-rose-400 font-mono">{subActionError}</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="btn-ghost text-xs py-1.5 px-3"
                disabled={subActionBusy}
                onClick={() => setSubAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary text-xs py-1.5 px-4"
                style={
                  subAction.kind === 'revoke'
                    ? { background: 'var(--red)', color: '#fff' }
                    : undefined
                }
                disabled={subActionBusy}
                onClick={() => void submitSubscriptionAction()}
              >
                {subActionBusy
                  ? 'Working…'
                  : subAction.kind === 'revoke'
                    ? 'Revoke Immediately'
                    : 'Schedule Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke decoupled Identity Verification confirmation modal */}
      {revokeIdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Revoke identity verification"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0e1015] p-6 space-y-4 shadow-2xl">
            <h3 className="m-0 text-base font-semibold text-white">
              Revoke identity verification?
            </h3>
            <p className="m-0 text-xs leading-relaxed text-slate-300">
              This marks the user&apos;s identity verification as revoked (overriding any legacy verification records) and flushes the gateway cache. Restricted models that require identity verification will be blocked until re-verified.
            </p>
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5">
                Audit Reason *
              </label>
              <input
                type="text"
                className="admin-input w-full text-xs"
                value={revokeIdReason}
                onChange={(e) => setRevokeIdReason(e.target.value)}
                placeholder="e.g. Expired document / Compliance review"
                disabled={revokeIdBusy}
              />
            </div>
            {revokeIdError && (
              <p className="m-0 text-xs text-rose-400 font-mono">{revokeIdError}</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="btn-ghost text-xs py-1.5 px-3"
                disabled={revokeIdBusy}
                onClick={() => setRevokeIdOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary text-xs py-1.5 px-4"
                style={{ background: 'var(--red)', color: 'var(--on-danger)' }}
                disabled={revokeIdBusy}
                onClick={() => void submitRevokeIdentityVerification()}
              >
                {revokeIdBusy ? 'Revoking…' : 'Revoke Verification'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
