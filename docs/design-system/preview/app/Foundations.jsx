'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import {
  Bell,
  Check,
  CircleAlert,
  CircleCheck,
  Compass,
  FileCode2,
  Folder,
  Gauge,
  Lock,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Terminal,
  Type,
} from 'lucide-react'
import './foundations.css'

const TOKEN_BASE = {
  dark: {
    bg: '#070e20',
    surface: '#0c162d',
    raised: '#111e3a',
    line: '#1b315a',
    'line-strong': '#4e6b9c',
    ink: '#ffffff',
    body: '#b9cff0',
    muted: '#8fa8d8',
    accent: '#3b8bff',
    action: '#005bd4',
    'action-hover': '#0a66e3',
    'action-active': '#0058cc',
    link: '#3b8bff',
    focus: '#3b8bff',
    success: '#7fd1a8',
    warning: '#f0b64e',
    danger: '#f47b97',
  },
  light: {
    bg: '#f4f8ff',
    surface: '#eaf2ff',
    raised: '#ffffff',
    line: '#c9daf5',
    'line-strong': '#6a8bbc',
    ink: '#071a3a',
    body: '#27446f',
    muted: '#4f6a99',
    accent: '#3b8bff',
    action: '#005bd4',
    'action-hover': '#004fb8',
    'action-active': '#00439c',
    link: '#005bd4',
    focus: '#005bd4',
    success: '#0f7b4f',
    warning: '#806200',
    danger: '#c62850',
  },
}

const TOKEN_CURRENT = {
  dark: {
    action: '#3b8bff',
    'action-hover': '#4f97ff',
    'action-active': '#2f7bf0',
    'line-strong': '#1b315a',
    link: '#3b8bff',
    focus: '#3b8bff',
  },
  light: {
    action: '#3b8bff',
    'action-hover': '#2f7df0',
    'action-active': '#2871de',
    'line-strong': '#c9daf5',
    link: '#3b8bff',
    focus: '#3b8bff',
    warning: '#8a6a02',
    danger: '#cf2d56',
  },
}

const TOKEN_KEYS = Object.keys(TOKEN_BASE.dark)

const SWATCHES = [
  ['bg', 'Canvas'],
  ['surface', 'Surface'],
  ['raised', 'Raised'],
  ['line', 'Hairline'],
  ['line-strong', 'Control line'],
  ['ink', 'Ink'],
  ['body', 'Body'],
  ['muted', 'Muted'],
  ['accent', 'Accent'],
  ['action', 'Action'],
  ['action-hover', 'Hover'],
  ['action-active', 'Pressed'],
  ['link', 'Link'],
  ['focus', 'Focus'],
  ['success', 'Success'],
  ['warning', 'Warning'],
  ['danger', 'Danger'],
]

const PROOF = {
  en: 'Ship RayuCode from your terminal.',
  km: 'ពណ៌ អក្សរ និងឧបករណ៍បញ្ជា',
}

const COPY = {
  en: { tagline: 'RayuCode Design System' },
  km: { tagline: 'ប្រព័ន្ធរចនា RayuCode' },
}

/* Proposed endpoints (mobile → desktop) from PROPOSAL.md §3.2; current
   endpoints are classes measured in the repo, cited inline. */
const TYPE_ROLES = [
  { id: 'display', role: 'Display · marketing hero', face: 'heading', lh: 1.08, lhKm: 1.32, track: '-0.02em', proposed: [40, 68], current: { px: [38, 60], face: 'heading', weight: 400, track: '-0.032em', ref: 'site.css .d-mega.hook 38→60; .d-mega 40→76' } },
  { id: 'section', role: 'Section · marketing h2', face: 'heading', lh: 1.14, lhKm: 1.38, track: '-0.015em', proposed: [30, 44], current: { px: [30, 44], face: 'heading', weight: 400, track: '-0.025em', ref: 'site.css .d-lg clamp(30→44)' } },
  { id: 'title', role: 'Title · docs page', face: 'heading', lh: 1.12, lhKm: 1.36, track: '-0.02em', proposed: [32, 40], current: { px: [30, 38], face: 'heading', weight: 400, track: '-0.02em', ref: 'docs.module.css .pageTitle clamp(30→38)' } },
  { id: 'workspace', role: 'Workspace title · dashboard', face: 'heading', lh: 1.18, lhKm: 1.4, track: '-0.015em', proposed: [28, 32], current: { px: [24, 24], face: 'body', weight: 600, track: '-0.01em', ref: 'dashboard/models h1 text-[24px] 600' } },
  { id: 'admin', role: 'Admin title', face: 'heading', lh: 1.22, lhKm: 1.44, track: '-0.01em', proposed: [24, 28], current: { px: [20, 24], face: 'body', weight: 700, ref: 'admin h1 text-xl sm:text-2xl 700' } },
  { id: 'subheading', role: 'Subheading', face: 'heading', lh: 1.24, lhKm: 1.45, track: '-0.01em', proposed: [22, 28], current: { px: [22, 22], face: 'heading', weight: 400, track: '-0.011em', ref: 'site.css .d-sm 22px/500' } },
  { id: 'subtitle', role: 'Subtitle / lead', face: 'body', lh: 1.55, lhKm: 1.75, track: '0', proposed: [18, 20], current: { px: [17, 17], face: 'body', weight: 400, ref: 'site.css .lead 17px' } },
  { id: 'card', role: 'Card title', face: 'body', weight: 600, lh: 1.35, lhKm: 1.55, track: '0', proposed: [18, 20], current: { px: [17, 17], face: 'body', weight: 600, track: '-0.01em', ref: 'site.css .t-md 17px/600' } },
  { id: 'body', role: 'Body', face: 'body', lh: 1.6, lhKm: 1.75, track: '0', proposed: [16, 16], current: { px: [16, 16], face: 'body', weight: 400, ref: 'inherited 16px (no class)' } },
  { id: 'small', role: 'Small', face: 'body', lh: 1.5, lhKm: 1.7, track: '0', proposed: [14, 14], current: { px: [13, 13], face: 'body', weight: 400, ref: 'site.css .small 13px' } },
]

