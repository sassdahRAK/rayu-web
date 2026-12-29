'use client'
export const dynamic = 'force-dynamic'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Loader2,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useCustomer } from '@/lib/useCustomer'
import { formatPrice } from '@/lib/plans'
import { PageHeader, Skeleton } from '@/components/app/ui'

interface ModelAccessDetailResponse {
  model: {
    id: number
    code: string
    label: string
    description: string | null
    accessMode: 'public' | 'restricted'
    modelType?: 'general' | 'assignment'
    identityVerificationMode?: 'none' | 'optional' | 'required'
    requestable: boolean
  }
  userEmail: string | null
  accessStatus:
    | 'allowed'
    | 'policy_acceptance_required'
    | 'identity_verification_required'
    | 'request_required'
    | 'request_pending'
    | 'request_rejected'
    | 'plan_required'
    | 'restricted'
    | 'denied'
    | 'disabled'
  effectiveAccess: boolean
  hasActiveGrant: boolean
  unlockedByPlan?: {
    id: number
    code: string
    name: string
    planKind: string
  } | null
  eligiblePublicPlans?: Array<{
    code: string
    name: string
    planKind: 'base' | 'addon'
    priceCents: number
  }>
  identityVerified?: boolean
  userIdentityStatus?: 'verified' | 'revoked' | 'none'
  requiresIdentityVerificationOnly?: boolean
  grantExpiresAt: string | null
  deniedReason?: string | null
  policy: {
    id: number
    slug: string
    title: string
    riskLevel: 'standard' | 'elevated' | 'uncensored' | string
    version: number
    summary: string
    content: string
    requiresAdminApproval: boolean
    requiresIdentityVerification: boolean
    requiresPolicyAcceptance: boolean
  } | null
  acceptance: {
    acceptedVersion: number
    acceptedAt: string
    source: string
  } | null
  latestRequest: {
    id: number
    status: 'pending' | 'approved' | 'rejected' | 'cancelled'
    requestKind?: 'access_grant' | 'identity_verification_only' | string
    submittedEmail: string
    identityDocumentUrl: string | null
    purpose: string | null
    policyVersion: number
    rejectionReason: string | null
    grantedExpiresAt: string | null
    createdAt: string
    reviewedAt: string | null
  } | null
}

const cardClass =
  'rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 sm:p-6'

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString()
}

