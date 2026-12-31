'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  BILLING_INTERVAL_META,
  enabledIntervalsForPlans,
  maxIntervalSavingsPercent,
  type BillingInterval,
  type Plan,
} from '@/lib/plans'
import styles from './plans.module.css'

const INTERVAL_LABEL_KM: Record<BillingInterval, string> = {
  monthly: 'ប្រចាំខែ',
  quarterly: '3 ខែ',
  semiannual: '6 ខែ',
  yearly: 'ប្រចាំឆ្នាំ',
}

interface IndicatorBox {
  left: number
  top: number
  width: number
  height: number
}

/**
 * Billing-cycle toggle for /plans with a sliding indicator (200ms).
 *
 * Same radiogroup semantics, labels and savings badges as the shared
 * BillingIntervalSwitcher, plus an absolutely positioned pill that glides to
 * the checked option. The checker element renders only after it is measured,
 * so the first paint has no slide-in; later changes transition. Wrapping on
 * narrow screens is supported because the box tracks both axes.
 */
export default function PlansIntervalToggle({
  plans,
  value,
  onChange,
  km = false,
}: {
  plans: Plan[]
  value: BillingInterval
  onChange: (next: BillingInterval) => void
  km?: boolean
}) {
  const intervals = enabledIntervalsForPlans(plans)
  const activeInterval = intervals.includes(value) ? value : intervals[0]
  const activeIndex = activeInterval ? intervals.indexOf(activeInterval) : -1
  const intervalsKey = intervals.join('|')

  const groupRef = useRef<HTMLDivElement | null>(null)
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [box, setBox] = useState<IndicatorBox | null>(null)

  useEffect(() => {
    const group = groupRef.current
    if (!group || activeIndex < 0) return

    const measure = () => {
      const btn = btnRefs.current[activeIndex]
      if (!btn) return
      const next: IndicatorBox = {
        left: btn.offsetLeft,
        top: btn.offsetTop,
        width: btn.offsetWidth,
        height: btn.offsetHeight,
      }
      setBox((prev) =>
        prev &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      )
    }

    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(group)
    for (const b of btnRefs.current) if (b) ro.observe(b)
    return () => ro.disconnect()
  }, [activeIndex, intervalsKey, km])

  if (intervals.length <= 1 || activeIndex < 0) return null

  function handleKeys(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const last = intervals.length - 1
    let next = index
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + intervals.length) % intervals.length
    else next = (index + 1) % intervals.length
    const target = intervals[next]
    if (!target) return
    onChange(target)
    btnRefs.current[next]?.focus()
  }

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label={km ? 'វដ្តគិតថ្លៃ' : 'Billing cycle'}
      className={styles.intervalGroup}
    >
      {box && (
        <span
          aria-hidden="true"
          className={styles.intervalIndicator}
          style={{
            transform: `translate(${box.left}px, ${box.top}px)`,
            width: box.width,
            height: box.height,
          }}
        />
      )}
      {intervals.map((interval, i) => {
        const selected = interval === activeInterval
        const savings = maxIntervalSavingsPercent(plans, interval)
        return (
          <button
            key={interval}
            ref={(el) => {
              btnRefs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            className={styles.intervalBtn}
            onClick={() => {
              if (!selected) onChange(interval)
            }}
            onKeyDown={(event) => handleKeys(event, i)}
          >
            <span>{km ? INTERVAL_LABEL_KM[interval] : BILLING_INTERVAL_META[interval].label}</span>
            {savings > 0 && (
              <span className={styles.intervalSave}>
                {km ? `សន្សំបានរហូតដល់ ${savings}%` : `Save up to ${savings}%`}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