const range = (pair) => (pair[0] === pair[1] ? `${pair[0]}px` : `${pair[0]}→${pair[1]}px`)

const SPACING = [4, 8, 12, 16, 24, 32, 48, 64]
const RADII = [
  [4, 'Inset'],
  [10, 'Control'],
  [12, 'Card'],
  [16, 'Overlay'],
  [999, 'Pill'],
]

const ICONS = [
  ['Search', Search],
  ['Terminal', Terminal],
  ['FileCode2', FileCode2],
  ['Folder', Folder],
  ['Settings2', Settings2],
  ['Bell', Bell],
  ['ShieldCheck', ShieldCheck],
  ['Sparkles', Sparkles],
  ['Gauge', Gauge],
  ['Compass', Compass],
  ['Lock', Lock],
  ['Type', Type],
]
const ICON_SIZES = [16, 20, 24]

const CHECKS = [
  { label: 'Ink on canvas', fg: 'ink', bg: 'bg', min: 4.5 },
  { label: 'Body on raised', fg: 'body', bg: 'raised', min: 4.5 },
  { label: 'Muted on canvas', fg: 'muted', bg: 'bg', min: 4.5 },
  { label: 'Link on canvas', fg: 'link', bg: 'bg', min: 4.5 },
  { label: 'Label on action', fg: '#ffffff', bg: 'action', min: 4.5 },
  { label: 'Focus ring on raised', fg: 'focus', bg: 'raised', min: 3 },
]

const HEADS = {
  brand: ['Brand', 'The fox mark and the RayuCode lockup, with the clear space that keeps them recognizable.'],
  colors: ['Color', 'Blue Aurora tokens as rendered here. Select a swatch to copy its hex value.'],
  typography: ['Typography', 'Type either proof to see it set on the scale. Khmer keeps taller leading and a 14px floor.'],
  spacing: ['Spacing and radii', 'A 4px rhythm and the radius steps that hold controls, cards and overlays together.'],
  icons: ['Icons', 'Lucide at 1.75 stroke, sized by context. Tiles settle under reduced motion.'],
  accessibility: ['Accessibility', 'Contrast measured from the tokens in this specimen, plus the focus ring every control shares.'],
}

function resolveTokens(version, theme) {
  const base = TOKEN_BASE[theme] || TOKEN_BASE.dark
  const overrides = version === 'current' ? TOKEN_CURRENT[theme] || {} : {}
  return { ...base, ...overrides }
}

