'use client'

/**
 * Shared provider-test plumbing for the admin dashboard.
 *
 * `POST /v1/_provider-test` on the gateway answers "does this provider + this key +
 * this model work?" by running a REAL request through the same adapter and key
 * rotation that serve production traffic. What the probe actually sends depends on
 * the provider's KIND, which the gateway resolves from the saved provider row — the
 * body here only names the provider and (optionally) a model code:
 *
 *   chat/LLM   a 1-token completion            — free
 *   OCR        a tiny document read            — free
 *   image      ONE real image generation       — the provider bills us
 *   video      ONE real 1-second 480P video    — the provider bills us, minutes to render
 *
 * None of them charge Rayu credits or write a ledger row; the cost of the media
 * probes is the upstream bill, so the UI must warn before running one.
 *
 * This module exists so the Providers page and the Media page render ONE dialog and
 * issue ONE shape of request, instead of the media page re-implementing the fetch +
 * error-synthesis + modal logic a second time.
 */

import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { gatewayUrl } from '@/lib/config'
import { gatewayErrorText } from './gatewayError'
import { ProviderTestChecks, ProviderTestResult } from './types'

/** What to test: a provider, optionally narrowed to one model code, route and/or key. */
export interface TestSubject {
  providerId: number
  modelCode?: string
  /**
   * The exact route to probe. Needed because one model may hold two routes on the
   * SAME provider with different upstream model ids, so (model, provider) alone is
   * ambiguous. Without it the gateway picks that provider's lowest-priority route.
   */
  routeId?: number
  apiKeyId?: number
}

/** The gateway's own post-run cost note, reused for the pre-run confirm and dialog footer. */
export const IMAGE_TEST_COST_NOTE =
  'This probe runs one REAL image generation (a 512×512 image) and the provider ' +
  'charges us for it. No Rayu credits are deducted and no ledger row is written.'

export const VIDEO_TEST_COST_NOTE =
  'This probe runs one REAL short video generation — a 1-second 480P clip — and the ' +
  'provider charges us for it. Rendering can take minutes. No Rayu credits are ' +
  'deducted and no ledger row is written.'

export const AUDIO_TEST_COST_NOTE =
  'This probe runs one REAL minimal audio request (0.5s silent WAV for STT, a short ' +
  'phrase for TTS, or a quick session handshake for realtime) at the provider. No Rayu ' +
  'credits are deducted and no ledger row is written.'

const CHAT_TEST_FOOTNOTE =
  'The test sent one 1-token request through the same adapter and key rotation as ' +
  'production. It charged no credits and used no daily turn.'

/** Outcome of a probe request, classified for the CALLER's state wiring. */
export type ProviderTestOutcome =
  /** The gateway ran the probe and answered; `result` goes straight into the dialog. */
  | { status: 'done'; result: ProviderTestResult }
  /** The gateway refused/failed the request itself — nothing upstream was attempted. */
  | { status: 'http-error'; detail: string }
  /** Network failure: the gateway could not be reached from the browser at all. */
  | { status: 'unreachable' }

/**
 * Fire the probe. Pure I/O: no React state, so every page wires the outcome into
 * its own busy/message/modal state (and per-row pending keys stay page-local).
 */
