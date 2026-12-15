'use client'

import { useCallback, useEffect, useState } from 'react'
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
  Terminal,
  RotateCw,
  Trash2,
  ShieldCheck,
  Plus,
  Code2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

type CodeExampleTab = 'python' | 'typescript' | 'curl'
type KeyUsage = { requests: number; credits: number; successRate: number; topModel: string | null; lastUsedAt: string | null }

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
      <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 text-center sm:p-5">
        <p className="m-0 text-[13px] leading-[1.5] text-[var(--mute)]">
          Please sign in to manage API keys.
        </p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 animate-pulse rounded-lg bg-[var(--canvas-3)]" />
        <div className="h-32 animate-pulse rounded-lg bg-[var(--canvas-3)]" />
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

  return (
    <div className="space-y-6">
      {/* 1. Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline)] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Key size={16} aria-hidden className="text-[var(--primary-text)]" />
            <h3 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
              Secret API keys
            </h3>
            <span className="rounded-full border border-[var(--hairline)] bg-[var(--canvas-3)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              {keys.length} {keys.length === 1 ? 'key' : 'keys'}
            </span>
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
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
          >
            <BookOpen size={13} aria-hidden className="text-[var(--primary-text)]" />
            <span className="hidden sm:inline">Documentation</span>
            <ExternalLink size={11} aria-hidden className="hidden text-[var(--mute)] sm:block" />
          </Link>

          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
          >
            <Plus size={14} aria-hidden />
            <span>Generate API key</span>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-[13px]">
          <div className="flex items-center gap-2 text-[var(--danger)]">
            <AlertCircle size={15} aria-hidden className="shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-[12px] font-medium text-[var(--mute)] transition-colors hover:text-[var(--ink)]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. SUCCESS CARD: Key Plaintext (Shown Once!) */}
      {newKeyPlaintext && (
        <div className="space-y-5 rounded-lg border border-[var(--primary-line)] bg-[var(--primary-tint)] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--primary-line)] bg-[var(--primary-tint)] text-[var(--primary-text)]">
                <ShieldCheck size={20} aria-hidden />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
                    API key created
                  </h4>
                  <span className="rounded-full border border-[var(--warn-line)] bg-[var(--warn-tint)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--warn)]">
                    Shown once
                  </span>
                </div>
                <p className="m-0 mt-0.5 text-[13px] leading-[1.5] text-[var(--body)]">
                  Copy this secret key now and store it in your environment variables or vault.
                </p>
              </div>
            </div>
          </div>

          {/* Secret Key Copy Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                Secret API key
              </span>
              <span className="hidden text-[12px] text-[var(--mute)] sm:inline">
                Use the copy button
              </span>
            </div>
            <div className="flex items-center gap-2 overflow-hidden rounded-[10px] border border-[var(--primary-line)] bg-[var(--canvas)] p-2.5 font-mono text-xs text-[var(--primary-text)]">
              <code className="flex-1 truncate select-all px-1">{newKeyPlaintext}</code>
              <button
                type="button"
                onClick={() => copyToClipboard(newKeyPlaintext)}
                aria-label={copied ? 'Key copied' : 'Copy key'}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] bg-[var(--primary)] px-2.5 text-[12px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
              >
                {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy key'}</span>
              </button>
            </div>
          </div>

          {/* Documentation link */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--primary-line)] bg-[var(--primary-tint)] text-[var(--primary-text)]">
                <BookOpen size={18} aria-hidden />
              </div>
              <div>
                <div className="text-[13px] font-medium text-[var(--ink-strong)]">
                  Learn how to use this API key
                </div>
                <div className="hidden text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
                  Docs cover the OpenAI and Anthropic SDKs, endpoints, and token counts.
                </div>
              </div>
            </div>
            <Link
              href="/docs/15-api-keys"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View API docs"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
            >
              <span className="hidden sm:inline">View API docs</span>
              <ExternalLink size={12} aria-hidden />
            </Link>
          </div>

          {/* Quick Implementation Code Preview */}
          <div className="space-y-3 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-2">
              <div className="flex items-center gap-2">
                <Code2 size={15} aria-hidden className="text-[var(--primary-text)]" />
                <span className="text-[13px] font-medium text-[var(--ink-strong)]">
                  Try it right away
                </span>
              </div>
              <div className="flex items-center gap-1">
                {(['python', 'typescript', 'curl'] as CodeExampleTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCodeTab(tab)}
                    className={`h-7 rounded-[8px] px-2.5 font-mono text-[11px] transition-colors ${
                      codeTab === tab
                        ? 'bg-[var(--primary)] font-semibold text-[var(--on-primary-button)]'
                        : 'text-[var(--mute)] hover:bg-[var(--canvas-3)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {tab.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <pre className="m-0 overflow-x-auto rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-3)] p-3 font-mono text-xs leading-relaxed text-[var(--ink)]">
                {snippets[codeTab].code}
              </pre>
              <button
                type="button"
                onClick={() => copySnippet(snippets[codeTab].code)}
                aria-label={copiedSnippet ? 'Code copied' : 'Copy code'}
                className="absolute right-2 top-2 inline-flex h-7 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-2.5 font-mono text-[11px] text-[var(--ink-strong)] transition-colors hover:border-[var(--hairline-soft)]"
              >
                {copiedSnippet ? (
                  <Check size={11} aria-hidden className="text-[var(--primary-text)]" />
                ) : (
                  <Copy size={11} aria-hidden />
                )}
                <span className="hidden sm:inline">{copiedSnippet ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setNewKeyPlaintext(null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
            >
              <CheckCircle2 size={13} aria-hidden className="text-[var(--primary-text)]" />
              <span className="hidden sm:inline">I saved my key</span>
              <span className="sm:hidden">Saved</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. GENERATE KEY FORM MODAL / CARD */}
      {showCreate && (
        <div className="space-y-4 rounded-lg border border-[var(--primary-line)] bg-[var(--canvas-soft)] p-4 sm:p-5">
          <div className="flex items-center gap-2 border-b border-[var(--hairline)] pb-2">
            <Key size={16} aria-hidden className="text-[var(--primary-text)]" />
            <h4 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
              Create a new API key
            </h4>
          </div>

          <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
            Give the key a name so you can tell your apps and environments apart.
          </p>

          <div className="space-y-2">
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Key name
            </label>
            <input
              type="text"
              placeholder="e.g. production-backend, ci-agent, cursor-ide"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleCreate()
              }}
              className="h-9 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 font-mono text-[13px] text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--mute)] focus:border-[var(--primary)]"
              maxLength={64}
              autoFocus
            />
            <span className="block text-[12px] leading-[1.45] text-[var(--mute)]">
              Each key uses your plan&apos;s limit and spends your credits.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="inline-flex h-9 items-center rounded-[10px] px-3.5 text-[13px] font-medium text-[var(--mute)] transition-colors hover:text-[var(--ink)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleCreate()}
              disabled={creating || !name.trim()}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creating ? (
                <RotateCw size={13} aria-hidden className="animate-spin" />
              ) : (
                <Plus size={13} aria-hidden />
              )}
              <span>{creating ? 'Creating…' : 'Create key'}</span>
            </button>
          </div>
        </div>
      )}

      {/* 4. KEY ROTATION CARD */}
      {rotatingId != null && (
        <div className="space-y-4 rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5">
          {rotatedKey ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[var(--primary-text)]">
                <CheckCircle2 size={18} aria-hidden />
                <h4 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
                  New secret key issued
                </h4>
              </div>

              <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
                Copy it now. This is the only time it will be shown.
              </p>

              <div className="flex items-center gap-2 rounded-[10px] border border-[var(--primary-line)] bg-[var(--canvas)] p-2.5 font-mono text-xs text-[var(--primary-text)]">
                <code className="flex-1 truncate px-1">{rotatedKey}</code>
                <button
                  type="button"
                  onClick={() => copyToClipboard(rotatedKey)}
                  aria-label={copied ? 'Key copied' : 'Copy key'}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] bg-[var(--primary)] px-2.5 text-[12px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
                >
                  {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
                  <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="text-[12px] leading-[1.45] text-[var(--mute)]">
                {graceMinutes > 0
                  ? `The previous key still works for ${graceMinutes} more minute${graceMinutes === 1 ? '' : 's'}.`
                  : 'The previous key was revoked right away.'}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setRotatingId(null)
                    setRotatedKey(null)
                  }}
                  className="inline-flex h-9 items-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <RotateCw size={16} aria-hidden className="text-[var(--primary-text)]" />
                <h4 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
                  Rotate secret API key
                </h4>
              </div>

              <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
                A new key replaces this one and keeps the same name and usage. A grace period
                keeps the old key working while your apps switch over.
              </p>

              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                  Keep the previous key working for
                </label>
                <select
                  value={graceMinutes}
                  onChange={(e) => setGraceMinutes(Number(e.target.value))}
                  className="h-9 cursor-pointer rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 font-mono text-[12px] text-[var(--ink-strong)] outline-none focus:border-[var(--primary)]"
                >
                  <option value={0}>No grace period (revoke right away)</option>
                  <option value={15}>15 minutes</option>
                  <option value={60}>1 hour (recommended)</option>
                  <option value={1440}>24 hours</option>
                  <option value={10080}>7 days</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRotatingId(null)}
                  className="inline-flex h-9 items-center rounded-[10px] px-3.5 text-[13px] font-medium text-[var(--mute)] transition-colors hover:text-[var(--ink)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={rotating}
                  onClick={() => void handleRotate(rotatingId)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCw size={13} aria-hidden className={rotating ? 'animate-spin' : undefined} />
                  <span>{rotating ? 'Rotating…' : 'Rotate key'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Revocation Confirmation Dialog */}
      {revokingId != null && (
        <div className="space-y-4 rounded-lg border border-[var(--danger-line)] bg-[var(--canvas-soft)] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-[var(--danger)]">
            <Trash2 size={16} aria-hidden />
            <h4 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
              Revoke API key
            </h4>
          </div>
          <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
            Any app, agent, or CI pipeline using this key will be rejected right away.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRevokingId(null)}
              className="inline-flex h-9 items-center rounded-[10px] px-3.5 text-[13px] font-medium text-[var(--mute)] transition-colors hover:text-[var(--ink)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={revoking}
              onClick={() => void handleRevoke(revokingId)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--danger-line)] bg-[var(--danger-tint)] px-3 text-[12px] font-medium text-[var(--danger)] transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              {revoking ? (
                <RotateCw size={13} aria-hidden className="animate-spin" />
              ) : (
                <Trash2 size={13} aria-hidden />
              )}
              <span>{revoking ? 'Revoking…' : 'Revoke now'}</span>
            </button>
          </div>
        </div>
      )}

      {/* 5. API KEYS TABLE */}
      {keys.length === 0 ? (
        <div className="space-y-4 rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-8 text-center sm:p-10">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-3)] text-[var(--mute)]">
            <Key size={20} aria-hidden />
          </div>
          <div className="space-y-1">
            <h4 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
              No API keys yet
            </h4>
            <p className="mx-auto max-w-sm text-[13px] leading-[1.5] text-[var(--mute)]">
              Create a secret key to call Rayu-hosted models from your own code or agents.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
          >
            <Plus size={14} aria-hidden />
            <span>Create API key</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)]">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] px-4 py-3">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Usage by key
            </span>
            <select
              value={usageDays}
              onChange={(e) => setUsageDays(Number(e.target.value) as 7 | 30 | 90)}
              aria-label="Usage window"
              className="h-8 rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas)] px-2 font-mono text-[11px] text-[var(--ink-strong)] outline-none focus:border-[var(--primary)]"
            >
              <option value={7}>7 days</option>
              <option value={30}>30 days</option>
              <option value={90}>90 days</option>
            </select>
          </div>
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
                <th className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                  Key
                </th>
                <th className="hidden px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)] sm:table-cell">
                  Token
                </th>
                <th className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                  Status
                </th>
                <th className="hidden px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)] sm:table-cell">
                  Last used
                </th>
                <th className="hidden px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)] md:table-cell">
                  Usage
                </th>
                <th className="px-4 py-3 text-right font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {keys.map((k) => {
                const st = keyStatus(k)
                const isActive = st === 'active'
                const isExpired = st === 'expired'

                return (
                  <tr key={k.id} className="transition-colors hover:bg-[var(--canvas-3)]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas-3)] text-[var(--body)]">
                          <Key size={13} aria-hidden />
                        </div>
                        <div className="min-w-0">
                          <span className="block font-mono text-[12px] font-semibold text-[var(--ink-strong)]">
                            {k.name}
                          </span>
                          {/* Metadata line: explanatory, phones get the name only. */}
                          <span className="mt-0.5 hidden font-mono text-[10px] text-[var(--mute)] sm:block">
                            {k.rotatedFromId != null
                              ? `Rolled from #${k.rotatedFromId}`
                              : k.maskedKey}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-[12px] text-[var(--body)] sm:table-cell">
                      <code className="rounded-[6px] border border-[var(--hairline)] bg-[var(--canvas-3)] px-2 py-1">
                        {k.maskedKey}
                      </code>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${
                          isActive
                            ? 'border-[var(--primary-line)] bg-[var(--primary-tint)] text-[var(--primary-text)]'
                            : isExpired
                              ? 'border-[var(--warn-line)] bg-[var(--warn-tint)] text-[var(--warn)]'
                              : 'border-[var(--danger-line)] bg-[var(--danger-tint)] text-[var(--danger)]'
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {st}
                      </span>
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-[12px] text-[var(--mute)] sm:table-cell">
                      {formatLastUsed(k.lastUsedAt)}
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-[11px] text-[var(--mute)] md:table-cell">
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
                    <td className="px-4 py-3 text-right">
                      {isActive && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setRotatingId(k.id)
                              setRotatedKey(null)
                            }}
                            aria-label={`Rotate ${k.name}`}
                            title="Rotate key"
                            className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-2 text-[12px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
                          >
                            <RotateCw size={12} aria-hidden />
                            <span className="hidden sm:inline">Rotate</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRevokingId(k.id)}
                            aria-label={`Revoke ${k.name}`}
                            title="Revoke key"
                            className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[var(--danger-line)] bg-[var(--danger-tint)] px-2 text-[12px] font-medium text-[var(--danger)] transition-colors"
                          >
                            <Trash2 size={12} aria-hidden />
                            <span className="hidden sm:inline">Revoke</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 6. Integration Reference Card (Always Accessible) */}
      <div className="space-y-4 rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5">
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
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--primary-text)] hover:underline"
          >
            <span className="hidden sm:inline">Read full API reference</span>
            <span className="sm:hidden">API reference</span>
            <ExternalLink size={12} aria-hidden />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-3)] p-3.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Gateway base URL
            </div>
            <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas)] p-2 font-mono text-[12px] text-[var(--ink-strong)]">
              <code>https://gateway.rayucode.com/v1</code>
              <button
                type="button"
                onClick={copyBaseUrl}
                aria-label={copiedBaseUrl ? 'Base URL copied' : 'Copy base URL'}
                title="Copy base URL"
                className="text-[var(--mute)] transition-colors hover:text-[var(--ink)]"
              >
                {copiedBaseUrl ? (
                  <Check size={12} aria-hidden className="text-[var(--primary-text)]" />
                ) : (
                  <Copy size={12} aria-hidden />
                )}
              </button>
            </div>
            <div className="text-[12px] leading-[1.45] text-[var(--mute)]">
              Supports /chat/completions and /messages
            </div>
          </div>

          <div className="space-y-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-3)] p-3.5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Header authentication
            </div>
            <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas)] p-2 font-mono text-[12px] text-[var(--ink-strong)]">
              <code>Authorization: Bearer rayu_sk_live_...</code>
              <button
                type="button"
                onClick={copyHeader}
                aria-label={copiedHeader ? 'Header copied' : 'Copy header'}
                title="Copy header"
                className="text-[var(--mute)] transition-colors hover:text-[var(--ink)]"
              >
                {copiedHeader ? (
                  <Check size={12} aria-hidden className="text-[var(--primary-text)]" />
                ) : (
                  <Copy size={12} aria-hidden />
                )}
              </button>
            </div>
            <div className="text-[12px] leading-[1.45] text-[var(--mute)]">
              Also accepts x-api-key: rayu_sk_live_...
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