function luminance(hex) {
  const raw = String(hex || '').trim().replace('#', '')
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(fg, bg) {
  const a = luminance(fg)
  const b = luminance(bg)
  if (a == null || b == null) return null
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

function BrandPanel({ lang }) {
  return (
    <div className="fnd-brand ds-panel">
      <div className="fnd-brand-mark">
        <Image src="/brand/Fox.svg" alt="RayuCode" width={96} height={96} />
      </div>
      <div className="fnd-brand-copy">
        <p className="fnd-wordmark">RayuCode</p>
        <p className="fnd-tagline" lang={lang}>{COPY[lang].tagline}</p>
        <dl className="fnd-specs">
          <div><dt>Clear space</dt><dd>Half the mark height on every side</dd></div>
          <div><dt>Minimum</dt><dd>24px mark; the wordmark keeps its cap height</dd></div>
          <div><dt>Wordmark</dt><dd>Rayu Custom Color · Rayu Khmer</dd></div>
        </dl>
      </div>
    </div>
  )
}

function ColorsPanel({ tokens }) {
  const [feedback, setFeedback] = useState(null)
  const timer = useRef(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = async (name, value) => {
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value)
        ok = true
      }
    } catch {
      ok = false
    }
    setFeedback({ name, value, ok })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setFeedback(null), 1800)
  }

  return (
    <>
      <div className="fnd-swatches">
        {SWATCHES.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`fnd-swatch${feedback?.name === key ? ' is-copied' : ''}`}
            onClick={() => copy(key, tokens[key])}
            aria-label={`Copy ${label} ${tokens[key]}`}
          >
            <span className="fnd-swatch-chip" style={{ background: `var(--${key})` }} aria-hidden="true" />
            <span className="fnd-swatch-meta">
              <span className="fnd-swatch-name">{label}</span>
              <code className="fnd-swatch-hex">{tokens[key]}</code>
            </span>
            {feedback?.name === key && feedback.ok ? (
              <span className="fnd-swatch-check" aria-hidden="true"><Check size={14} strokeWidth={2.5} /></span>
            ) : null}
          </button>
        ))}
      </div>
      <p className={`fnd-status${feedback && !feedback.ok ? ' is-error' : ''}`} role="status" aria-live="polite">
        {feedback
          ? feedback.ok
            ? `Copied ${feedback.value} to the clipboard.`
            : 'Clipboard blocked — the hex value stays visible on the tile.'
          : 'Select a swatch to copy its hex value.'}
      </p>
    </>
  )
}

