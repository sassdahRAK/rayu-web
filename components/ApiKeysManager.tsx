'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { apiUrl } from '@/lib/config'
import {
  type ApiKeyRow,
  formatLastUsed,
  keyStatus,
} from '@/lib/apiKeys'
import {
  Key,
  Copy,
  Check,
  ExternalLink,
  BookOpen,
  RotateCw,
  Trash2,
  ShieldCheck,
  Plus,
  Code2,
  CheckCircle2,
  AlertCircle,
  Terminal,
} from 'lucide-react'
import {
  actionClass,
  Button,
  Dialog,
  EmptyState,
  Pill,
  Skeleton,
} from '@/components/app/ui'

type CodeExampleTab = 'python' | 'typescript' | 'curl'
type KeyUsage = { requests: number; credits: number; successRate: number; topModel: string | null; lastUsedAt: string | null }

const GROUP_ORDER = ['active', 'expired', 'revoked'] as const
type KeyGroupStatus = (typeof GROUP_ORDER)[number]
const GROUP_LABEL: Record<KeyGroupStatus, string> = {
  active: 'Active',
  expired: 'Expired',
  revoked: 'Revoked',
}
const TH =
  'px-4 py-2.5 text-left font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]'
const CODE_BTN =
  'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[9px] border border-[var(--code-hairline)] bg-[var(--code-raised)] px-3 font-mono text-[12px] font-medium text-[var(--surface-demo-ink)] transition-colors hover:bg-white/10'

function ErrorNote({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-[12px] border border-[var(--danger-line)] bg-[var(--danger-tint)] p-3.5 text-[13px]"
    >
      <div className="flex items-start gap-2 text-[var(--danger)]">
        <AlertCircle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="h-9 shrink-0 rounded-lg px-2 text-[12px] font-medium text-[var(--ink)] underline decoration-dashed underline-offset-2 hover:text-[var(--primary-text)]"
        >
          Dismiss
        </button>
      )}
    </div>
  )
}