export async function requestProviderTest(
  token: string,
  body: TestSubject,
): Promise<ProviderTestOutcome> {
  try {
    const res = await fetch(gatewayUrl('/v1/_provider-test'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      return { status: 'http-error', detail: await gatewayErrorText(res) }
    }
    return { status: 'done', result: (await res.json()) as ProviderTestResult }
  } catch {
    return { status: 'unreachable' }
  }
}

/** A result-shaped object for a probe that never ran, so the dialog can still explain it. */
export function failedTestResult(detail: string): ProviderTestResult {
  return {
    ok: false,
    classification: 'upstream_error',
    message: `The gateway did not run the test: ${detail}`,
    checks: { reachable: null, keyAccepted: null, modelAccepted: null },
    latencyMs: 0,
    providerName: '',
    format: '',
    endpoint: '',
  }
}

/** The three-stage handshake summary; also reused inline by the providers page. */
export function StageChecks({ checks }: { checks?: ProviderTestChecks }) {
  if (!checks) return null
  const stages: Array<[string, boolean | null]> = [
    ['endpoint reachable', checks.reachable],
    ['key accepted', checks.keyAccepted],
    ['model id accepted', checks.modelAccepted],
  ]

  return (
    <div className="flex items-center gap-3 flex-wrap mt-1.5">
      {stages.map(([label, state]) => (
        <span
          key={label}
          className={`inline-flex items-center gap-1 text-[11px] font-mono ${
            state === true ? 'text-emerald-400' : state === false ? 'text-rose-400' : 'text-slate-400'
          }`}
        >
          {state === true ? <Check className="w-3 h-3" /> : state === false ? <X className="w-3 h-3" /> : '—'}
          <span>{label}</span>
        </span>
      ))}
    </div>
  )
}

/**
 * The one result dialog every modality renders. The gateway response shape is
 * identical for chat/OCR/image/video probes, so `classification`, `checks`,
 * `message`, `suggestion` and `latencyMs` surface the same way everywhere.
 *
 * `footnote` describes what the probe cost. It defaults to the chat wording (what
 * the Providers page always showed); media pages pass `IMAGE_TEST_COST_NOTE` /
 * `VIDEO_TEST_COST_NOTE` so the billed generation is restated after the result.
 */
/**
 * The result as a plain-text block an admin can paste into a chat, a ticket or a
 * message to whoever runs the provider. Deliberately ONE place: the dialog's Copy
 * button and any future "copy" affordance must produce the same text.
 *
 * Never includes a secret: the key is masked by the gateway, and the suggestion is
 * already redacted server-side.
 */
export function formatTestReport(result: ProviderTestResult): string {
  const status = (v: boolean | null | undefined) =>
    v === true ? 'yes' : v === false ? 'NO' : 'unknown'
  const lines = [
    `Rayu provider test — ${result.ok ? 'PASSED' : 'FAILED'}`,
    `Result:        ${result.ok ? 'ok' : result.classification}`,
    `Provider:      ${result.providerName || '—'}`,
    `Wire format:   ${result.format || '—'}`,
    `URL called:    ${result.endpoint || '—'}`,
    `Rayu model:    ${result.modelCode || '—'}`,
    `Route probed:  ${
      result.routeId
        ? `#${result.routeId} · priority ${result.routePriority ?? '?'}${
            result.routePriority === 1 ? ' (primary)' : ' (fallback)'
          }`
        : '—'
    }`,
    `Upstream id:   ${result.upstreamModelId || '—'}`,
    `API key:       ${result.maskedKey ? `${result.maskedKey} (#${result.keyId})` : '—'}`,
    `HTTP status:   ${result.httpStatus ?? '—'}`,
    `Latency:       ${result.latencyMs} ms`,
    `Endpoint reachable:    ${status(result.checks?.reachable)}`,
    `Key accepted:          ${status(result.checks?.keyAccepted)}`,
    `Model id accepted:     ${status(result.checks?.modelAccepted)}`,
  ]
  if (result.message) lines.push('', `Message: ${result.message}`)
  if (result.suggestion) lines.push(`Fix: ${result.suggestion}`)
  return lines.join('\n')
}

export function ProviderTestResultDialog({
  result,
  onClose,
  footnote,
}: {
  result: ProviderTestResult | null
  onClose: () => void
  footnote?: string
}) {
  // Hooks must run before the early return, so the copied flag lives above it.
  const [copied, setCopied] = useState(false)
  if (!result) return null
  const tone = result.ok ? 'var(--green)' : 'var(--red)'
  const rows: Array<[string, string]> = [
    ['Provider', result.providerName || '—'],
    ['Wire format', result.format || '—'],
    ['URL called', result.endpoint || '—'],
    ['Model (Rayu code)', result.modelCode || '—'],
    [
      'Route probed',
      result.routeId
        ? `#${result.routeId} · priority ${result.routePriority ?? '?'}${
            result.routePriority === 1 ? ' (primary)' : ' (fallback)'
          }`
        : '—',
    ],
    ['Model id sent upstream', result.upstreamModelId || '—'],
    ['API key', result.maskedKey ? `${result.maskedKey} (#${result.keyId})` : '—'],
    ['HTTP status', result.httpStatus ? String(result.httpStatus) : '—'],
    ['Latency', `${result.latencyMs} ms`],
  ]
  // Media probes prove success by what they PRODUCED, not by a status code. Without
  // this row an admin sees a bare "ok" and has no evidence the image/video exists.
  if (typeof result.imagesReturned === 'number') {
    rows.push(['Images returned', String(result.imagesReturned)])
  }
  if (typeof result.videosReturned === 'number') {
    rows.push(['Videos returned', String(result.videosReturned)])
  }
  if (typeof result.seconds === 'number') {
    rows.push(['Duration', `${result.seconds}s`])
  }
  if (result.operation) {
    rows.push(['Audio operation', result.operation])
  }
  if (typeof result.audioBytes === 'number') {
    rows.push(['Audio bytes returned', result.audioBytes.toLocaleString()])
  }
  if (typeof result.sampleRate === 'number') {
    rows.push(['Sample rate', `${result.sampleRate.toLocaleString()} Hz`])
  }
  if (typeof result.supportsPartials === 'boolean') {
    rows.push(['Partials supported', result.supportsPartials ? 'yes' : 'no'])
  }
  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" style={{ maxWidth: 720 }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginTop: 0, color: tone }}>
          {result.ok ? 'Test passed' : `Test failed — ${result.classification.replace(/_/g, ' ')}`}
        </h3>

        <div style={{ margin: '0.5rem 0 0.9rem' }}>
          <StageChecks checks={result.checks} />
        </div>

        {result.message && (
          <p style={{ fontSize: '0.86rem', lineHeight: 1.6, margin: '0 0 0.6rem' }}>{result.message}</p>
        )}
        {result.suggestion && (
          <p
            style={{
              fontSize: '0.85rem',
              lineHeight: 1.6,
              margin: '0 0 0.9rem',
              padding: '0.5rem 0.65rem',
              borderRadius: 6,
              border: '1px solid rgba(255,189,46,0.35)',
              background: 'rgba(255,189,46,0.06)',
            }}
          >
            {result.suggestion}
          </p>
        )}

        <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.75, marginBottom: '0.35rem' }}>
          Configuration used
        </div>
        <table style={{ marginTop: 0, fontSize: '0.8rem' }}>
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k}>
                <td style={{ opacity: 0.75, whiteSpace: 'nowrap' }}>{k}</td>
                <td style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', wordBreak: 'break-all' }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '0.8rem', marginBottom: 0 }}>
          {footnote ?? CHAT_TEST_FOOTNOTE}
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
          <button
            className="btn-ghost"
            onClick={async () => {
              const text = formatTestReport(result)
              try {
                await navigator.clipboard.writeText(text)
              } catch {
                // Clipboard API is unavailable on an insecure origin or without
                // permission; fall back to a hidden textarea + execCommand.
                const ta = document.createElement('textarea')
                ta.value = text
                ta.style.position = 'fixed'
                ta.style.opacity = '0'
                document.body.appendChild(ta)
                ta.select()
                try {
                  document.execCommand('copy')
                } finally {
                  document.body.removeChild(ta)
                }
              }
              setCopied(true)
              window.setTimeout(() => setCopied(false), 2000)
            }}
          >
            {copied ? 'Copied' : result.ok ? 'Copy result' : 'Copy issue'}
          </button>
          <button className="btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
