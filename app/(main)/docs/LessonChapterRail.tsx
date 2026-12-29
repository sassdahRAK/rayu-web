'use client'

import React, { useRef } from 'react'
import type { LessonStep } from './lessons'
import { KIND_ICON } from './lessonUi'
import s from './docs.module.css'

/**
 * React Bits chapter-rail grammar for the lesson strip: paper thumbnails on a
 * scrubber, arrow/Home/End keys, roving tab focus, 44px+ targets. Phones show
 * the same list as a static two-column chapter list (CSS drops the scrubber).
 */
export default function LessonChapterRail({
  steps,
  active,
  onSelect,
  baseId,
}: {
  steps: LessonStep[]
  active: number
  onSelect: (index: number) => void
  baseId: string
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const move = (index: number) => {
    const next = Math.max(0, Math.min(steps.length - 1, index))
    onSelect(next)
    refs.current[next]?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      move((index + 1) % steps.length)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      move((index - 1 + steps.length) % steps.length)
    } else if (event.key === 'Home') {
      event.preventDefault()
      move(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      move(steps.length - 1)
    }
  }

  return (
    <div
      className={s.rail}
      style={{ '--rail-count': steps.length, '--rail-active': active } as React.CSSProperties}
    >
      <div className={s.railHead}>
        <span className={s.railLabel}>Chapters</span>
        <span className={s.railHint}>← → or Home / End</span>
      </div>
      <div className={s.railTabs} role="tablist" aria-label="Lesson chapters">
        {steps.map((step, index) => {
          const Icon = KIND_ICON[step.kind]
          return (
            <button
              key={step.title}
              ref={(el) => { refs.current[index] = el }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${index}`}
              aria-selected={index === active}
              aria-controls={`${baseId}-panel`}
              tabIndex={index === active ? 0 : -1}
              className={s.railTab}
              onClick={() => onSelect(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <span className={s.railThumb} aria-hidden="true">
                <Icon size={16} strokeWidth={1.6} />
              </span>
              <span className={s.railNum}>{String(index + 1).padStart(2, '0')}</span>
              <span className={s.railTitle}>{step.title}</span>
            </button>
          )
        })}
      </div>
      <div className={s.railTrack} aria-hidden="true">
        <span className={s.railScrubber} />
      </div>
    </div>
  )
}
