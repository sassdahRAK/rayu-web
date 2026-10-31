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
  ArrowRight,
  Code2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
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
  // not mean signed out here — a present token always does the managing.
  if (!token) {
    return (
      <div className="rounded-xl border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6 text-center">
        <p className="text-sm font-mono text-[var(--mute)] m-0">Please sign in to manage API keys.</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 rounded-xl bg-[var(--canvas-3)] animate-pulse" />
        <div className="h-32 rounded-xl bg-[var(--canvas-3)] animate-pulse" />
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
      <div className="flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-[var(--hairline)]">
        <div>
          <div className="flex items-center gap-2">
            <Key size={18} className="text-[var(--primary-text)]" />
            <h3 className="text-base font-bold font-sans text-[var(--ink-strong)] m-0">Secret API Keys</h3>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[var(--canvas-3)] text-[var(--mute)] border border-[var(--hairline)]">
              {keys.length} {keys.length === 1 ? 'key' : 'keys'}
            </span>
          </div>
          <p className="text-xs text-[var(--mute)] font-sans m-0 mt-0.5">
            Authenticate programmatic requests to Rayu-hosted foundation models
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/docs/15-api-keys"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium text-[var(--body)] bg-[var(--canvas-3)] hover:border-[var(--hairline-soft)] border border-[var(--hairline)] hover:border-[var(--hairline-soft)] transition-colors"
          >
            <BookOpen size={13} className="text-[var(--primary-text)]" />
            <span>Documentation</span>
            <ExternalLink size={11} className="text-[var(--mute)]" />
          </Link>

          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-soft)]  transition-all cursor-pointer"
          >
            <Plus size={14} />
            <span>Generate API Key</span>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-[var(--danger)] font-mono text-xs">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-mono text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. SUCCESS CARD: Key Plaintext (Shown Once!) */}
      {newKeyPlaintext && (
        <div className="rounded-lg border border-[var(--primary-line)] bg-[var(--primary-tint)] p-6  space-y-5 animate-in fade-in duration-300">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[var(--primary-tint)] border border-[var(--primary-line)] flex items-center justify-center text-[var(--primary-text)] shrink-0">
                <ShieldCheck size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-bold font-sans text-[var(--ink-strong)] m-0">API Key Generated Successfully</h4>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--warn-tint)] text-[var(--warn)] border border-[var(--warn-line)] uppercase tracking-wide">
                    Shown Only Once
                  </span>
                </div>
                <p className="text-xs text-[var(--mute)] font-sans m-0 mt-0.5">
                  Copy and store this secret key securely in your environment variables or vault.
                </p>
              </div>
            </div>
          </div>

          {/* Secret Key Copy Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono text-[var(--mute)]">
              <span>Secret API Key Token:</span>
              <span className="text-[var(--primary-text)]">Click copy below</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--canvas)] border border-[var(--primary-line)] font-mono text-xs text-[var(--primary-text)] overflow-hidden">
              <code className="flex-1 truncate select-all px-1">{newKeyPlaintext}</code>
              <button
                type="button"
                onClick={() => copyToClipboard(newKeyPlaintext)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-xs font-semibold bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-soft)] transition-all cursor-pointer shrink-0"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Key'}</span>
              </button>
            </div>
          </div>

          {/* DOCUMENTATION LINK BANNER (Core User Request!) */}
          <div className="p-4 rounded-xl bg-[rgba(54,197,255,0.06)] border border-[rgba(54,197,255,0.25)] flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[rgba(54,197,255,0.12)] border border-[rgba(54,197,255,0.3)] text-[var(--primary-text)] flex items-center justify-center shrink-0">
                <BookOpen size={18} />
              </div>
              <div>
                <div className="text-xs font-mono font-bold text-[var(--ink-strong)]">
                  Learn How to Implement with This API Key
                </div>
                <div className="text-[11px] text-[var(--mute)] font-sans">
                  Complete documentation covering OpenAI & Anthropic SDK compatibility, endpoints, and token counts.
                </div>
              </div>
            </div>
            <Link
              href="/docs/15-api-keys"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-soft)] transition-all shrink-0 shadow-sm"
            >
              <span>View API Implementation Docs</span>
              <ExternalLink size={12} />
            </Link>
          </div>

          {/* Quick Implementation Code Preview */}
          <div className="space-y-3 rounded-xl border border-[var(--hairline)] bg-[var(--canvas-3)] p-4">
            <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-[var(--hairline)]">
              <div className="flex items-center gap-2">
                <Code2 size={15} className="text-[var(--primary-text)]" />
                <span className="text-xs font-mono font-semibold text-[var(--ink-strong)]">Instant Implementation Snippets</span>
              </div>
              <div className="flex items-center gap-1">
                {(['python', 'typescript', 'curl'] as CodeExampleTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCodeTab(tab)}
                    className={`px-2.5 py-1 text-[11px] font-mono rounded transition-all cursor-pointer ${
                      codeTab === tab
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] font-bold shadow-sm'
                        : 'text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--canvas-3)]'
                    }`}
                  >
                    {tab.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <pre className="m-0 p-3 rounded-lg bg-[var(--canvas)] border border-[var(--hairline)] font-mono text-xs text-[var(--ink)] overflow-x-auto leading-relaxed">
                {snippets[codeTab].code}
              </pre>
              <button
                type="button"
                onClick={() => copySnippet(snippets[codeTab].code)}
                className="absolute top-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--canvas-3)] hover:border-[var(--hairline-soft)] text-[var(--ink-strong)] font-mono text-[11px] border border-[var(--hairline)] transition-colors cursor-pointer"
              >
                {copiedSnippet ? <Check size={11} className="text-[var(--primary-text)]" /> : <Copy size={11} />}
                <span>{copiedSnippet ? 'Copied!' : 'Copy Code'}</span>
              </button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setNewKeyPlaintext(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-mono text-xs font-semibold bg-[var(--canvas-3)] hover:border-[var(--hairline-soft)] text-[var(--ink-strong)] border border-[var(--hairline)] transition-colors cursor-pointer"
            >
              <CheckCircle2 size={13} className="text-[var(--primary-text)]" />
              <span>I Have Saved My Secret Key</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. GENERATE KEY FORM MODAL / CARD */}
      {showCreate && (
        <div className="rounded-lg border border-[var(--primary-line)] bg-[var(--canvas-3)] p-6 shadow-xl space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 pb-2 border-b border-[var(--hairline)]">
            <Key size={16} className="text-[var(--primary-text)]" />
            <h4 className="text-sm font-bold font-sans text-[var(--ink-strong)] m-0">Generate a New API Key</h4>
          </div>

          <p className="text-xs text-[var(--mute)] font-sans m-0">
            Specify a descriptive identifier for your key to track consumption across different applications or environments.
          </p>

          <div className="space-y-2">
            <label className="text-xs font-mono uppercase tracking-wider text-[var(--mute)] block">
              Key Identifier / Name
            </label>
            <input
              type="text"
              placeholder="e.g. production-backend, ci-agent, cursor-ide"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleCreate()
              }}
              className="w-full px-3.5 py-2 text-sm font-mono bg-[var(--canvas)] border border-[var(--hairline)] rounded-md text-[var(--ink)] outline-none focus:border-[var(--primary)] transition-all"
              maxLength={64}
              autoFocus
            />
            <span className="text-[11px] font-mono text-[var(--mute)]">
              Secret keys inherit your subscription limits and consume from your credit pool.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-3.5 py-2 rounded-lg font-mono text-xs text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--canvas-3)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleCreate()}
              disabled={creating || !name.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-mono text-xs font-semibold bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-soft)] transition-all cursor-pointer disabled:opacity-50 "
            >
              {creating ? <RotateCw size={13} className="animate-spin" /> : <Plus size={13} />}
              <span>{creating ? 'Generating Secret Key…' : 'Create Key'}</span>
            </button>
          </div>
        </div>
      )}

      {/* 4. KEY ROTATION CARD */}
      {rotatingId != null && (
        <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6 shadow-xl space-y-4 animate-in fade-in duration-200">
          {rotatedKey ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[var(--primary-text)]">
                <CheckCircle2 size={18} />
                <h4 className="text-base font-bold font-sans text-[var(--ink-strong)] m-0">New Secret Key Issued</h4>
              </div>

              <p className="text-xs text-[var(--mute)] font-sans m-0">
                Copy it now — this is the only time it will be shown.
              </p>

              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--canvas)] border border-[var(--primary-line)] font-mono text-xs text-[var(--primary-text)]">
                <code className="flex-1 truncate px-1">{rotatedKey}</code>
                <button
                  type="button"
                  onClick={() => copyToClipboard(rotatedKey)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-mono text-xs font-semibold bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-soft)] transition-all cursor-pointer"
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>

              <div className="text-xs font-mono text-[var(--mute)]">
                {graceMinutes > 0
                  ? `The previous key remains active for ${graceMinutes} more minute(s) before automatic expiration.`
                  : 'The previous key was revoked immediately.'}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setRotatingId(null)
                    setRotatedKey(null)
                  }}
                  className="px-4 py-2 rounded-lg font-mono text-xs font-semibold bg-[var(--canvas-3)] hover:border-[var(--hairline-soft)] text-[var(--ink-strong)] border border-[var(--hairline)] transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <RotateCw size={16} className="text-[var(--primary-text)]" />
                <h4 className="text-base font-bold font-sans text-[var(--ink-strong)] m-0">Rotate Secret API Key</h4>
              </div>

              <p className="text-xs text-[var(--mute)] font-sans m-0">
                A new key will be generated while maintaining existing attribution and quotas. Setting a grace period prevents downtime on active callers.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-[var(--mute)] block">
                  Keep Previous Key Active For:
                </label>
                <select
                  value={graceMinutes}
                  onChange={(e) => setGraceMinutes(Number(e.target.value))}
                  className="px-3 py-2 text-xs font-mono bg-[var(--canvas-3)] border border-[var(--hairline)] rounded-lg text-[var(--ink-strong)] outline-none focus:border-[var(--primary)] cursor-pointer"
                >
                  <option value={0}>No overlap (Revoke immediately)</option>
                  <option value={15}>15 minutes grace window</option>
                  <option value={60}>1 hour grace window (Recommended)</option>
                  <option value={1440}>24 hours grace window</option>
                  <option value={10080}>7 days grace window</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRotatingId(null)}
                  className="px-3.5 py-2 rounded-lg font-mono text-xs text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--canvas-3)] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={rotating}
                  onClick={() => void handleRotate(rotatingId)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-mono text-xs font-semibold bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-soft)] transition-all cursor-pointer disabled:opacity-50"
                >
                  {rotating ? <RotateCw size={13} className="animate-spin" /> : <RotateCw size={13} />}
                  <span>{rotating ? 'Rotating Key…' : 'Confirm Rotation'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Revocation Confirmation Dialog */}
      {revokingId != null && (
        <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--canvas-soft)] p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-2 text-[var(--danger)]">
            <Trash2 size={16} />
            <h4 className="text-base font-bold font-sans text-[var(--ink-strong)] m-0">Revoke API Key</h4>
          </div>
          <p className="text-xs text-[var(--mute)] font-sans m-0">
            Are you sure you want to revoke this API key? Any applications, agents, or CI pipelines using this token will immediately be rejected with HTTP 401 Unauthorized.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRevokingId(null)}
              className="px-3.5 py-2 rounded-lg font-mono text-xs text-[var(--mute)] hover:text-[var(--ink)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={revoking}
              onClick={() => void handleRevoke(revokingId)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-mono text-xs font-semibold bg-[var(--danger)] text-[var(--on-primary)] hover:bg-[var(--danger)] transition-all cursor-pointer disabled:opacity-50"
            >
              {revoking ? <RotateCw size={13} className="animate-spin" /> : <Trash2 size={13} />}
              <span>{revoking ? 'Revoking…' : 'Revoke Immediately'}</span>
            </button>
          </div>
        </div>
      )}

      {/* 5. API KEYS TABLE */}
      {keys.length === 0 ? (
        <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--canvas-soft)] p-12 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[var(--canvas-3)] border border-[var(--hairline)] flex items-center justify-center text-[var(--mute)] mx-auto">
            <Key size={22} />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold font-sans text-[var(--ink-strong)] m-0">No API Keys Generated Yet</h4>
            <p className="text-xs text-[var(--mute)] font-sans max-w-sm mx-auto">
              Generate a secret token to call Rayu-hosted foundation models from your custom code or autonomous agents.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs font-semibold bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-soft)] transition-all cursor-pointer "
          >
            <Plus size={14} />
            <span>Generate First API Key</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--hairline)] bg-[rgba(3,5,7,0.4)]">
          <div className="flex items-center justify-between border-b border-[var(--hairline)] px-4 py-3">
            <span className="text-xs font-mono text-[var(--mute)]">Rayu API usage by key</span>
            <select value={usageDays} onChange={(e) => setUsageDays(Number(e.target.value) as 7 | 30 | 90)} className="rounded bg-[var(--canvas)] px-2 py-1 text-xs text-[var(--ink-strong)] border border-[var(--hairline)]">
              <option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option>
            </select>
          </div>
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
                <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">
                  Key Name
                </th>
                <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">
                  Token Identifier
                </th>
                <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">
                  Status
                </th>
                <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">
                  Last Invoked
                </th>
                <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">
                  Usage / Top model
                </th>
                <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider text-right">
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
                  <tr key={k.id} className="hover:bg-[var(--canvas-3)] transition-colors group">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-[var(--canvas-3)] border border-[var(--hairline)] flex items-center justify-center text-[var(--body)]">
                          <Key size={13} />
                        </div>
                        <div>
                          <span className="font-mono text-xs font-bold text-[var(--ink-strong)] block">{k.name}</span>
                          {k.rotatedFromId != null && (
                            <span className="text-[10px] font-mono text-[var(--mute)] block">
                              Rolled from #{k.rotatedFromId}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[var(--body)]">
                      <code className="bg-[var(--canvas-3)] px-2 py-1 rounded border border-[var(--hairline)]">
                        {k.maskedKey}
                      </code>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium border ${
                          isActive
                            ? 'bg-[var(--primary-tint)] text-[var(--primary-text)] border-[var(--primary-line)]'
                            : isExpired
                            ? 'bg-[var(--warn-tint)] text-[var(--warn)] border-[var(--warn-line)]'
                            : 'bg-[var(--danger-tint)] text-[var(--danger)] border-[var(--danger-line)]'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {st.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[var(--mute)]">
                      {formatLastUsed(k.lastUsedAt)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[var(--mute)]">
                      {keyUsage[k.id]
                        ? <><span className="text-[var(--ink-strong)]">{keyUsage[k.id].requests.toLocaleString()} requests · {keyUsage[k.id].credits.toLocaleString()} credits</span><br/><span>{keyUsage[k.id].topModel ?? 'No model yet'} · {(keyUsage[k.id].successRate * 100).toFixed(1)}% success</span></>
                        : 'No usage in this window'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isActive && (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRotatingId(k.id)
                              setRotatedKey(null)
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--canvas-3)] hover:border-[var(--hairline-soft)] text-xs font-mono text-[var(--primary-text)] hover:text-[var(--ink)] border border-[var(--hairline)] hover:border-[var(--primary-line)] transition-all cursor-pointer"
                            title="Zero-downtime rotation"
                          >
                            <RotateCw size={12} />
                            <span>Rotate</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRevokingId(k.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--canvas-3)] hover:bg-[var(--danger-tint)] text-xs font-mono text-[var(--mute)] hover:text-[var(--danger)] border border-[var(--hairline)] hover:border-[var(--danger-line)] transition-all cursor-pointer"
                            title="Revoke key"
                          >
                            <Trash2 size={12} />
                            <span>Revoke</span>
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
      <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap pb-3 border-b border-[var(--hairline)]">
          <div className="flex items-center gap-2">
            <Terminal size={16} className="text-[var(--primary-text)]" />
            <h4 className="text-sm font-bold font-sans text-[var(--ink-strong)] m-0">Connecting to Rayu Gateway</h4>
          </div>
          <Link
            href="/docs/15-api-keys"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-[var(--primary-text)] hover:underline inline-flex items-center gap-1"
          >
            <span>Read full API reference</span>
            <ExternalLink size={12} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="p-3.5 rounded-xl bg-[var(--canvas-3)] border border-[var(--hairline)] space-y-1.5">
            <div className="text-[var(--mute)] uppercase tracking-wider text-[10px]">Gateway Base URL</div>
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--canvas)] border border-[var(--hairline)] text-[var(--ink-strong)]">
              <code>https://gateway.rayucode.com/v1</code>
              <button
                type="button"
                onClick={copyBaseUrl}
                className="text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
                title="Copy base URL"
              >
                {copiedBaseUrl ? <Check size={12} className="text-[var(--primary-text)]" /> : <Copy size={12} />}
              </button>
            </div>
            <div className="text-[11px] text-[var(--mute)]">Supports /chat/completions and /messages</div>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--canvas-3)] border border-[var(--hairline)] space-y-1.5">
            <div className="text-[var(--mute)] uppercase tracking-wider text-[10px]">Header Authentication</div>
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--canvas)] border border-[var(--hairline)] text-[var(--ink-strong)]">
              <code>Authorization: Bearer rayu_sk_live_...</code>
              <button
                type="button"
                onClick={copyHeader}
                className="text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
                title="Copy header"
              >
                {copiedHeader ? <Check size={12} className="text-[var(--primary-text)]" /> : <Copy size={12} />}
              </button>
            </div>
            <div className="text-[11px] text-[var(--mute)]">Also accepts x-api-key: rayu_sk_live_...</div>
          </div>
        </div>
      </div>
    </div>
  )
}