function safeDecodeModelCode(raw: string | undefined): string {
  if (!raw) return ''
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export default function ModelAccessRequestPage() {
  const params = useParams<{ modelCode: string }>()
  const modelCode = safeDecodeModelCode(params.modelCode)
  const { token, ready, authError, apiFetch } = useCustomer()

  const [detail, setDetail] = useState<ModelAccessDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Form inputs
  const [email, setEmail] = useState('')
  const [identityUploadId, setIdentityUploadId] = useState<string | null>(null)
  const [uploadedIdMeta, setUploadedIdMeta] = useState<{
    filename: string
    mimeType: string
    sizeBytes: number
    localPreviewUrl: string | null
  } | null>(null)
  const [uploadingId, setUploadingId] = useState(false)
  const [uploadIdError, setUploadIdError] = useState('')
  const [purpose, setPurpose] = useState('')

  useEffect(() => {
    const url = uploadedIdMeta?.localPreviewUrl
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [uploadedIdMeta?.localPreviewUrl])
  const [agreeToPolicy, setAgreeToPolicy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')

  const load = useCallback(async () => {
    if (!token || !modelCode) return
    setLoading(true)
    setLoadError('')
    try {
      const res = await apiFetch(`/me/model-access/${encodeURIComponent(modelCode)}`)
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string | string[] }
        const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message
        setLoadError(msg || `Unable to load access details for "${modelCode}" (${res.status}).`)
        setDetail(null)
        return
      }
      const data = (await res.json()) as ModelAccessDetailResponse
      setDetail(data)
      if (data.userEmail) {
        setEmail((prev) => prev || data.userEmail || '')
      }
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Network error loading model access details.')
    } finally {
      setLoading(false)
    }
  }, [token, modelCode, apiFetch])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  async function handleIdCardFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !detail) return
    setUploadIdError('')
    setUploadingId(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await apiFetch(
        `/me/model-access/${encodeURIComponent(detail.model.code)}/id-card`,
        {
          method: 'POST',
          body: fd,
        },
      )
      const body = (await res.json().catch(() => ({}))) as {
        uploadId?: string
        filename?: string
        mimeType?: string
        sizeBytes?: number
        message?: string | string[]
      }
      if (!res.ok || !body.uploadId) {
        const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message
        setUploadIdError(msg || `Failed to upload ID card (${res.status}).`)
        return
      }
      setIdentityUploadId(body.uploadId)
      const mime = body.mimeType ?? file.type
      setUploadedIdMeta({
        filename: body.filename ?? file.name,
        mimeType: mime,
        sizeBytes: body.sizeBytes ?? file.size,
        localPreviewUrl: mime.startsWith('image/') ? URL.createObjectURL(file) : null,
      })
    } catch (err) {
      setUploadIdError(err instanceof Error ? err.message : 'Failed to upload ID card.')
    } finally {
      setUploadingId(false)
    }
  }

  async function handleSubmitRequest(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !detail?.policy) return
    setSubmitError('')
    setSubmitSuccess('')

    if (!agreeToPolicy) {
      setSubmitError('You must read and agree to the Terms & Policy to continue.')
      return
    }
    const idMode =
      detail.model.identityVerificationMode ??
      (detail.policy.requiresIdentityVerification ? 'required' : 'none')
    if (idMode === 'required' && !identityUploadId) {
      setSubmitError('Please upload your ID card document (JPEG, PNG, WebP, or PDF) to continue.')
      return
    }

    setSubmitting(true)
    try {
      const res = await apiFetch(
        `/me/model-access/${encodeURIComponent(detail.model.code)}/request`,
        {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            identityUploadId: idMode !== 'none' ? identityUploadId : null,
            purpose: purpose.trim() || null,
            acceptedPolicyVersion: detail.policy.version,
            agreeToPolicy,
          }),
        },
      )
      const body = (await res.json().catch(() => ({}))) as
        | ModelAccessDetailResponse
        | { message?: string | string[] }
      if (!res.ok) {
        const msg =
          'message' in body && body.message
            ? Array.isArray(body.message)
              ? body.message.join(', ')
              : body.message
            : `Request failed (${res.status})`
        setSubmitError(msg)
        return
      }
      const updated = body as ModelAccessDetailResponse
      setDetail(updated)
      setSubmitSuccess(
        detail.requiresIdentityVerificationOnly ||
          detail.accessStatus === 'identity_verification_required'
          ? `Your identity verification has been submitted. Once an administrator verifies your ID, your ${detail.unlockedByPlan?.name ?? 'plan'} access to ${detail.model.code} will unlock automatically.`
          : 'Your access request has been submitted for administrator review. You will receive access once an admin approves it.',
      )
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit access request.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAcceptPolicy(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !detail?.policy) return
    setSubmitError('')
    setSubmitSuccess('')

    if (!agreeToPolicy) {
      setSubmitError('You must agree to the Terms & Policy to activate this model.')
      return
    }

    setSubmitting(true)
    try {
      const res = await apiFetch(
        `/me/model-access/${encodeURIComponent(detail.model.code)}/accept-policy`,
        {
          method: 'POST',
          body: JSON.stringify({
            acceptedPolicyVersion: detail.policy.version,
            agreeToPolicy,
          }),
        },
      )
      const body = (await res.json().catch(() => ({}))) as
        | ModelAccessDetailResponse
        | { message?: string | string[] }
      if (!res.ok) {
        const msg =
          'message' in body && body.message
            ? Array.isArray(body.message)
              ? body.message.join(', ')
              : body.message
            : `Activation failed (${res.status})`
        setSubmitError(msg)
        return
      }
      setDetail(body as ModelAccessDetailResponse)
      setSubmitSuccess('Policy accepted! Your access to this model is now active.')
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to accept policy.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCancelRequest() {
    if (!token || !detail) return
    setSubmitError('')
    setSubmitSuccess('')
    setCancelling(true)
    try {
      const res = await apiFetch(
        `/me/model-access/${encodeURIComponent(detail.model.code)}/cancel-request`,
        { method: 'POST', body: JSON.stringify({}) },
      )
      const body = (await res.json().catch(() => ({}))) as
        | ModelAccessDetailResponse
        | { message?: string | string[] }
      if (!res.ok) {
        const msg =
          'message' in body && body.message
            ? Array.isArray(body.message)
              ? body.message.join(', ')
              : body.message
            : `Cancellation failed (${res.status})`
        setSubmitError(msg)
        return
      }
      setDetail(body as ModelAccessDetailResponse)
      setSubmitSuccess(
        'Your pending access request has been cancelled. You may submit a new request at any time.',
      )
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to cancel pending request.')
    } finally {
      setCancelling(false)
    }
  }

  if (!ready || (token && loading && !detail && !loadError)) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Model Access" title="Restricted Model Request" />
        <Skeleton h={120} />
        <Skeleton h={320} />
      </div>
    )
  }

  if (authError) {
    return (
      <div className={cardClass}>
        <p className="text-[13px] text-[var(--danger)]">{authError}</p>
      </div>
    )
  }

  if (!token) {
    return (
      <div className={cardClass}>
        <p className="text-[13px] text-[var(--body)]">
          Please sign in with your RayuCode account to request access to this model.
        </p>
      </div>
    )
  }

  if (loadError || !detail) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/models"
          className="inline-flex h-11 items-center gap-1.5 rounded-[10px] px-1.5 text-[12.5px] text-[var(--mute)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink)]"
        >
          <ArrowLeft size={14} /> Back to Models
        </Link>
        <div className={cardClass}>
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[var(--danger)]" />
            <div>
              <h2 className="m-0 text-[15px] font-semibold text-[var(--ink-strong)]">
                Model unavailable
              </h2>
              <p className="mt-1 mb-0 text-[13px] text-[var(--mute)]">
                {loadError || `Model "${modelCode}" was not found or cannot be requested.`}
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const { model, policy, accessStatus, latestRequest, acceptance } = detail
  const unlockedByPlan = detail.unlockedByPlan ?? null
  const eligiblePublicPlans = detail.eligiblePublicPlans ?? []
  const isIdVerificationOnly =
    accessStatus === 'identity_verification_required' ||
    Boolean(detail.requiresIdentityVerificationOnly && unlockedByPlan)
  const isUncensored = policy?.riskLevel === 'uncensored'
  const showDirectAcceptOnly = accessStatus === 'policy_acceptance_required'
  const showPending = accessStatus === 'request_pending'
  const showActive = accessStatus === 'allowed'
  const showDenied = accessStatus === 'denied'
  const showPlanRequired = accessStatus === 'plan_required'

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/dashboard/models"
          className="inline-flex h-11 items-center gap-1.5 rounded-[10px] px-1.5 text-[12.5px] text-[var(--mute)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink)]"
        >
          <ArrowLeft size={14} /> Back to Models
        </Link>
      </div>

      <PageHeader
        eyebrow="Restricted Model Access"
        title={model.label}
        description={
          model.description ??
          `Manage administrator approval and terms policy acceptance for ${model.code}.`
        }
      />

      {/* Model summary bar */}
      <div className="flex flex-wrap items-center gap-2">
        <code className="rounded-md border border-[var(--hairline)] bg-[var(--canvas-soft)] px-2.5 py-1 font-mono text-[11.5px] text-[var(--ink)]">
          {model.code}
        </code>
        {policy && (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] uppercase ${
              isUncensored
                ? 'border-[var(--danger-line)] bg-[var(--danger-tint)] text-[var(--danger)]'
                : 'border-[var(--warn-line)] bg-[var(--warn-tint)] text-[var(--warn)]'
            }`}
          >
            <ShieldAlert size={11} aria-hidden />
            {policy.riskLevel} · Policy v{policy.version}
          </span>
        )}
        {unlockedByPlan && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--success-line)] bg-[var(--success-tint)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--success)]">
            <Sparkles size={11} aria-hidden />
            Included with {unlockedByPlan.name}
          </span>
        )}
        {detail.identityVerified && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--primary-line)] bg-[var(--primary-tint)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--primary-text)]">
            <ShieldCheck size={11} aria-hidden />
            Identity Verified
          </span>
        )}
        {detail.userIdentityStatus === 'revoked' && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--danger-line)] bg-[var(--danger-tint)] px-2.5 py-0.5 font-mono text-[10.5px] text-[var(--danger)]">
            <ShieldAlert size={11} aria-hidden />
            ID Verification Revoked
          </span>
        )}
      </div>

      {submitSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-[var(--success-line)] bg-[var(--success-tint)] p-4 text-[13px] text-[var(--success)]"
        >
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          <span>{submitSuccess}</span>
        </div>
      )}

      {/* STATE 1: ACCESS ACTIVE */}
      {showActive && (
        <div className={`${cardClass} space-y-4 border-[var(--success-line)]`}>
          <div className="flex items-start gap-3">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-[var(--success)]" />
            <div className="space-y-1">
              <h2 className="m-0 text-[15px] font-semibold text-[var(--ink-strong)]">
                Access Active
              </h2>
              <p className="m-0 text-[13px] leading-[1.55] text-[var(--body)]">
                {unlockedByPlan && !detail.hasActiveGrant
                  ? `Included with your active ${unlockedByPlan.name} plan — no manual admin approval needed. `
                  : ''}
                You have active permission to use <code>{model.code}</code> across Rayu CLI,
                Desktop, VS Code, and API calls.
                {acceptance
                  ? ` Policy v${acceptance.acceptedVersion} accepted on ${fmtDate(acceptance.acceptedAt)}.`
                  : ''}
                {detail.grantExpiresAt ? ` Grant expires ${fmtDate(detail.grantExpiresAt)}.` : ''}
              </p>
            </div>
          </div>

          <div className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3.5 py-2.5 font-mono text-[12px] text-[var(--ink)]">
            /model {model.code}
          </div>
        </div>
      )}

      {/* STATE 2: REQUEST PENDING REVIEW */}
      {showPending && latestRequest && (
        <div className={`${cardClass} space-y-4 border-[var(--primary-line)]`}>
          <div className="flex items-start gap-3">
            <Clock size={20} className="mt-0.5 shrink-0 text-[var(--primary-text)]" />
            <div className="space-y-1">
              <h2 className="m-0 text-[15px] font-semibold text-[var(--ink-strong)]">
                {latestRequest.requestKind === 'identity_verification_only' || unlockedByPlan
                  ? 'Identity Verification Pending Review'
                  : 'Access Request Pending Administrator Review'}
              </h2>
              <p className="m-0 text-[13px] leading-[1.55] text-[var(--body)]">
                {latestRequest.requestKind === 'identity_verification_only' || unlockedByPlan
                  ? `We received your identity verification on ${fmtDate(latestRequest.createdAt)}. Your ${unlockedByPlan?.name ?? 'plan'} subscription already authorizes ${model.code} — once an administrator verifies your ID document, access unlocks automatically.`
                  : `We received your request on ${fmtDate(latestRequest.createdAt)}. Once an administrator verifies your identity document and approves the request, your access will unlock automatically.`}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-3 border-t border-[var(--hairline)] pt-4 sm:grid-cols-2 text-[12.5px]">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--mute)]">
                RayuCode Email
              </dt>
              <dd className="mt-0.5 font-mono text-[var(--ink)]">{latestRequest.submittedEmail}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--mute)]">
                Policy Version Accepted
              </dt>
              <dd className="mt-0.5 font-mono text-[var(--ink)]">
                v{latestRequest.policyVersion}
              </dd>
            </div>
            {latestRequest.identityDocumentUrl && (
              <div className="sm:col-span-2">
                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--mute)]">
                  Identity Card Document Link
                </dt>
                <dd className="mt-0.5 break-all font-mono text-[11.5px]">
                  {latestRequest.identityDocumentUrl.startsWith('https://') ? (
                    <a
                      href={latestRequest.identityDocumentUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1 text-[var(--primary-text)] hover:underline"
                    >
                      {latestRequest.identityDocumentUrl}
                      <ExternalLink size={12} />
                    </a>
                  ) : (
                    <span className="text-[var(--mute)]">{latestRequest.identityDocumentUrl}</span>
                  )}
                </dd>
              </div>
            )}
            {latestRequest.purpose && (
              <div className="sm:col-span-2">
                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--mute)]">
                  Stated Purpose
                </dt>
                <dd className="mt-0.5 text-[var(--body)]">{latestRequest.purpose}</dd>
              </div>
            )}
          </dl>

          {submitError && (
            <div
              role="alert"
              className="rounded-md border border-[var(--danger-line)] bg-[var(--danger-tint)] p-3 text-[12.5px] text-[var(--danger)]"
            >
              {submitError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--hairline)] pt-4">
            <button
              type="button"
              onClick={() => void handleCancelRequest()}
              disabled={cancelling}
              className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-[var(--danger-line)] bg-[var(--danger-tint)] px-4 text-[12.5px] font-medium text-[var(--danger)] transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cancelling && <Loader2 size={14} className="animate-spin" />}
              Cancel Pending Request
            </button>
            <span className="text-[11.5px] text-[var(--mute)]">
              Need to update your details or identity link? Cancel and submit a revised request.
            </span>
          </div>
        </div>
      )}

      {/* STATE 2.2: ACCESS REVOKED / DENIED */}
      {showDenied && (
        <div className={`${cardClass} space-y-4 border-[var(--danger-line)]`}>
          <div className="flex items-start gap-3">
            <ShieldAlert size={20} className="mt-0.5 shrink-0 text-[var(--danger)]" />
            <div className="space-y-1.5">
              <h2 className="m-0 text-[15px] font-semibold text-[var(--ink-strong)]">
                Model Access Revoked
              </h2>
              <p className="m-0 text-[13px] leading-[1.55] text-[var(--body)]">
                Your access to <code>{model.code}</code> has been revoked by the RayuCode team. You
                cannot invoke this model or self-request access while this restriction is in effect.
              </p>
              {detail.deniedReason && (
                <div className="mt-2 rounded-md border border-[var(--danger-line)] bg-[var(--danger-tint)] p-3 text-[12.5px] text-[var(--danger)]">
                  <strong>Reason:</strong> {detail.deniedReason}
                </div>
              )}
              <p className="pt-1 mb-0 text-[12px] text-[var(--mute)]">
                If you believe this was a mistake or would like to appeal, please contact the
                RayuCode support team with your account email and model code.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/models"
              className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-4 text-[12.5px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--primary)]"
            >
              Back to Models
            </Link>
          </div>
        </div>
      )}

      {/* STATE 2.5: SUBSCRIPTION PLAN REQUIRED */}
      {showPlanRequired && (
        <div className={`${cardClass} space-y-4`}>
          <div className="flex items-start gap-3">
            <ShieldAlert size={20} className="mt-0.5 shrink-0 text-[var(--warn)]" />
            <div className="space-y-1.5">
              <h2 className="m-0 text-[15px] font-semibold text-[var(--ink-strong)]">
                Subscription Plan Required
              </h2>
              <p className="m-0 text-[13px] leading-[1.55] text-[var(--body)]">
                <code>{model.code}</code> is a public model that requires an eligible RayuCode
                subscription plan or top-up credit balance rather than an administrator access
                request.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/plan"
              className="inline-flex h-11 items-center gap-1.5 rounded-[10px] bg-[var(--primary)] px-4 text-[12.5px] font-semibold text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
            >
              View Plans &amp; Upgrade
            </Link>
            <Link
              href="/dashboard/models"
              className="text-[12.5px] text-[var(--mute)] hover:text-[var(--ink)]"
            >
              Back to Models
            </Link>
          </div>
        </div>
      )}

      {/* STATE 3 & 4: REQUEST FORM OR DIRECT POLICY ACCEPTANCE */}
      {!showActive && !showPending && !showDenied && !showPlanRequired && (
        <>
          {!policy ? (
            <div className={cardClass}>
              <p className="m-0 text-[13px] text-[var(--mute)]">
                No active usage policy has been configured for this model yet. Please contact a
                RayuCode administrator.
              </p>
            </div>
          ) : (
            <form
              onSubmit={showDirectAcceptOnly ? handleAcceptPolicy : handleSubmitRequest}
              className="space-y-5"
            >
              {/* Previous rejection alert (shown for both access_grant and identity_verification_only rejections) */}
              {(accessStatus === 'request_rejected' || latestRequest?.status === 'rejected') &&
                latestRequest && (
                <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-[13px] text-[var(--danger)] space-y-1">
                  <div className="font-semibold flex items-center gap-2 text-[var(--danger)]">
                    <AlertTriangle size={15} />
                    Previous request was declined on {fmtDate(latestRequest.reviewedAt)}
                  </div>
                  {latestRequest.rejectionReason && (
                    <p className="m-0 text-[12.5px]">Reason: {latestRequest.rejectionReason}</p>
                  )}
                  <p className="m-0 text-[12px] opacity-85">
                    You may update your verification link or details below and submit a new request.
                  </p>
                </div>
              )}

              {/* Instant access via eligible public plan (Base or Add-on) */}
              {!showDirectAcceptOnly &&
                !isIdVerificationOnly &&
                !unlockedByPlan &&
                eligiblePublicPlans.length > 0 && (
                  <div className="rounded-lg border border-[var(--success-line)] bg-[var(--success-tint)] p-4 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <Sparkles size={17} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden />
                      <div className="space-y-1">
                        <div className="text-[13.5px] font-semibold text-[var(--success)]">
                          Instant Access via Plan
                        </div>
                        <p className="m-0 text-[12.5px] leading-[1.5] text-[var(--body)]">
                          Skip manual approval by subscribing to a plan that includes{' '}
                          <code>{model.code}</code> automatically
                          {eligiblePublicPlans.some((ep) => ep.planKind === 'addon')
                            ? ' — add-ons work standalone (no paid base plan required) or stacked with any base plan'
                            : ''}
                          :
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {eligiblePublicPlans.map((ep) => (
                        <Link
                          key={ep.code}
                          href={`/dashboard/plan?plan=${encodeURIComponent(ep.code)}`}
                          className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--success-line)] bg-[var(--canvas)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--ink-strong)] transition-colors hover:border-[var(--success)]"
                        >
                          <span>{ep.name}</span>
                          {ep.planKind === 'addon' && (
                            <span className="rounded-full bg-[var(--success-tint)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--success)]">
                              Add-on
                            </span>
                          )}
                          {ep.priceCents > 0 && (
                            <span className="font-mono text-[11.5px] text-[var(--mute)]">
                              {formatPrice(ep.priceCents)}/mo
                            </span>
                          )}
                          <ArrowRight size={12} className="text-[var(--success)]" aria-hidden />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

              {/* Plan-included ID verification only banner */}
              {!showDirectAcceptOnly && isIdVerificationOnly && (
                <div className="rounded-lg border border-[var(--primary-line)] bg-[var(--primary-tint)] p-4 text-[13px] text-[var(--primary-text)] flex items-start gap-2.5">
                  <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[var(--primary-text)]" aria-hidden />
                  <div>
                    <div className="font-semibold text-[var(--primary-text)]">
                      Included with {unlockedByPlan?.name ?? 'your plan'} — Verify Identity to Unlock
                    </div>
                    <p className="mt-0.5 mb-0 text-[12.5px] leading-[1.5]">
                      Your active subscription already authorizes access to <code>{model.code}</code>{' '}
                      without manual model approval. Complete one-time identity verification below
                      to activate it.
                      {detail.userIdentityStatus === 'revoked'
                        ? ' Your previous identity verification was revoked and must be completed again.'
                        : ''}
                    </p>
                  </div>
                </div>
              )}

              {/* Direct grant / plan-unlocked 1-click policy acceptance banner */}
              {showDirectAcceptOnly && (
                <div className="rounded-lg border border-[var(--success-line)] bg-[var(--success-tint)] p-4 text-[13px] text-[var(--success)] flex items-start gap-2.5">
                  <FileCheck2 size={17} className="mt-0.5 shrink-0 text-[var(--success)]" />
                  <div>
                    <div className="font-semibold text-[var(--success)]">
                      {acceptance
                        ? `Policy Updated to v${policy.version} — Re-acceptance Required`
                        : unlockedByPlan
                          ? `Included with ${unlockedByPlan.name} — Accept Policy to Activate`
                          : 'Access Granted — Accept Policy to Activate'}
                    </div>
                    <p className="mt-0.5 mb-0 text-[12.5px]">
                      {acceptance
                        ? `You previously accepted v${acceptance.acceptedVersion}. Please review and accept v${policy.version} below to continue using ${model.code}.`
                        : unlockedByPlan
                          ? `Your active ${unlockedByPlan.name} subscription unlocks ${model.code} immediately with no manual approval required. Accept the usage policy below to start using it.`
                          : `An administrator has granted your account access to ${model.code}. Review and accept the terms below to activate it immediately.`}
                    </p>
                  </div>
                </div>
              )}

              {/* Policy Terms & Recording Disclosure Card */}
              <div className={`${cardClass} space-y-4`}>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h2 className="m-0 text-[15px] font-semibold text-[var(--ink-strong)]">
                      {policy.title}
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--mute)]">
                      Version {policy.version}
                    </span>
                  </div>
                  <p className="m-0 text-[12.5px] leading-[1.5] text-[var(--body)]">
                    {policy.summary}
                  </p>
                </div>

                <div
                  className="max-h-72 overflow-y-auto rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-4 text-[12.5px] leading-[1.65] text-[var(--body)] whitespace-pre-wrap"
                  tabIndex={0}
                  aria-label="Full model access policy terms"
                >
                  {policy.content}
                </div>
              </div>

              {/* Verification Form Fields (only when requesting admin approval) */}
              {!showDirectAcceptOnly && (
                <div className={`${cardClass} space-y-4`}>
                  <h3 className="m-0 text-[14px] font-semibold text-[var(--ink-strong)]">
                    Identity &amp; Account Verification
                  </h3>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="rayucode-email"
                      className="flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--ink)]"
                    >
                      <Mail size={13} aria-hidden />
                      RayuCode Account Email <span className="text-[var(--danger)]">*</span>
                    </label>
                    <input
                      id="rayucode-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-11 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 text-[13px] text-[var(--ink)] focus:border-[var(--primary)]"
                    />
                    <p className="m-0 text-[11.5px] text-[var(--mute)]">
                      Must match your signed-in RayuCode account email
                      {detail.userEmail ? ` (${detail.userEmail})` : ''}.
                    </p>
                  </div>

                  {(detail.model.identityVerificationMode ??
                    (policy.requiresIdentityVerification ? 'required' : 'none')) !== 'none' && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--ink)]">
                        <ShieldCheck size={13} aria-hidden />
                        ID Card Document Upload{' '}
                        {(detail.model.identityVerificationMode ??
                          (policy.requiresIdentityVerification ? 'required' : 'none')) ===
                        'required' ? (
                          <span className="text-[var(--danger)]">*</span>
                        ) : (
                          <span className="text-[11px] font-normal text-[var(--mute)]">
                            (Optional)
                          </span>
                        )}
                      </div>
                      <label
                        htmlFor="id-card-upload"
                        className="flex flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--hairline)] bg-[var(--canvas)] px-4 py-5 text-center cursor-pointer transition-colors hover:border-[var(--primary)]"
                      >
                        <ShieldCheck size={20} className="text-[var(--primary)]" aria-hidden />
                        <span className="text-[12.5px] font-medium text-[var(--ink)]">
                          {uploadingId
                            ? 'Encrypting and uploading to private storage…'
                            : uploadedIdMeta
                              ? 'Click to replace uploaded ID card'
                              : 'Click to select your ID card (JPEG, PNG, WebP, or PDF)'}
                        </span>
                        <span className="text-[11px] text-[var(--mute)]">
                          Max 10 MB · Encrypted at rest · Auto-deleted within 30 days of review
                        </span>
                        <input
                          id="id-card-upload"
                          type="file"
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          disabled={uploadingId}
                          onChange={handleIdCardFileChange}
                          className="sr-only"
                        />
                      </label>
                      {uploadIdError && (
                        <p className="m-0 text-[11.5px] text-[var(--danger)]">{uploadIdError}</p>
                      )}
                      {uploadedIdMeta && (
                        <div className="rounded-[10px] border border-[var(--primary)]/35 bg-[var(--canvas)] p-3 space-y-2.5">
                          {uploadedIdMeta.localPreviewUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={uploadedIdMeta.localPreviewUrl}
                              alt="Selected ID card preview"
                              className="max-h-44 w-full rounded-[6px] object-contain bg-black/20"
                            />
                          )}
                          <div className="flex items-center justify-between gap-2 text-[11.5px] font-mono text-[var(--ink)]">
                            <span className="truncate">
                              ✓ {uploadedIdMeta.filename} (
                              {Math.max(1, Math.round(uploadedIdMeta.sizeBytes / 1024))} KB)
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setIdentityUploadId(null)
                                setUploadedIdMeta(null)
                              }}
                              className="text-[var(--danger)] hover:underline shrink-0"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {!isIdVerificationOnly && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="access-purpose"
                        className="block text-[12.5px] font-medium text-[var(--ink)]"
                      >
                        Intended Use / Reason for Request (optional)
                      </label>
                      <textarea
                        id="access-purpose"
                        rows={3}
                        maxLength={1000}
                        value={purpose}
                        onChange={(e) => setPurpose(e.target.value)}
                        placeholder="Briefly describe your use case (e.g., authorized red-teaming, security research, creative writing)..."
                        className="w-full rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas)] p-3 text-[13px] text-[var(--ink)] outline-none focus:border-[var(--primary)]"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Explicit Consent Checkboxes */}
              <div className={`${cardClass} space-y-3.5`}>
                <label className="flex items-start gap-2.5 cursor-pointer select-none text-[13px] leading-[1.5] text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={agreeToPolicy}
                    onChange={(e) => setAgreeToPolicy(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-[var(--hairline)] accent-[var(--primary)]"
                  />
                  <span>
                    I have read and agree to <strong>{policy.title} (v{policy.version})</strong>.{' '}
                    {isUncensored
                      ? 'I understand RayuCode provides technical model access only, this uncensored model operates without safety filters, and I accept sole legal, ethical, and operational responsibility for all prompts, outputs, and actions.'
                      : 'I understand RayuCode provides technical access only and I accept sole responsibility for my usage and compliance with these terms.'}
                  </span>
                </label>

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-md border border-[var(--danger-line)] bg-[var(--danger-tint)] p-3 text-[12.5px] text-[var(--danger)]"
                  >
                    {submitError}
                  </div>
                )}

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={submitting || !agreeToPolicy}
                    className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[var(--primary)] px-5 text-[13px] font-semibold text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting && <Loader2 size={14} className="animate-spin" />}
                    {showDirectAcceptOnly
                      ? `Accept Policy v${policy.version} & Activate Model`
                      : isIdVerificationOnly
                        ? 'Agree to Policy & Submit Identity Verification'
                        : 'Agree to Policy & Submit Request to Admin'}
                  </button>
                  <Link
                    href="/dashboard/models"
                    className="text-[12.5px] text-[var(--mute)] hover:text-[var(--ink)]"
                  >
                    Cancel
                  </Link>
                </div>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  )
}
