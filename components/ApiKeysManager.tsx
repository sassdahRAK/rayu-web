'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import {
  type ApiKeyRow,
  formatLastUsed,
  keyStatus,
} from '@/lib/apiKeys'

/**
 * API key management UI (create / list / revoke), styled to the site theme
 * (CSS variables from globals.css). Shared by the dashboard section and the
 * dedicated /dashboard/api-keys page. The parent owns the Rayu session
 * (useRayuToken) and passes token/status down so the OAuth exchange effect
 * is never mounted twice on the same page.
 */
export default function ApiKeysManager({
  token,
  status,
}: {
  token: string | null
  status: string
}) {
  const [keys, setKeys] = useState<ApiKeyRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [newKeyPlaintext, setNewKeyPlaintext] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [copied, setCopied] = useState(false)
  // Rotation state. `rotatingId` is which key the dialog is open for; `rotatedKey`
  // holds the new secret, which is shown ONCE and then discarded from memory when the
  // dialog closes.
  const [rotatingId, setRotatingId] = useState<number | null>(null)
  const [rotatedKey, setRotatedKey] = useState<string | null>(null)
  const [rotating, setRotating] = useState(false)
  const [graceMinutes, setGraceMinutes] = useState(60)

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

  const handleCreate = async () => {
    if (!token || !name.trim()) return
    setCreating(true)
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

  /**
   * Rotate a key.
   *
   * The grace window defaults to an hour rather than zero: rotating with no overlap
   * breaks every caller the instant it happens, which is why people avoid rotating at
   * all. Making the safe option the default is the point of offering it.
   */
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
    if (!confirm('Are you sure you want to revoke this API key? This cannot be undone.'))
      return
    try {
      await fetch(apiUrl(`/me/api-keys/${id}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      void fetchKeys()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const copyToClipboard = (text: string) => {
    void navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (status === 'unauthenticated') {
    return (
      <p style={{ opacity: 0.6, margin: 0 }}>Please sign in to manage API keys.</p>
    )
  }

  if (loading) return <p style={{ opacity: 0.5, margin: 0 }}>Loading…</p>

  const badgeClass = (status: 'active' | 'revoked' | 'expired') =>
    status === 'active' ? 'badge active' : status === 'expired' ? 'badge warn' : 'badge danger'

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <button className="btn-primary" style={{ padding: '6px 16px', fontSize: '0.85rem' }} onClick={() => setShowCreate(true)}>
          Generate API key
        </button>
      </div>

      {error && (
        <div className="card" style={{ borderColor: 'var(--red)', background: 'rgba(255,51,102,0.05)', marginBottom: '1.25rem', padding: '0.9rem 1.25rem' }}>
          <p style={{ color: 'var(--red)', margin: 0 }}>
            {error}{' '}
            <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: 'inherit', textDecoration: 'underline', cursor: 'pointer', padding: 0 }}>
              dismiss
            </button>
          </p>
        </div>
      )}

      {/* New key plaintext — shown once, never again */}
      {newKeyPlaintext && (
        <div className="card" style={{ borderColor: 'var(--border-bright)', background: 'var(--green-glow)', marginBottom: '1.25rem' }}>
          <p style={{ fontWeight: 600, color: 'var(--green)', marginTop: 0, marginBottom: '0.75rem' }}>
            Your new API key (shown only once):
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
            <code style={{ flex: 1, padding: '0.6rem 0.8rem', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, fontFamily: 'DM Mono, monospace', fontSize: '0.82rem', wordBreak: 'break-all' }}>
              {newKeyPlaintext}
            </code>
            <button className="btn-ghost" style={{ padding: '6px 14px', fontSize: '0.82rem' }} onClick={() => copyToClipboard(newKeyPlaintext)}>
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p style={{ opacity: 0.6, fontSize: '0.82rem', margin: '0 0 0.9rem' }}>
            Store this key securely — it will not be shown again.
          </p>
          <details style={{ fontSize: '0.82rem', marginBottom: '0.9rem' }}>
            <summary style={{ cursor: 'pointer', color: 'var(--green)' }}>
              Usage examples
            </summary>
            <div style={{ marginTop: '0.6rem', display: 'grid', gap: '0.75rem' }}>
              <div>
                <div style={{ opacity: 0.55, marginBottom: '0.3rem' }}>curl (OpenAI format):</div>
                <pre style={{ margin: 0, padding: '0.75rem', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.75rem', overflowX: 'auto', fontFamily: 'DM Mono, monospace' }}>
{`curl https://gateway.rayucode.com/v1/chat/completions \\
  -H "Authorization: Bearer ${newKeyPlaintext}" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"deepseek-v3","messages":[{"role":"user","content":"Hello"}]}'`}
                </pre>
              </div>
              <div>
                <div style={{ opacity: 0.55, marginBottom: '0.3rem' }}>Python (OpenAI SDK):</div>
                <pre style={{ margin: 0, padding: '0.75rem', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.75rem', overflowX: 'auto', fontFamily: 'DM Mono, monospace' }}>
{`from openai import OpenAI

client = OpenAI(
    api_key="${newKeyPlaintext}",
    base_url="https://gateway.rayucode.com/v1"
)
response = client.chat.completions.create(
    model="deepseek-v3",
    messages=[{"role": "user", "content": "Hello!"}]
)`}
                </pre>
              </div>
            </div>
          </details>
          <button className="btn-ghost" style={{ padding: '6px 14px', fontSize: '0.82rem' }} onClick={() => setNewKeyPlaintext(null)}>
            I&apos;ve saved my key
          </button>
        </div>
      )}

      {/* Create dialog */}
      {showCreate && (
        <div className="card" style={{ background: 'var(--bg3)', marginBottom: '1.25rem' }}>
          <h3 style={{ fontWeight: 600, marginTop: 0, marginBottom: '0.75rem' }}>Generate a new API key</h3>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Key name (e.g. production, ci-pipeline)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleCreate()
              }}
              className="admin-input"
              style={{ flex: 1, minWidth: 200, fontSize: '0.9rem' }}
              maxLength={64}
              autoFocus
            />
            <button
              className="btn-primary"
              style={{ padding: '8px 18px', fontSize: '0.85rem' }}
              onClick={() => void handleCreate()}
              disabled={creating || !name.trim()}
            >
              {creating ? 'Generating…' : 'Generate'}
            </button>
            <button className="btn-ghost" style={{ padding: '8px 14px', fontSize: '0.85rem' }} onClick={() => setShowCreate(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Keys table */}
      {keys.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2.5rem 0', opacity: 0.55 }}>
          <div style={{ fontSize: '1rem', marginBottom: '0.3rem' }}>No API keys yet</div>
          <div style={{ fontSize: '0.82rem' }}>
            Generate a key to call Rayu hosted models from your own code.
          </div>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Key</th>
              <th>Status</th>
              <th>Last used</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => {
              const st = keyStatus(k)
              return (
                <tr key={k.id}>
                  <td style={{ fontWeight: 500 }}>{k.name}</td>
                  <td style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.8rem', opacity: 0.75 }}>{k.maskedKey}</td>
                  <td>
                    <span className={badgeClass(st)}>{st}</span>
                  </td>
                  <td style={{ fontSize: '0.85rem', opacity: 0.7 }}>{formatLastUsed(k.lastUsedAt)}</td>
                  <td style={{ fontSize: '0.85rem', opacity: 0.7 }}>{new Date(k.createdAt).toLocaleDateString()}</td>
                  <td style={{ textAlign: 'right' }}>
                    {st === 'active' && (
                      <span style={{ display: 'inline-flex', gap: '0.75rem' }}>
                        {/*
                          Rotate sits BEFORE revoke and is not styled as a danger
                          action, because it is the safe operation of the two: it keeps
                          the key working while a new secret is rolled out, whereas
                          revoke stops it immediately.
                        */}
                        <button
                          onClick={() => {
                            setRotatingId(k.id)
                            setRotatedKey(null)
                          }}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--green)', fontSize: '0.85rem', padding: 0 }}
                        >
                          Rotate
                        </button>
                        <button
                          onClick={() => void handleRevoke(k.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--red)', fontSize: '0.85rem', padding: 0 }}
                        >
                          Revoke
                        </button>
                      </span>
                    )}
                    {k.rotatedFromId != null && (
                      <span style={{ display: 'block', fontSize: '0.7rem', opacity: 0.45 }}>
                        rotated from #{k.rotatedFromId}
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      {rotatingId != null && (
        <div
          style={{
            marginTop: '1rem',
            padding: '1rem',
            border: '1px solid var(--border)',
            borderRadius: 8,
            background: rotatedKey ? 'var(--green-glow)' : 'transparent',
          }}
        >
          {rotatedKey ? (
            <>
              <p style={{ margin: 0, fontWeight: 500 }}>New secret issued</p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', opacity: 0.7 }}>
                Copy it now — this is the only time it is shown.
              </p>
              <code
                style={{
                  display: 'block',
                  marginTop: '0.75rem',
                  padding: '0.75rem',
                  background: 'rgba(0,0,0,0.4)',
                  borderRadius: 6,
                  fontFamily: 'DM Mono, monospace',
                  fontSize: '0.8rem',
                  wordBreak: 'break-all',
                }}
              >
                {rotatedKey}
              </code>
              <p style={{ marginTop: '0.75rem', fontSize: '0.8rem', opacity: 0.65 }}>
                {graceMinutes > 0
                  ? `The previous key keeps working for ${graceMinutes} more minute(s), then stops automatically.`
                  : 'The previous key has been revoked immediately.'}
              </p>
              <button
                onClick={() => {
                  setRotatingId(null)
                  setRotatedKey(null)
                }}
                style={{ marginTop: '0.75rem', fontSize: '0.85rem' }}
              >
                Done
              </button>
            </>
          ) : (
            <>
              <p style={{ margin: 0, fontWeight: 500 }}>Rotate this key</p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', opacity: 0.7 }}>
                A new secret is issued with the same limits. Usage already recorded stays
                attributed to the old key.
              </p>
              <label style={{ display: 'block', marginTop: '0.75rem', fontSize: '0.85rem' }}>
                Keep the old key working for{' '}
                <select
                  value={graceMinutes}
                  onChange={(e) => setGraceMinutes(Number(e.target.value))}
                  style={{ marginLeft: '0.25rem' }}
                >
                  <option value={0}>no overlap (revoke now)</option>
                  <option value={15}>15 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={1440}>24 hours</option>
                  <option value={10080}>7 days</option>
                </select>
              </label>
              <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                <button disabled={rotating} onClick={() => void handleRotate(rotatingId)} style={{ fontSize: '0.85rem' }}>
                  {rotating ? 'Rotating…' : 'Rotate'}
                </button>
                <button onClick={() => setRotatingId(null)} style={{ fontSize: '0.85rem', opacity: 0.6 }}>
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      )}

    </div>
  )
}