function TypographyPanel({ lang, version, viewport }) {
  const uid = useId()
  const [proof, setProof] = useState(PROOF)
  const text = proof[lang] || PROOF[lang]
  const desktop = viewport === 'desktop'
  const endpoint = desktop ? 1 : 0
  const rows = TYPE_ROLES.map((role) => {
    const cur = version === 'current' ? role.current : null
    const pair = cur ? cur.px : role.proposed
    return {
      ...role,
      cur,
      pair,
      face: cur?.face || role.face,
      px: lang === 'km' ? Math.max(pair[endpoint], 14) : pair[endpoint],
      weight: cur?.weight ?? role.weight ?? 400,
      track: lang === 'km' ? '0' : cur?.track ?? role.track,
      lh: lang === 'km' ? role.lhKm : role.lh,
      sample: text,
    }
  })

  return (
    <>
      <div className="fnd-fields">
        {[['en', 'Latin proof'], ['km', 'Khmer proof']].map(([code, label]) => (
          <div className="fnd-field" key={code}>
            <label className="fnd-field-label" htmlFor={`${uid}-${code}`}>{label}</label>
            <input
              id={`${uid}-${code}`}
              className="ds-input"
              lang={code}
              value={proof[code]}
              placeholder={PROOF[code]}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setProof({ ...proof, [code]: event.target.value })}
            />
            <p className="fnd-proof fnd-proof-display" lang={code}>{proof[code] || PROOF[code]}</p>
            <p className="fnd-proof fnd-proof-body" lang={code}>{proof[code] || PROOF[code]}</p>
          </div>
        ))}
      </div>
      <div className="fnd-col">
        <p className="fnd-h3">Type scale</p>
        <p className="fnd-scale-note">
          Endpoint: {desktop ? 'desktop' : 'mobile'} (viewport: {viewport}) —{' '}
          {version === 'current'
            ? 'current classes measured at this end of their clamp.'
            : desktop
              ? 'proposal upper bound.'
              : 'proposal lower bound; tablet shares this basis.'}
        </p>
        <div className="fnd-scale">
          {rows.map((row) => (
            <div className="fnd-scale-row" key={row.id}>
              <div className="fnd-scale-meta">
                <span className="fnd-scale-name">{row.role}</span>
                <code>
                  {version === 'current'
                    ? `${range(row.pair)} · ${row.cur.ref}`
                    : `--type-${row.id} · ${range(row.pair)} · ${row.face}`}
                </code>
              </div>
              <p
                className={`fnd-scale-line is-${row.face}`}
                lang={lang}
                style={{
                  fontSize: `calc(${row.px}px * var(--scale))`,
                  lineHeight: row.lh,
                  fontWeight: row.weight,
                  letterSpacing: row.track === '0' ? undefined : row.track,
                }}
              >
                {row.sample}
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

function SpacingPanel() {
  return (
    <div className="fnd-split">
      <div className="fnd-col">
        <p className="fnd-h3">4px rhythm</p>
        <ul className="fnd-bars">
          {SPACING.map((n) => (
            <li className="fnd-bar-row" key={n}>
              <span className="fnd-bar-num">{n}px</span>
              <span className="fnd-bar" style={{ inlineSize: `${n}px` }} aria-hidden="true" />
            </li>
          ))}
        </ul>
      </div>
      <div className="fnd-col">
        <p className="fnd-h3">Radii</p>
        <ul className="fnd-radii">
          {RADII.map(([r, label]) => (
            <li className="fnd-radius" key={r}>
              <span className="fnd-radius-box" style={{ borderRadius: r === 999 ? '999px' : `${r}px` }} aria-hidden="true" />
              <span className="fnd-radius-name">{r === 999 ? '999px' : `${r}px`}</span>
              <span className="fnd-radius-use">{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function IconsPanel() {
  const uid = useId()
  const [size, setSize] = useState(20)

  return (
    <>
      <div className="fnd-icon-toolbar">
        <span className="fnd-field-label" id={`${uid}-size`}>Size</span>
        <div className="fnd-seg" role="group" aria-labelledby={`${uid}-size`}>
          {ICON_SIZES.map((option) => (
            <button key={option} type="button" aria-pressed={size === option} onClick={() => setSize(option)}>
              {option}px
            </button>
          ))}
        </div>
        <span className="fnd-toolbar-note">Stroke 1.75 · tiles 40px</span>
      </div>
      <ul className="fnd-icons">
        {ICONS.map(([name, Icon]) => (
          <li className="fnd-icon" key={name}>
            <span className="fnd-icon-glyph"><Icon size={size} strokeWidth={1.75} aria-hidden="true" /></span>
            <span className="fnd-icon-name">{name}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

function AccessibilityPanel({ tokens }) {
  const [ring, setRing] = useState(false)
  const checks = useMemo(
    () =>
      CHECKS.map((check) => {
        const fg = check.fg === '#ffffff' ? '#ffffff' : tokens[check.fg]
        const bg = tokens[check.bg]
        const ratio = contrast(fg, bg)
        return { ...check, fgHex: fg, bgHex: bg, ratio, pass: ratio != null && ratio >= check.min }
      }),
    [tokens],
  )

  return (
    <>
      <ul className="fnd-checks">
        {checks.map((check) => (
          <li className="fnd-check" key={check.label}>
            <span className="fnd-check-pair" aria-hidden="true">
              <span style={{ background: check.fgHex }} />
              <span style={{ background: check.bgHex }} />
            </span>
            <span className="fnd-check-name">
              {check.label}
              <code>{check.fgHex} on {check.bgHex} · min {check.min}:1</code>
            </span>
            <span className="fnd-check-ratio">{check.ratio == null ? '—' : `${check.ratio.toFixed(2)}:1`}</span>
            <span className={`fnd-chip ${check.pass ? 'is-pass' : 'is-fail'}`}>
              {check.pass ? <CircleCheck size={15} aria-hidden="true" /> : <CircleAlert size={15} aria-hidden="true" />}
              {check.pass ? 'Pass' : 'Below'}
            </span>
          </li>
        ))}
      </ul>
      <div className="fnd-focus">
        <button type="button" className="ds-btn secondary" aria-pressed={ring} onClick={() => setRing((value) => !value)}>
          {ring ? 'Hide focus ring' : 'Show focus ring'}
        </button>
        <span className={`fnd-focus-sample${ring ? ' is-ring' : ''}`} aria-hidden="true">Save changes</span>
        <p className="fnd-focus-note">2px solid focus at 2px offset. Tab to the button to see the live ring.</p>
      </div>
    </>
  )
}

export default function Foundations({ section = 'brand', version = 'proposed', theme = 'dark', lang = 'en', viewport = 'desktop' }) {
  const rootRef = useRef(null)
  const [tokens, setTokens] = useState(() => resolveTokens(version, theme))

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const styles = getComputedStyle(el)
    const next = {}
    for (const key of TOKEN_KEYS) {
      const value = styles.getPropertyValue(`--${key}`).trim()
      if (value) next[key] = value
    }
    setTokens((prev) =>
      TOKEN_KEYS.every((key) => (next[key] ?? prev[key]) === prev[key]) ? prev : { ...prev, ...next },
    )
  }, [version, theme])

  const view = String(section || '').toLowerCase()
  const [title, note] = HEADS[view] || HEADS.brand

  return (
    <div className="fnd" ref={rootRef}>
      <header className="fnd-head">
        <h2 className="fnd-title">{title}</h2>
        <p className="fnd-sub">{note}</p>
      </header>
      {view === 'brand' ? <BrandPanel lang={lang} /> : null}
      {view === 'colors' ? <ColorsPanel tokens={tokens} /> : null}
      {view === 'typography' ? <TypographyPanel lang={lang} version={version} viewport={viewport} /> : null}
      {view === 'spacing' ? <SpacingPanel /> : null}
      {view === 'icons' ? <IconsPanel /> : null}
      {view === 'accessibility' ? <AccessibilityPanel tokens={tokens} /> : null}
    </div>
  )
}
