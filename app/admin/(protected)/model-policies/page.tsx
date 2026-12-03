'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  History,
  Pencil,
  Plus,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react'
import {
  Badge,
  CardSkeleton,
  ConfirmDialog,
  EmptyState,
  SectionHeader,
  StatCard,
  StatGrid,
  TableScroll,
  errorText,
  fmtDateTime,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'

type RiskLevel = 'standard' | 'elevated' | 'uncensored'

interface PolicyRow {
  id: number
  slug: string
  title: string
  riskLevel: RiskLevel | string
  version: number
  summary: string
  content: string
  recordingDisclosure: string | null
  requiresAdminApproval: boolean
  requiresIdentityVerification: boolean
  requiresPolicyAcceptance: boolean
  recordPrompts: boolean
  promptRetentionDays: number | null
  isActive: boolean
  attachedModelCount: number
  totalRequests: number
  pendingRequests: number
  acceptanceCount: number
  versionCount: number
  createdByEmail: string | null
  updatedByEmail: string | null
  createdAt: string
  updatedAt: string
}

interface PolicyDetail extends PolicyRow {
  models: Array<{
    id: number
    code: string
    label: string
    enabled: boolean
    accessMode: string
    requestable: boolean
  }>
  versions: Array<{
    id: number
    version: number
    title: string
    summary: string
    content: string
    recordingDisclosure: string | null
    recordPrompts: boolean
    contentSha256: string
    publishedByEmail: string | null
    createdAt: string
  }>
}

interface PolicyDraft {
  slug: string
  title: string
  riskLevel: RiskLevel
  summary: string
  content: string
  recordingDisclosure: string
  requiresAdminApproval: boolean
  requiresIdentityVerification: boolean
  requiresPolicyAcceptance: boolean
  recordPrompts: boolean
  promptRetentionDays: string
  isActive: boolean
  bumpVersion: boolean
}

const POLICY_TEMPLATES: Record<'uncensored' | 'restricted', Omit<PolicyDraft, 'bumpVersion'>> = {
  uncensored: {
    slug: 'uncensored-model-default',
    title: 'Uncensored & Unrestricted Model Terms of Use',
    riskLevel: 'uncensored',
    summary:
      'This model runs without standard content moderation or safety filters. RayuCode provides hosted technical access only — you use this model strictly at your own legal, ethical, and operational responsibility. All prompts submitted to this model are captured and auditable by RayuCode Administrators.',
    content: [
      '1. Unfiltered Model Behavior (No Safety Layer)',
      'This model operates without standard alignment, content moderation, or refusal guardrails. It may produce unfiltered, inaccurate, offensive, sensitive, or potentially hazardous outputs in response to your inputs.',
      '',
      '2. Provider Infrastructure Role & Sole User Responsibility',
      'RayuCode operates solely as a technical access and infrastructure provider for this model. RayuCode does not endorse, direct, verify, or assume liability for prompts you submit or outputs generated. You are the sole operator and assume 100% legal, ethical, professional, and operational responsibility for all prompts submitted, all generated outputs, any code execution, and any downstream actions taken using this model.',
      '',
      '3. Zero-Tolerance Legal Prohibitions',
      'Removing model-side censorship does NOT authorize unlawful conduct. You strictly agree NOT to use this model for:',
      '- Child sexual abuse material (CSAM) or exploitation of minors in any form.',
      '- Planning, facilitating, or executing real-world physical violence, self-harm encouragement, or creation of dangerous weapons.',
      '- Unauthorized computer intrusion, malware deployment, credential theft, or cyberattacks against systems or networks without explicit written authorization.',
      '- Fraud, identity theft, phishing, impersonation, or non-consensual intimate content.',
      '- Any activity that violates applicable local, national, or international law.',
      '',
      '4. Mandatory Prompt Capture & Administrative Review Consent',
      'Access to this model requires fail-closed prompt audit logging. Every request synchronously captures your system prompt, latest user prompt, sanitized conversation messages (with binary/image payloads omitted), account identity, client product, policy version, timestamp, and IP metadata before inference runs. If audit storage is unavailable, requests are automatically refused. Authorized RayuCode Super Administrators may inspect, flag, and export recorded prompts for abuse prevention, security review, and legal compliance.',
      '',
      '5. As-Is Provision, No Warranty & Indemnification',
      'This model is provided strictly "AS IS" without warranties of accuracy, fitness, or safety. You assume all risk of running generated code or commands and agree to indemnify and hold RayuCode harmless against claims, damages, or liabilities arising from your misuse of this model.',
      '',
      '6. Immediate Enforcement, Revocation & Versioned Re-Acceptance',
      'RayuCode reserves the right to immediately revoke your access to this model or suspend your account without prior notice if abuse or policy violations are detected. Any material update to these terms increments the policy version and automatically requires reviewing and accepting the new version before further inference.',
    ].join('\n'),
    recordingDisclosure:
      'Mandatory Audit Recording: Every prompt, system instruction, and conversation input sent to this model is synchronously captured and stored (with your account identity, timestamps, client product, and IP metadata) for review by authorized RayuCode Administrators for compliance, security, and abuse prevention. Retention period: 90 days.',
    requiresAdminApproval: true,
    requiresIdentityVerification: true,
    requiresPolicyAcceptance: true,
    recordPrompts: true,
    promptRetentionDays: '90',
    isActive: true,
  },
  restricted: {
    slug: 'restricted-model-standard',
    title: 'Restricted & Beta Model Usage Policy',
    riskLevel: 'elevated',
    summary:
      'Access to this restricted model requires RayuCode team approval and acceptance of these terms. RayuCode provides hosted access while you remain responsible for your usage. All prompts are recorded for compliance and quality review.',
    content: [
      '1. Controlled Access Scope',
      'This model is restricted to approved RayuCode accounts and may be experimental, specialized, or operate with different capabilities than standard catalog models.',
      '',
      '2. User Responsibility',
      'RayuCode provides technical access only. You remain solely responsible for your prompts, review of generated outputs, and any actions or code executed in your environments.',
      '',
      '3. Acceptable & Lawful Use',
      'You must comply with all applicable laws and RayuCode Terms of Service. Unauthorized security testing, abusive automation, credential harvesting, or unlawful conduct is strictly prohibited.',
      '',
      '4. Prompt Recording & Review',
      'Prompts and input context sent to this model are synchronously recorded for compliance, abuse prevention, and operational oversight by authorized RayuCode Administrators.',
      '',
      '5. Revocation & Policy Updates',
      'RayuCode may modify or revoke access at any time. Updated policy versions require explicit re-acceptance prior to continued use.',
    ].join('\n'),
    recordingDisclosure:
      'Audit Recording Notice: Prompts, system instructions, and conversation inputs sent to this restricted model are recorded (along with account, client, timestamp, and IP metadata) and may be reviewed by RayuCode Administrators. Retention period: 60 days.',
    requiresAdminApproval: true,
    requiresIdentityVerification: false,
    requiresPolicyAcceptance: true,
    recordPrompts: true,
    promptRetentionDays: '60',
    isActive: true,
  },
}

const EMPTY_DRAFT: PolicyDraft = {
  ...POLICY_TEMPLATES.uncensored,
  slug: '',
  title: '',
  bumpVersion: false,
}

function riskTone(risk: string): 'danger' | 'warn' | 'info' {
  if (risk === 'uncensored') return 'danger'
  if (risk === 'elevated') return 'warn'
  return 'info'
}

export default function ModelPoliciesPage() {
  const { apiFetch, token, can } = useAdmin()
  const canManage = can('model_policies.manage')

  const [policies, setPolicies] = useState<PolicyRow[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [flash, setFlash] = useState('')

  // Editor modal
  const [editorMode, setEditorMode] = useState<'create' | 'edit' | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingOriginalRecordPrompts, setEditingOriginalRecordPrompts] = useState(false)
  const [editingCurrentVersion, setEditingCurrentVersion] = useState(1)
  const [draft, setDraft] = useState<PolicyDraft>(EMPTY_DRAFT)
  const [previewTab, setPreviewTab] = useState<'edit' | 'preview'>('edit')
  const [saving, setSaving] = useState(false)
  const [saveErr, setSaveErr] = useState('')

  // Version history drawer
  const [historyPolicy, setHistoryPolicy] = useState<PolicyDetail | null>(null)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [historyErr, setHistoryErr] = useState('')

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<PolicyRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      const res = await apiFetch('/admin/model-policies')
      if (!res.ok) {
        setErr(await errorText(res))
        return
      }
      setPolicies((await res.json()) as PolicyRow[])
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load model policies')
    } finally {
      setLoading(false)
    }
  }, [apiFetch])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  function openCreate() {
    setEditorMode('create')
    setEditingId(null)
    setEditingOriginalRecordPrompts(false)
    setEditingCurrentVersion(1)
    setDraft(EMPTY_DRAFT)
    setPreviewTab('edit')
    setSaveErr('')
  }

  function openEdit(p: PolicyRow) {
    setEditorMode('edit')
    setEditingId(p.id)
    setEditingOriginalRecordPrompts(p.recordPrompts)
    setEditingCurrentVersion(p.version)
    setDraft({
      slug: p.slug,
      title: p.title,
      riskLevel: (p.riskLevel === 'standard' || p.riskLevel === 'elevated' || p.riskLevel === 'uncensored'
        ? p.riskLevel
        : 'elevated'),
      summary: p.summary,
      content: p.content,
      recordingDisclosure: p.recordingDisclosure ?? '',
      requiresAdminApproval: p.requiresAdminApproval,
      requiresIdentityVerification: p.requiresIdentityVerification,
      requiresPolicyAcceptance: p.requiresPolicyAcceptance,
      recordPrompts: p.recordPrompts,
      promptRetentionDays: p.promptRetentionDays != null ? String(p.promptRetentionDays) : '',
      isActive: p.isActive,
      bumpVersion: false,
    })
    setPreviewTab('edit')
    setSaveErr('')
  }

  async function openHistory(p: PolicyRow) {
    setLoadingHistory(true)
    setHistoryPolicy(null)
    setHistoryErr('')
    try {
      const res = await apiFetch(`/admin/model-policies/${p.id}`)
      if (!res.ok) {
        setHistoryErr(await errorText(res))
        return
      }
      setHistoryPolicy((await res.json()) as PolicyDetail)
    } catch (e) {
      setHistoryErr(e instanceof Error ? e.message : 'Failed to load policy version history')
    } finally {
      setLoadingHistory(false)
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSaveErr('')
    setFlash('')
    try {
      if (editorMode === 'create' && draft.slug.trim().length < 2) {
        setSaveErr('Policy slug must be at least 2 characters.')
        return
      }
      if (draft.title.trim().length < 2) {
        setSaveErr('Policy title must be at least 2 characters.')
        return
      }
      if (draft.summary.trim().length < 5) {
        setSaveErr('Policy summary must be at least 5 characters.')
        return
      }
      if (draft.content.trim().length < 10) {
        setSaveErr('Full policy terms must be at least 10 characters.')
        return
      }
      const retentionParsed = draft.promptRetentionDays.trim()
        ? Number.parseInt(draft.promptRetentionDays.trim(), 10)
        : null
      if (
        retentionParsed !== null &&
        (Number.isNaN(retentionParsed) || retentionParsed < 1 || retentionParsed > 3650)
      ) {
        setSaveErr('Prompt retention days must be between 1 and 3650 (or leave blank).')
        return
      }

      const payload: Record<string, unknown> = {
        title: draft.title.trim(),
        riskLevel: draft.riskLevel,
        summary: draft.summary.trim(),
        content: draft.content.trim(),
        recordingDisclosure: draft.recordingDisclosure.trim() || null,
        requiresAdminApproval: draft.requiresAdminApproval,
        requiresIdentityVerification: draft.requiresIdentityVerification,
        requiresPolicyAcceptance: draft.requiresPolicyAcceptance,
        recordPrompts: draft.recordPrompts,
        promptRetentionDays: retentionParsed,
        isActive: draft.isActive,
      }
      if (editorMode === 'create') {
        payload.slug = draft.slug.trim()
      } else if (editorMode === 'edit') {
        payload.bumpVersion = draft.bumpVersion || (!editingOriginalRecordPrompts && draft.recordPrompts)
      }

      const res = await apiFetch(
        editorMode === 'create' ? '/admin/model-policies' : `/admin/model-policies/${editingId}`,
        {
          method: editorMode === 'create' ? 'POST' : 'PATCH',
          body: JSON.stringify(payload),
        },
      )
      if (!res.ok) {
        setSaveErr(await errorText(res))
        return
      }
      setEditorMode(null)
      setFlash(
        editorMode === 'create'
          ? 'Created model access policy.'
          : 'Updated policy and synced gateway snapshot.',
      )
      await load()
    } catch (err) {
      setSaveErr(err instanceof Error ? err.message : 'Failed to save policy')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    setErr('')
    setFlash('')
    try {
      const res = await apiFetch(`/admin/model-policies/${deleteTarget.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        setErr(await errorText(res))
        setDeleteTarget(null)
        return
      }
      setDeleteTarget(null)
      setFlash(`Deleted policy "${deleteTarget.title}".`)
      await load()
    } finally {
      setDeleting(false)
    }
  }

  const activeCount = policies.filter((p) => p.isActive).length
  const attachedModelsTotal = policies.reduce((acc, p) => acc + p.attachedModelCount, 0)
  const recordingCount = policies.filter((p) => p.isActive && p.recordPrompts).length

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Model Access Policies"
        subtitle="Create, version, and manage terms policies, identity verification rules, and prompt-recording disclosures attached to restricted models."
        actions={
          <div className="flex items-center gap-2">
            <button type="button" className="btn-ghost text-xs" onClick={() => void load()}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            {canManage && (
              <button type="button" className="btn-primary text-xs" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> New Policy
              </button>
            )}
          </div>
        }
      />

      <StatGrid>
        <StatCard
          label="Active Policies"
          value={activeCount}
          icon={<ScrollText className="w-4 h-4 text-emerald-400" />}
          tone="green"
        />
        <StatCard
          label="Attached Models"
          value={attachedModelsTotal}
          icon={<ShieldAlert className="w-4 h-4 text-amber-400" />}
          tone="amber"
        />
        <StatCard
          label="Prompt-Recorded Policies"
          value={recordingCount}
          hint="Enforce fail-closed prompt logging"
          icon={<Eye className="w-4 h-4 text-rose-400" />}
          tone="rose"
        />
      </StatGrid>

      {flash && (
        <div className="p-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{flash}</span>
        </div>
      )}
      {err && (
        <div className="p-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {loading ? (
        <CardSkeleton rows={4} />
      ) : policies.length === 0 ? (
        <EmptyState>
          <div className="space-y-3">
            <div className="text-sm font-semibold text-white">No model access policies yet</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Create a policy (for example, an Uncensored Model Responsibility &amp; Prompt Recording Policy) and attach it to restricted models.
            </p>
            {canManage && (
              <button type="button" className="btn-primary text-xs" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> Create first policy
              </button>
            )}
          </div>
        </EmptyState>
      ) : (
        <TableScroll>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Policy</th>
                <th>Risk / Version</th>
                <th>Enforcement Rules</th>
                <th>Usage</th>
                <th>Status</th>
                <th>Updated</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {policies.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="font-medium text-white">{p.title}</div>
                    <div className="text-[11px] font-mono text-slate-400">{p.slug}</div>
                    <div className="text-[11px] text-slate-500 truncate max-w-xs mt-0.5">
                      {p.summary}
                    </div>
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={riskTone(p.riskLevel)}>{p.riskLevel}</Badge>
                      <Badge tone="default">v{p.version}</Badge>
                    </div>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {p.requiresAdminApproval && <Badge tone="warn">Admin Approval</Badge>}
                      {p.requiresIdentityVerification && <Badge tone="info">ID Link</Badge>}
                      {p.requiresPolicyAcceptance && <Badge tone="active">Accept Terms</Badge>}
                      {p.recordPrompts && <Badge tone="danger">Records Prompts</Badge>}
                    </div>
                  </td>
                  <td className="font-mono text-xs text-slate-300">
                    <div>{p.attachedModelCount} model(s)</div>
                    <div className="text-[10.5px] text-slate-500">
                      {p.acceptanceCount} accepted · {p.pendingRequests} pending
                    </div>
                  </td>
                  <td>
                    <Badge tone={p.isActive ? 'active' : 'default'}>
                      {p.isActive ? 'Active' : 'Archived'}
                    </Badge>
                  </td>
                  <td className="font-mono text-[11px] text-slate-400">
                    {fmtDateTime(p.updatedAt)}
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        className="btn-ghost text-xs py-1 px-2"
                        onClick={() => void openHistory(p)}
                        title="View version history"
                      >
                        <History className="w-3.5 h-3.5" />
                      </button>
                      {canManage && (
                        <>
                          <button
                            type="button"
                            className="btn-ghost text-xs py-1 px-2"
                            onClick={() => openEdit(p)}
                            title="Edit policy"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            className="btn-ghost text-xs py-1 px-2 text-rose-300 hover:text-rose-200"
                            onClick={() => setDeleteTarget(p)}
                            title="Delete policy"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}

      {/* Create / Edit Modal */}
      {editorMode && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editorMode === 'create' ? 'Create Model Access Policy' : 'Edit Model Access Policy'}
        >
          <div className="w-full max-w-2xl max-h-[90vh] bg-[#0e1015] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ScrollText className="w-4 h-4 text-emerald-400" />
                <h3 className="m-0 text-sm font-semibold text-white">
                  {editorMode === 'create'
                    ? 'Create Model Access Policy'
                    : `Edit Policy (Current: v${editingCurrentVersion})`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditorMode(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-4">
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Load Policy Template
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="btn-ghost text-[11px] py-1 px-2.5 border border-rose-500/30 text-rose-200 hover:bg-rose-500/15"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...POLICY_TEMPLATES.uncensored,
                        slug: editorMode === 'edit' ? prev.slug : POLICY_TEMPLATES.uncensored.slug,
                        bumpVersion: editorMode === 'edit' ? true : false,
                      }))
                    }
                  >
                    Uncensored Model Policy (Recommended)
                  </button>
                  <button
                    type="button"
                    className="btn-ghost text-[11px] py-1 px-2.5 border border-amber-500/30 text-amber-200 hover:bg-amber-500/15"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...POLICY_TEMPLATES.restricted,
                        slug: editorMode === 'edit' ? prev.slug : POLICY_TEMPLATES.restricted.slug,
                        bumpVersion: editorMode === 'edit' ? true : false,
                      }))
                    }
                  >
                    Standard Restricted Model Policy
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="admin-field-label block mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    className="admin-input w-full text-xs"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="Uncensored Model Responsibility Policy"
                  />
                </div>
                <div>
                  <label className="admin-field-label block mb-1">Slug *</label>
                  <input
                    type="text"
                    required
                    disabled={editorMode === 'edit'}
                    className="admin-input w-full text-xs font-mono disabled:opacity-60"
                    value={draft.slug}
                    onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                    placeholder="uncensored-model-policy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="admin-field-label block mb-1">Risk Level</label>
                  <select
                    className="admin-select w-full text-xs"
                    value={draft.riskLevel}
                    onChange={(e) =>
                      setDraft({ ...draft, riskLevel: e.target.value as RiskLevel })
                    }
                  >
                    <option value="standard">standard</option>
                    <option value="elevated">elevated</option>
                    <option value="uncensored">uncensored (No Safety Layer)</option>
                  </select>
                </div>
                <div>
                  <label className="admin-field-label block mb-1">
                    Prompt Retention Days (blank = indefinite)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    className="admin-input w-full text-xs font-mono"
                    value={draft.promptRetentionDays}
                    onChange={(e) =>
                      setDraft({ ...draft, promptRetentionDays: e.target.value })
                    }
                    placeholder="90"
                  />
                </div>
              </div>

              <div>
                <label className="admin-field-label block mb-1">Short Warning Summary *</label>
                <input
                  type="text"
                  required
                  maxLength={500}
                  className="admin-input w-full text-xs"
                  value={draft.summary}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="admin-field-label">Full Terms &amp; Policy Content *</label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        previewTab === 'edit'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      onClick={() => setPreviewTab('edit')}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        previewTab === 'preview'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      onClick={() => setPreviewTab('preview')}
                    >
                      Preview
                    </button>
                  </div>
                </div>
                {previewTab === 'edit' ? (
                  <textarea
                    required
                    rows={7}
                    className="admin-input w-full text-xs font-mono leading-relaxed"
                    value={draft.content}
                    onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                  />
                ) : (
                  <div className="min-h-[140px] max-h-60 overflow-y-auto rounded-lg border border-white/10 bg-black/40 p-3 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {draft.content || 'Nothing entered yet.'}
                  </div>
                )}
              </div>

              <div>
                <label className="admin-field-label block mb-1">
                  Prompt Recording Disclosure Notice
                </label>
                <textarea
                  rows={2}
                  className="admin-input w-full text-xs"
                  value={draft.recordingDisclosure}
                  onChange={(e) =>
                    setDraft({ ...draft, recordingDisclosure: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs text-slate-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.requiresAdminApproval}
                    onChange={(e) =>
                      setDraft({ ...draft, requiresAdminApproval: e.target.checked })
                    }
                  />
                  Require Admin Approval
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.requiresIdentityVerification}
                    onChange={(e) =>
                      setDraft({ ...draft, requiresIdentityVerification: e.target.checked })
                    }
                  />
                  Require ID Card Link + Email
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.requiresPolicyAcceptance}
                    onChange={(e) =>
                      setDraft({ ...draft, requiresPolicyAcceptance: e.target.checked })
                    }
                  />
                  Require Explicit Terms Acceptance
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-rose-300 font-medium">
                  <input
                    type="checkbox"
                    checked={draft.recordPrompts}
                    onChange={(e) =>
                      setDraft({ ...draft, recordPrompts: e.target.checked })
                    }
                  />
                  Record All User Prompts (Fail-Closed)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isActive}
                    onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })}
                  />
                  Policy Active
                </label>
              </div>

              {editorMode === 'edit' && (
                <label className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={
                      draft.bumpVersion ||
                      (!editingOriginalRecordPrompts && draft.recordPrompts)
                    }
                    disabled={!editingOriginalRecordPrompts && draft.recordPrompts}
                    onChange={(e) =>
                      setDraft({ ...draft, bumpVersion: e.target.checked })
                    }
                  />
                  <span>
                    <strong>Publish as New Version (v{editingCurrentVersion + 1})</strong> —
                    requires all existing granted users to re-accept the updated policy before
                    their next request.
                    {!editingOriginalRecordPrompts && draft.recordPrompts
                      ? ' (Mandatory because Prompt Recording is being enabled.)'
                      : ''}
                  </span>
                </label>
              )}

              {saveErr && (
                <div className="p-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-300">
                  {saveErr}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  className="btn-ghost text-xs"
                  onClick={() => setEditorMode(null)}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary text-xs">
                  {saving ? 'Saving…' : editorMode === 'create' ? 'Create Policy' : 'Save Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Version History Drawer */}
      {(loadingHistory || historyPolicy || historyErr) && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl h-full bg-[#0e1015] border-l border-white/15 flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="m-0 text-sm font-semibold text-white">
                  Policy Version History
                </h3>
                {historyPolicy && (
                  <div className="text-xs font-mono text-slate-400 mt-0.5">
                    {historyPolicy.title} ({historyPolicy.slug})
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setHistoryPolicy(null)
                  setHistoryErr('')
                }}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-6 space-y-4">
              {loadingHistory ? (
                <CardSkeleton rows={3} />
              ) : historyErr ? (
                <div className="p-4 rounded-xl border border-rose-500/35 bg-rose-500/10 text-xs text-rose-300">
                  {historyErr}
                </div>
              ) : (
                historyPolicy?.versions.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge tone="active">v{v.version}</Badge>
                        {v.recordPrompts && <Badge tone="danger">Recorded</Badge>}
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {fmtDateTime(v.createdAt)}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-white">{v.title}</div>
                    <div className="text-[11px] text-slate-400">{v.summary}</div>
                    <pre className="m-0 p-3 rounded-lg bg-black/40 border border-white/10 text-[11px] text-slate-300 whitespace-pre-wrap font-mono max-h-48 overflow-y-auto">
                      {v.content}
                    </pre>
                    <div className="text-[10px] font-mono text-slate-500 break-all">
                      SHA-256: {v.contentSha256}
                      {v.publishedByEmail ? ` · by ${v.publishedByEmail}` : ''}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          open={true}
          title={`Delete "${deleteTarget.title}"?`}
          message="Policies attached to models or referenced by historical user acceptances cannot be hard-deleted (archive them by unchecking Policy Active instead)."
          confirmLabel={deleting ? 'Deleting…' : 'Delete Policy'}
          tone="danger"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleDelete()}
        />
      )}
    </div>
  )
}
