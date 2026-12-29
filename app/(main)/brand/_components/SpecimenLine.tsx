'use client'

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useRelayLang } from '../../components/relayLang'
import { buildSpecimen } from './clusters'
import s from './TypeTester.module.css'

type Props = {
  id: 'latin' | 'khmer'
  label: string
  lang: 'en' | 'km'
  text: string
  size: number
  onChange: (value: string) => void
  placeholder: string
  meta: string
}

/** Live editable specimen line with an Enter/Escape focus-lens mode. */
export default function SpecimenLine({ id, label, lang, text, size, onChange, placeholder, meta }: Props) {
  const [mode, setMode] = useState<'edit' | 'lens'>('edit')
  const [sel, setSel] = useState(0)
  const taRef = useRef<HTMLTextAreaElement | null>(null)
  const lensRef = useRef<HTMLDivElement | null>(null)
  const returnFocus = useRef(false)
  const hintId = useId()
  const lensHintId = useId()
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'

  const { lines, order, lookup } = useMemo(() => {
    const built = buildSpecimen(text, lang)
    const map = new Map<string, number>()
    built.order.forEach((pos, index) => map.set(`${pos.li}:${pos.ci}`, index))
    return { ...built, lookup: map }
  }, [text, lang])

  const safeSel = order.length ? Math.min(sel, order.length - 1) : 0
  const active = order[safeSel]
  const activeText = active ? lines[active.li][active.ci].trim() : ''

  useEffect(() => {
    const ta = taRef.current
    if (!ta) return
    const fit = () => {
      ta.style.height = 'auto'
      ta.style.height = `${ta.scrollHeight}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [text, mode, size])

  useEffect(() => {
    if (mode === 'lens') {
      lensRef.current?.focus()
      return
    }
    if (returnFocus.current) {
      returnFocus.current = false
      const ta = taRef.current
      if (ta) {
        ta.focus()
        const end = ta.value.length
        ta.setSelectionRange(end, end)
      }
    }
  }, [mode])

  function openLens(index = 0) {
    setSel(index)
    setMode('lens')
  }

  function closeLens() {
    returnFocus.current = true
    setMode('edit')
  }

  function onEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      openLens(0)
    }
  }

  function onLensKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeLens()
      return
    }
    if (!order.length) return
    let next: number | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (safeSel + 1) % order.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (safeSel - 1 + order.length) % order.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = order.length - 1
    if (next !== null) {
      event.preventDefault()
      setSel(next)
    }
  }

  return (
    <div className={`${s.line} ${id === 'khmer' ? s.lineKm : s.lineEn}`}>
      {mode === 'edit' ? (
        <textarea
          ref={taRef}
          id={`specimen-${id}`}
          className={`${s.lineBody} ${s.editor}`}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onEditorKeyDown}
          rows={1}
          maxLength={72}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          lang={lang}
          aria-label={label}
          aria-describedby={hintId}
          placeholder={placeholder}
        />
      ) : (
        <div
          ref={lensRef}
          className={`${s.lineBody} ${s.lensRegion}`}
          tabIndex={0}
          role="group"
          aria-label={km ? `${label} — កញ្ចក់ផ្តោតបើកហើយ` : `${label}, focus lens open`}
          aria-describedby={lensHintId}
          onKeyDown={onLensKeyDown}
        >
          {lines.map((clusters, li) => (
            <span key={li} className={s.clusterLine}>
              {clusters.length === 0 ? '\u200b' : clusters.map((cluster, ci) => {
                const orderIndex = lookup.get(`${li}:${ci}`)
                if (orderIndex === undefined) {
                  return <span key={ci} className={s.whitespace}>{cluster}</span>
                }
                const on = orderIndex === safeSel
                return (
                  <button
                    key={ci}
                    type="button"
                    tabIndex={-1}
                    className={`${s.cluster}${on ? ` ${s.clusterOn}` : ''}`}
                    aria-label={
                      km
                        ? `ចង្រ្កុម ${orderIndex + 1} ក្នុងចំណោម ${order.length}៖ ${cluster.trim()}`
                        : `Cluster ${orderIndex + 1} of ${order.length}: ${cluster.trim()}`
                    }
                    aria-pressed={on}
                    onClick={() => {
                      setSel(orderIndex)
                      lensRef.current?.focus()
                    }}
                  >
                    {cluster}
                  </button>
                )
              })}
              {li < lines.length - 1 ? <br /> : null}
            </span>
          ))}
        </div>
      )}

      {mode === 'edit' ? (
        <div className={s.lineBar}>
          <span className={s.lineMeta}>{meta}</span>
          <p id={hintId} className={s.lineHint}>
            {km
              ? 'វាយដើម្បីកែ។ ចុច Enter ដើម្បីបើកកញ្ចក់ផ្តោត។ Shift + Enter បន្ថែមបន្ទាត់ថ្មី។'
              : 'Type to edit. Enter opens the focus lens; Shift + Enter adds a line.'}
          </p>
          <button type="button" className={s.lensBtn} aria-pressed={false} onClick={() => openLens(0)}>
            {km ? 'កញ្ចក់ផ្តោត' : 'Focus lens'}
          </button>
        </div>
      ) : (
        <div className={s.lineLensBar}>
          <div className={s.lens} aria-hidden="true">
            <span className={s.lensLabel}>{km ? 'កញ្ចក់ផ្តោត' : 'Focus lens'}</span>
            <span className={`${s.lensGlyph} ${id === 'khmer' ? s.lensGlyphKm : s.lensGlyphEn}`} lang={lang}>
              {active ? activeText : '—'}
            </span>
            <span className={s.lensCount}>
              {order.length ? `${safeSel + 1} / ${order.length}` : '0 / 0'}
            </span>
          </div>
          <div className={s.lensCopy}>
            <p id={lensHintId} className={s.lineHint}>
              {km
                ? 'គ្រាប់ចុចព្រួញឆ្វេង និងស្តាំ ផ្លាស់ទីរវាងចង្រ្កុមទាំងមូល។ Escape ត្រឡប់ទៅការកែសម្រួលវិញ។'
                : 'Left and right arrows move between whole clusters. Escape returns to editing.'}
            </p>
            <span className={s.srOnly} role="status" aria-live="polite">
              {order.length
                ? km
                  ? `ចង្រ្កុម ${safeSel + 1} ក្នុងចំណោម ${order.length}៖ ${activeText}`
                  : `Cluster ${safeSel + 1} of ${order.length}: ${activeText}`
                : km
                  ? 'គ្មានតួអក្សរត្រូវពិនិត្យទេ។'
                  : 'No characters to inspect.'}
            </span>
            <button type="button" className={s.lensBtn} aria-pressed onClick={closeLens}>
              {km ? 'បិទកញ្ចក់' : 'Close lens'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
