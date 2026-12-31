'use client'

import Link from 'next/link'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import BrandMark from '../components/BrandMark'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import { useRelayLang } from '../components/relayLang'
import { ctxLabel, fmt, type HomeModel } from './data'
import s from './ModelTiltCards.module.css'

const MAX_CARDS = 6
/** Must match the mcFloat keyframes duration in ModelTiltCards.module.css. */
const FLOAT_CYCLE_S = 7
/** Tilt variables (--tx/--ty, −1..1); cleared on leave so the card springs back. */
const TILT_VARS = ['--tx', '--ty'] as const

type Cap = { key: string; en: string; km: string }

/** Only capabilities the model actually flags — never padded. */
function capsFor(model: HomeModel): Cap[] {
  return [
    model.tools ? { key: 'tools', en: 'Tools', km: 'ឧបករណ៍' } : null,
    model.image ? { key: 'vision', en: 'Vision', km: 'មើលរូបភាព' } : null,
    model.reasoning ? { key: 'reasoning', en: 'Reasoning', km: 'វែកញែក' } : null,
  ].filter((cap): cap is Cap => cap !== null)
}

function TiltCard({ model, km, index }: { model: HomeModel; km: boolean; index: number }) {
  const cardRef = useRef<HTMLAnchorElement>(null)
  const frameRef = useRef(0)
  const reducedRef = useRef(false)
  const pointRef = useRef<{ x: number; y: number } | null>(null)

  const flush = useCallback(() => {
    frameRef.current = 0
    const card = cardRef.current
    const point = pointRef.current
    if (!card || !point) return
    const rect = card.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = Math.min(1, Math.max(0, (point.x - rect.left) / rect.width))
    const py = Math.min(1, Math.max(0, (point.y - rect.top) / rect.height))
    card.style.setProperty('--tx', (px * 2 - 1).toFixed(3))
    card.style.setProperty('--ty', (py * 2 - 1).toFixed(3))
    card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    card.dataset.tilt = 'on'
  }, [])

  /** Springs the tilt home; --mx/--my stay put so the spotlight fades in place. */
  const resetTilt = useCallback(() => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = 0
    }
    pointRef.current = null
    const card = cardRef.current
    if (!card) return
    for (const name of TILT_VARS) card.style.removeProperty(name)
    delete card.dataset.tilt
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      reducedRef.current = mq.matches
      if (mq.matches) resetTilt()
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [resetTilt])

  useEffect(
    () => () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
    },
    [],
  )

  const handleMove = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== 'mouse' || reducedRef.current) return
    pointRef.current = { x: event.clientX, y: event.clientY }
    if (!frameRef.current) frameRef.current = requestAnimationFrame(flush)
  }

  const ctx = ctxLabel(model.ctx, km)
  const caps = capsFor(model)
  const floatDelay = `${(-index * (FLOAT_CYCLE_S / MAX_CARDS)).toFixed(2)}s`

  return (
    <li className={s.cell} style={{ '--mc-delay': floatDelay } as CSSProperties}>
      <Link
        ref={cardRef}
        className={s.card}
        href={`/models/${encodeURIComponent(model.id)}`}
        onPointerMove={handleMove}
        onPointerLeave={resetTilt}
        onPointerCancel={resetTilt}
      >
        <span className={s.glare} aria-hidden="true" />
        <span className={s.head}>
          <span className={s.sigil}>
            <BrandMark of={model.id} size={22} />
          </span>
          <span className={s.name}>{model.name}</span>
          <ModelDiscountBadge
            discountPercent={model.discountPercent}
            variant="site"
            className={s.badge}
          />
        </span>
        <span className={s.chips}>
          {ctx ? <span className={`${s.chip} ${s.ctx}`}>{ctx}</span> : null}
          {caps.map((cap) => (
            <span className={s.chip} key={cap.key}>
              {km ? cap.km : cap.en}
            </span>
          ))}
        </span>
        <span className={s.rateBlock}>
          <span className={s.rates}>
            <span className={s.rateCol}>
              <span className={s.rateKey}>{km ? 'ចូល' : 'In'}</span>
              <span className={s.rateVal}>{fmt(model.inp)}</span>
            </span>
            <span className={s.rateCol}>
              <span className={s.rateKey}>{km ? 'ចេញ' : 'Out'}</span>
              <span className={s.rateVal}>{fmt(model.out)}</span>
            </span>
          </span>
          <span className={s.rateUnits}>{km ? 'ឥណទាន / 1M token' : 'credits / 1M tokens'}</span>
        </span>
        <span className={s.cta}>
          {km ? 'ព័ត៌មានលម្អិត' : 'Model details'}
          <span className={s.arrow} aria-hidden="true">
            →
          </span>
        </span>
      </Link>
    </li>
  )
}

export default function ModelTiltCards({
  models,
  usingDefaults,
}: {
  models: HomeModel[]
  usingDefaults: boolean
}) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const shown = models.slice(0, MAX_CARDS)
  const gridRef = useRef<HTMLUListElement>(null)
  const [live, setLive] = useState(false)

  // The ambient float only runs while the grid is on screen and the tab is
  // visible; off-screen, scrolled-away or hidden cards hold a static pose.
  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    let onScreen = typeof IntersectionObserver === 'undefined'
    let observer: IntersectionObserver | null = null
    const sync = () => setLive(onScreen && !document.hidden)
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) onScreen = entry.isIntersecting
          sync()
        },
        { threshold: 0.1 },
      )
      observer.observe(grid)
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [shown.length])

  return (
    <section className={s.section} id="models" aria-labelledby="bh-models-title">
      <div className="bh-wrap">
        <div className={s.headRow}>
          <div className={s.heading}>
            <h2 id="bh-models-title" className={s.h2} data-hm="head">
              {km ? 'ម៉ូដែលដែលគាំទ្រ' : 'Supported models'}
            </h2>
            <p className={s.lead} data-hm="lead">
              {km
                ? 'ម៉ូដែលទាំងអស់ប្រើសមតុល្យឥណទានតែមួយ គិតតាមអត្រាក្នុងមួយលាន token។'
                : 'Every model shares one credit balance, priced per million tokens.'}
            </p>
          </div>
          <Link className={s.all} href="/models">
            {km ? 'ម៉ូដែលទាំងអស់' : 'All models'}
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {shown.length > 0 ? (
          <ul className={s.grid} ref={gridRef} data-live={live ? 'true' : 'false'}>
            {shown.map((model, index) => (
              <TiltCard key={model.id} model={model} km={km} index={index} />
            ))}
          </ul>
        ) : null}

        {usingDefaults ? (
          <p className={s.note}>
            {km
              ? 'អត្រាខ្លះជាតម្លៃលំនាំដើម ព្រោះទិន្នន័យផ្ទាល់មិនបានផ្ទុកពេញលេញ។'
              : 'Some rates are built-in defaults because live data did not fully load.'}
          </p>
        ) : null}
      </div>
    </section>
  )
}