export default function ApiKeysManager({
  token,
}: {
  token: string | null
}) {
  const [keys, setKeys] = useState<ApiKeyRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [newKeyPlaintext, setNewKeyPlaintext] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [copied, setCopied] = useState(false)
  const [copiedSnippet, setCopiedSnippet] = useState(false)
  const [codeTab, setCodeTab] = useState<CodeExampleTab>('python')
  const [usageDays, setUsageDays] = useState<7 | 30 | 90>(30)
  const [keyUsage, setKeyUsage] = useState<Record<number, KeyUsage>>({})

  // Rotation state
  const [rotatingId, setRotatingId] = useState<number | null>(null)
  const [rotatedKey, setRotatedKey] = useState<string | null>(null)
  const [rotating, setRotating] = useState(false)
  const [graceMinutes, setGraceMinutes] = useState(60)

  // Revocation modal state
  const [revokingId, setRevokingId] = useState<number | null>(null)
  const [revoking, setRevoking] = useState(false)

  const revealRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (newKeyPlaintext) revealRef.current?.focus()
  }, [newKeyPlaintext])

  const fetchKeys = useCallback(async () => {
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const res = await fetch(apiUrl('/me/api-keys'), {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setKeys((await res.json()) as ApiKeyRow[])
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void fetchKeys()
  }, [fetchKeys])

  useEffect(() => {
    if (!token || keys.length === 0) return
    let canceled = false
    void Promise.all(keys.map(async (key) => {
      const res = await fetch(apiUrl(`/me/api-keys/${key.id}/usage?days=${usageDays}`), {
        headers: { Authorization: `Bearer ${token}` },
      })
      return [key.id, res.ok ? await res.json() as KeyUsage : null] as const
    })).then((rows) => {
      if (!canceled) setKeyUsage(Object.fromEntries(rows.filter((row) => row[1] != null)) as Record<number, KeyUsage>)
    })
    return () => { canceled = true }
  }, [token, keys, usageDays])

  const handleCreate = async () => {
    if (!token || !name.trim()) return
    setCreating(true)
    setError(null)
    try {
      const res = await fetch(apiUrl('/me/api-keys'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: name.trim() }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string }
        throw new Error(body.message || `HTTP ${res.status}`)
      }
      const data = (await res.json()) as { key: string }
      setNewKeyPlaintext(data.key)
      setName('')
      setShowCreate(false)
      void fetchKeys()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setCreating(false)
    }
  }

  const handleRotate = async (id: number) => {
    if (!token) return
    setRotating(true)
    setError(null)
    try {
      const res = await fetch(apiUrl(`/me/api-keys/${id}/rotate`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ graceMinutes }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string }
        throw new Error(body.message ?? `HTTP ${res.status}`)
      }
      const created = (await res.json()) as { key: string }
      setRotatedKey(created.key)
      await fetchKeys()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRotating(false)
    }
  }

  const handleRevoke = async (id: number) => {
    if (!token) return
    setRevoking(true)
    try {
      await fetch(apiUrl(`/me/api-keys/${id}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      setRevokingId(null)
      void fetchKeys()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRevoking(false)
    }
  }

  const [copiedBaseUrl, setCopiedBaseUrl] = useState(false)
  const [copiedHeader, setCopiedHeader] = useState(false)

  const copyToClipboard = (text: string) => {
    void navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const copySnippet = (text: string) => {
    void navigator.clipboard.writeText(text)
    setCopiedSnippet(true)
    setTimeout(() => setCopiedSnippet(false), 2000)
  }

  const copyBaseUrl = () => {
    void navigator.clipboard.writeText('https://gateway.rayucode.com/v1')
    setCopiedBaseUrl(true)
    setTimeout(() => setCopiedBaseUrl(false), 2000)
  }

  const copyHeader = () => {
    void navigator.clipboard.writeText('Authorization: Bearer rayu_sk_live_...')
    setCopiedHeader(true)
    setTimeout(() => setCopiedHeader(false), 2000)
  }

  // Gate on the Rayu token, NOT NextAuth's `status`: an email/password user
  // holds a `rayu_session` with no NextAuth cookie, so `unauthenticated` does
  // not mean signed out here. A present token always does the managing.
  if (!token) {
    return (
      <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 text-center sm:p-5">
        <p className="m-0 text-[13px] leading-[1.5] text-[var(--mute)]">
          Please sign in to manage API keys.
        </p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton h={48} />
        <Skeleton h={180} />
      </div>
    )
  }

  const activeKeyForSnippet = newKeyPlaintext || rotatedKey || 'rayu_sk_live_YOUR_API_KEY'

  const snippets: Record<CodeExampleTab, { title: string; code: string }> = {
    python: {
      title: 'Python (OpenAI SDK)',
      code: `from openai import OpenAI

client = OpenAI(
    api_key="${activeKeyForSnippet}",
    base_url="https://gateway.rayucode.com/v1"
)

response = client.chat.completions.create(
    model="deepseek-v3",
    messages=[{"role": "user", "content": "Hello Rayu!"}],
    stream=True
)

for chunk in response:
    if chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="")`,
    },
    typescript: {
      title: 'TypeScript (Node.js)',
      code: `import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: '${activeKeyForSnippet}',
  baseURL: 'https://gateway.rayucode.com/v1',
});

const stream = await client.chat.completions.create({
  model: 'deepseek-v3',
  messages: [{ role: 'user', content: 'Hello Rayu!' }],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content || '');
}`,
    },
    curl: {
      title: 'cURL (REST API)',
      code: `curl https://gateway.rayucode.com/v1/chat/completions \
  -H "Authorization: Bearer ${activeKeyForSnippet}" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "deepseek-v3",
    "messages": [{"role": "user", "content": "Hello Rayu!"}],
    "stream": true
  }'`,
    },
  }

  const groups = GROUP_ORDER.map((status) => ({
    status,
    rows: keys.filter((k) => keyStatus(k) === status),
  })).filter((g) => g.rows.length > 0)

  const modalOpen = showCreate || rotatingId != null || revokingId != null

  return (
    <div className="space-y-6">
      {/* 1. Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline)] pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Key size={16} aria-hidden className="text-[var(--primary-text)]" />
            <h3 className="m-0 text-[16px] font-semibold tracking-[-0.015em] text-[var(--ink-strong)]">
              Secret API keys
            </h3>
            <Pill>
              {keys.length} {keys.length === 1 ? 'key' : 'keys'}
            </Pill>
          </div>
          <p className="m-0 mt-1 hidden text-[13px] leading-[1.5] text-[var(--mute)] sm:block">
            Use these keys to call Rayu-hosted models from your own apps and agents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/docs/15-api-keys"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Documentation"
            className={actionClass('outline', 'md')}
          >
            <BookOpen size={14} aria-hidden />
            <span className="hidden sm:inline">Documentation</span>
            <ExternalLink size={11} aria-hidden className="hidden text-[var(--mute)] sm:block" />
          </Link>

          <Button onClick={() => { setError(null); setShowCreate(true) }}>
            <Plus size={15} aria-hidden />
            <span>Generate API key</span>
          </Button>
        </div>
      </div>

      {/* Error outside a modal */}
      {error && !modalOpen && <ErrorNote message={error} onDismiss={() => setError(null)} />}

      {/* 2. Reveal-once secret (graphite surface) */}
      {newKeyPlaintext && (
        <section
          ref={revealRef}
          tabIndex={-1}
          aria-label="New API key"
          className="rc-code overflow-hidden rounded-[16px] outline-none"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--code-hairline)] p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--code-raised)] text-[var(--rail-active)]">
                <ShieldCheck size={20} aria-hidden />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="m-0 text-[16px] font-semibold tracking-[-0.015em] text-[var(--surface-demo-ink)]">
                    API key created
                  </h4>
                  <span className="rounded-full border border-[var(--code-hairline)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--code-warn)]">
                    Shown once
                  </span>
                </div>
                <p className="rc-code-muted m-0 mt-1 max-w-[52ch] text-[13px] leading-[1.5]">
                  Copy this secret key now and store it in your environment variables or vault. It
                  will not be shown again.
                </p>
              </div>
            </div>
            <span className="sr-only" role="status">
              API key created. Copy it now; it will not be shown again.
            </span>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--code-muted)]">
                  Secret API key
                </span>
                <span className="rc-code-muted hidden text-[12px] sm:inline">
                  Use the copy button
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[var(--code-hairline)] bg-black/30 p-2.5">
                <code className="min-w-0 flex-1 select-all truncate px-1.5 font-mono text-[13px] text-[var(--rail-active)]">
                  {newKeyPlaintext}
                </code>
                <button
                  type="button"
                  onClick={() => copyToClipboard(newKeyPlaintext)}
                  aria-label={copied ? 'Key copied' : 'Copy key'}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[9px] bg-[var(--rail-active)] px-3.5 text-[12.5px] font-semibold text-[#10091e] transition-opacity hover:opacity-90"
                >
                  {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                  <span>{copied ? 'Copied' : 'Copy key'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--code-hairline)] bg-[var(--code-raised)] p-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-white/[0.07] text-[var(--rail-active)]">
                  <BookOpen size={17} aria-hidden />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[var(--surface-demo-ink)]">
                    Learn how to use this API key
                  </div>
                  <div className="rc-code-muted hidden text-[12px] leading-[1.45] sm:block">
                    Docs cover the OpenAI and Anthropic SDKs, endpoints, and token counts.
                  </div>
                </div>
              </div>
              <Link
                href="/docs/15-api-keys"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View API docs"
                className={CODE_BTN}
              >
                <span className="hidden sm:inline">View API docs</span>
                <span className="sm:hidden">Docs</span>
                <ExternalLink size={12} aria-hidden />
              </Link>
            </div>

            <div className="space-y-3 rounded-[12px] border border-[var(--code-hairline)] bg-black/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--code-hairline)] pb-2.5">
                <div className="flex items-center gap-2">
                  <Code2 size={15} aria-hidden className="text-[var(--rail-active)]" />
                  <span className="text-[13px] font-medium text-[var(--surface-demo-ink)]">
                    Try it right away
                  </span>
                </div>
                <div role="group" aria-label="Code example language" className="flex items-center gap-1">
                  {(['python', 'typescript', 'curl'] as CodeExampleTab[]).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setCodeTab(tab)}
                      aria-pressed={codeTab === tab}
                      className={`h-9 rounded-[8px] px-3 font-mono text-[11px] transition-colors ${
                        codeTab === tab
                          ? 'bg-[var(--rail-active)] font-semibold text-[#10091e]'
                          : 'text-[var(--code-muted)] hover:bg-white/[0.06] hover:text-[var(--surface-demo-ink)]'
                      }`}
                    >
                      {tab.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <pre className="m-0 overflow-x-auto rounded-[10px] border border-[var(--code-hairline)] bg-black/25 p-3.5 pr-20 font-mono text-[12px] leading-[1.65] text-[var(--surface-demo-ink)]">
                  {snippets[codeTab].code}
                </pre>
                <button
                  type="button"
                  onClick={() => copySnippet(snippets[codeTab].code)}
                  aria-label={copiedSnippet ? 'Code copied' : 'Copy code'}
                  className={`${CODE_BTN} absolute right-2 top-2 h-9`}
                >
                  {copiedSnippet ? (
                    <Check size={12} aria-hidden />
                  ) : (
                    <Copy size={12} aria-hidden />
                  )}
                  <span className="hidden sm:inline">{copiedSnippet ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setNewKeyPlaintext(null)}
                className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[var(--rail-active)] px-4 text-[13px] font-semibold text-[#10091e] transition-opacity hover:opacity-90"
              >
                <CheckCircle2 size={15} aria-hidden />
                <span className="hidden sm:inline">I saved my key</span>
                <span className="sm:hidden">Saved</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 3. Key list, grouped by state */}
      {keys.length === 0 ? (
        <EmptyState
          title="No API keys yet"
          description="Create a secret key to call Rayu-hosted models from your own code or agents."
          action={
            <Button onClick={() => { setError(null); setShowCreate(true) }}>
              <Plus size={15} aria-hidden />
              <span>Create API key</span>
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h4 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
                Keys
              </h4>
              <p className="m-0 mt-1 hidden text-[12.5px] leading-[1.5] text-[var(--mute)] sm:block">
                Rotate a key to switch secrets without downtime, or revoke it to stop access now.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor="api-key-usage-window"
                className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]"
              >
                Usage window
              </label>
              <select
                id="api-key-usage-window"
                value={usageDays}
                onChange={(e) => setUsageDays(Number(e.target.value) as 7 | 30 | 90)}
                className="h-11 cursor-pointer rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3 font-mono text-[12px] text-[var(--ink-strong)] focus:border-[var(--primary)]"
              >
                <option value={7}>7 days</option>
                <option value={30}>30 days</option>
                <option value={90}>90 days</option>
              </select>
            </div>
          </div>

          {groups.map((group) => (
            <section key={group.status} className="space-y-2">
              <div className="flex items-center gap-2">
                <h5 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--mute)]">
                  {GROUP_LABEL[group.status]}
                </h5>
                <span className="font-mono text-[10.5px] tabular-nums text-[var(--mute)]">
                  {group.rows.length}
                </span>
              </div>
              <div className="rc-cards overflow-x-auto rounded-[12px] border border-[var(--hairline)] bg-[var(--canvas-soft)]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <caption className="sr-only">{GROUP_LABEL[group.status]} API keys</caption>
                  <thead>
                    <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
                      <th className={TH}>Key</th>
                      <th className={`${TH} hidden md:table-cell`}>Token</th>
                      <th className={TH}>Status</th>
                      <th className={TH}>Last used</th>
                      <th className={`${TH} hidden md:table-cell`}>Usage</th>
                      <th className={`${TH} text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline)]">
                    {group.rows.map((k) => {
                      const st = keyStatus(k)
                      const isActive = st === 'active'
                      const isExpired = st === 'expired'

                      return (
                        <tr key={k.id} className="transition-colors hover:bg-[var(--canvas)]">
                          <td className="px-4 py-3" data-label="">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas-3)] text-[var(--body)]">
                                <Key size={14} aria-hidden />
                              </div>
                              <div className="min-w-0">
                                <span className="block font-mono text-[12.5px] font-semibold text-[var(--ink-strong)]">
                                  {k.name}
                                </span>
                                <span className="mt-0.5 block truncate font-mono text-[10.5px] text-[var(--mute)]">
                                  {k.rotatedFromId != null
                                    ? `Rolled from #${k.rotatedFromId}`
                                    : k.maskedKey}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td
                            className="hidden px-4 py-3 font-mono text-[12px] text-[var(--body)] md:table-cell"
                            data-label="Token"
                          >
                            <code className="rounded-[6px] border border-[var(--hairline)] bg-[var(--canvas-3)] px-2 py-1">
                              {k.maskedKey}
                            </code>
                          </td>
                          <td className="px-4 py-3" data-label="Status">
                            <Pill
                              tone={isActive ? 'positive' : isExpired ? 'warning' : 'danger'}
                              dot
                            >
                              {st}
                            </Pill>
                          </td>
                          <td
                            className="whitespace-nowrap px-4 py-3 font-mono text-[12px] text-[var(--mute)]"
                            data-label="Last used"
                          >
                            {formatLastUsed(k.lastUsedAt)}
                          </td>
                          <td
                            className="hidden px-4 py-3 font-mono text-[11.5px] leading-[1.5] text-[var(--mute)] md:table-cell"
                            data-label="Usage"
                          >
                            {keyUsage[k.id] ? (
                              <>
                                <span className="text-[var(--ink-strong)]">
                                  {keyUsage[k.id].requests.toLocaleString()} requests,{' '}
                                  {keyUsage[k.id].credits.toLocaleString()} credits
                                </span>
                                <br />
                                <span>
                                  {keyUsage[k.id].topModel ?? 'No model yet'},{' '}
                                  {(keyUsage[k.id].successRate * 100).toFixed(1)}% success
                                </span>
                              </>
                            ) : (
                              'No usage in this window'
                            )}
                          </td>
                          <td className="px-4 py-3 text-right" data-label="Actions">
                            {isActive ? (
                              <div className="inline-flex items-center gap-1.5">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setError(null)
                                    setRotatingId(k.id)
                                    setRotatedKey(null)
                                  }}
                                  aria-label={`Rotate ${k.name}`}
                                  title="Rotate key"
                                >
                                  <RotateCw size={12} aria-hidden />
                                  <span className="hidden sm:inline">Rotate</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-[var(--danger)] hover:bg-[var(--danger-tint)]"
                                  onClick={() => {
                                    setError(null)
                                    setRevokingId(k.id)
                                  }}
                                  aria-label={`Revoke ${k.name}`}
                                  title="Revoke key"
                                >
                                  <Trash2 size={12} aria-hidden />
                                  <span className="hidden sm:inline">Revoke</span>
                                </Button>
                              </div>
                            ) : (
                              <span className="font-mono text-[11px] text-[var(--mute)]">None</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* 4. Integration Reference Card (always accessible) */}
      <section className="rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-3">
          <div className="flex items-center gap-2">
            <Terminal size={16} aria-hidden className="text-[var(--primary-text)]" />
            <h4 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
              Connect to Rayu
            </h4>
          </div>
          <Link
            href="/docs/15-api-keys"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Read full API reference"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-1.5 text-[12.5px] font-medium text-[var(--primary-text)] hover:underline"
          >
            <span className="hidden sm:inline">Read full API reference</span>
            <span className="sm:hidden">API reference</span>
            <ExternalLink size={12} aria-hidden />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="min-w-0 rounded-[12px] border border-[var(--hairline)] bg-[var(--canvas)] p-3.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--mute)]">
              Gateway base URL
            </div>
            <div className="rc-code mt-1.5 flex items-center justify-between gap-2 rounded-[10px] py-1.5 pl-3 pr-1.5">
              <code className="min-w-0 overflow-x-auto whitespace-nowrap font-mono text-[12px]">
                https://gateway.rayucode.com/v1
              </code>
              <button
                type="button"
                onClick={copyBaseUrl}
                aria-label={copiedBaseUrl ? 'Base URL copied' : 'Copy base URL'}
                title="Copy base URL"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[var(--code-muted)] transition-colors hover:bg-white/10 hover:text-[var(--surface-demo-ink)]"
              >
                {copiedBaseUrl ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
              </button>
            </div>
            <div className="mt-2 text-[12px] leading-[1.45] text-[var(--mute)]">
              Supports /chat/completions and /messages
            </div>
          </div>

          <div className="min-w-0 rounded-[12px] border border-[var(--hairline)] bg-[var(--canvas)] p-3.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--mute)]">
              Header authentication
            </div>
            <div className="rc-code mt-1.5 flex items-center justify-between gap-2 rounded-[10px] py-1.5 pl-3 pr-1.5">
              <code className="min-w-0 overflow-x-auto whitespace-nowrap font-mono text-[12px]">
                Authorization: Bearer rayu_sk_live_...
              </code>
              <button
                type="button"
                onClick={copyHeader}
                aria-label={copiedHeader ? 'Header copied' : 'Copy header'}
                title="Copy header"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-[var(--code-muted)] transition-colors hover:bg-white/10 hover:text-[var(--surface-demo-ink)]"
              >
                {copiedHeader ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
              </button>
            </div>
            <div className="mt-2 text-[12px] leading-[1.45] text-[var(--mute)]">
              Also accepts x-api-key: rayu_sk_live_...
            </div>
          </div>
        </div>
      </section>

      {/* 5. Create dialog */}
      <Dialog
        open={showCreate}
        onClose={() => {
          if (!creating) setShowCreate(false)
        }}
        title="Create a new API key"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowCreate(false)} disabled={creating}>
              Cancel
            </Button>
            <Button onClick={() => void handleCreate()} disabled={creating || !name.trim()}>
              {creating ? (
                <RotateCw size={14} aria-hidden className="animate-spin" />
              ) : (
                <Plus size={14} aria-hidden />
              )}
              <span>{creating ? 'Creating…' : 'Create key'}</span>
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="m-0 text-[13px] leading-[1.55] text-[var(--body)]">
            Give the key a name so you can tell your apps and environments apart.
          </p>
          {error && <ErrorNote message={error} />}
          <label className="block">
            <span className="mb-1.5 block font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[var(--mute)]">
              Key name
            </span>
            <input
              data-autofocus
              type="text"
              placeholder="e.g. production-backend, ci-agent, cursor-ide"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleCreate()
              }}
              className="h-11 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 font-mono text-[13px] text-[var(--ink)] placeholder:text-[var(--mute)] focus:border-[var(--primary)]"
              maxLength={64}
            />
          </label>
          <p className="m-0 text-[12px] leading-[1.45] text-[var(--mute)]">
            Each key uses your plan&apos;s limit and spends your credits.
          </p>
        </div>
      </Dialog>

      {/* 6. Rotate dialog */}
      <Dialog
        open={rotatingId != null}
        onClose={() => {
          if (!rotating) {
            setRotatingId(null)
            setRotatedKey(null)
          }
        }}
        title={rotatedKey ? 'New secret key issued' : 'Rotate secret API key'}
        footer={
          rotatedKey ? (
            <Button
              onClick={() => {
                setRotatingId(null)
                setRotatedKey(null)
              }}
            >
              Done
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                onClick={() => setRotatingId(null)}
                disabled={rotating}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (rotatingId != null) void handleRotate(rotatingId)
                }}
                disabled={rotating}
              >
                <RotateCw size={14} aria-hidden className={rotating ? 'animate-spin' : undefined} />
                <span>{rotating ? 'Rotating…' : 'Rotate key'}</span>
              </Button>
            </>
          )
        }
      >
        {rotatedKey ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[var(--success)]">
              <CheckCircle2 size={18} aria-hidden />
              <span className="text-[13px] font-medium text-[var(--ink-strong)]">
                Copy it now. This is the only time it will be shown.
              </span>
            </div>
            <div className="rc-code flex items-center gap-2 rounded-[12px] p-2.5">
              <code className="min-w-0 flex-1 select-all truncate px-1.5 font-mono text-[12.5px] text-[var(--rail-active)]">
                {rotatedKey}
              </code>
              <button
                type="button"
                onClick={() => copyToClipboard(rotatedKey)}
                aria-label={copied ? 'Key copied' : 'Copy key'}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[9px] bg-[var(--rail-active)] px-3 text-[12px] font-semibold text-[#10091e] transition-opacity hover:opacity-90"
              >
                {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="m-0 text-[12.5px] leading-[1.55] text-[var(--mute)]">
              {graceMinutes > 0
                ? `The previous key still works for ${graceMinutes} more minute${graceMinutes === 1 ? '' : 's'}.`
                : 'The previous key was revoked right away.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="m-0 text-[13px] leading-[1.55] text-[var(--body)]">
              A new key replaces this one and keeps the same name and usage. A grace period
              keeps the old key working while your apps switch over.
            </p>
            {error && <ErrorNote message={error} />}
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[var(--mute)]">
                Keep the previous key working for
              </span>
              <select
                data-autofocus
                value={graceMinutes}
                onChange={(e) => setGraceMinutes(Number(e.target.value))}
                className="h-11 w-full cursor-pointer rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 font-mono text-[12.5px] text-[var(--ink-strong)] focus:border-[var(--primary)]"
              >
                <option value={0}>No grace period (revoke right away)</option>
                <option value={15}>15 minutes</option>
                <option value={60}>1 hour (recommended)</option>
                <option value={1440}>24 hours</option>
                <option value={10080}>7 days</option>
              </select>
            </label>
          </div>
        )}
      </Dialog>

      {/* 7. Revoke confirmation dialog */}
      <Dialog
        open={revokingId != null}
        onClose={() => {
          if (!revoking) setRevokingId(null)
        }}
        title="Revoke API key"
        footer={
          <>
            <Button variant="ghost" data-autofocus onClick={() => setRevokingId(null)} disabled={revoking}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={revoking}
              onClick={() => {
                if (revokingId != null) void handleRevoke(revokingId)
              }}
            >
              {revoking ? (
                <RotateCw size={14} aria-hidden className="animate-spin" />
              ) : (
                <Trash2 size={14} aria-hidden />
              )}
              <span>{revoking ? 'Revoking…' : 'Revoke now'}</span>
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="m-0 text-[13px] leading-[1.55] text-[var(--body)]">
            Any app, agent, or CI pipeline using this key will be rejected right away.
          </p>
          {error && <ErrorNote message={error} />}
        </div>
      </Dialog>
    </div>
  )
}
