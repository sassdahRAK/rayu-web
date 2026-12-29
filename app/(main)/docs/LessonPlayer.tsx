'use client'

import React, { useEffect, useRef } from 'react'
import type { Lesson } from './lessons'
import type { LessonBrief } from './lessonBriefs'
import { RichText } from './lessonUi'
import AnimatedLesson from './AnimatedLesson'
import s from './docs.module.css'

/**
 * The lesson animation inside the "Watch this lesson" strip. It mounts the
 * supplied rayu-lesson player (embedded mode hides the player's duplicate
 * lesson heading and prev/next lesson pager) and adds the article's Try it row.
 * Escape closes the strip and returns focus to its summary.
 */
export default function LessonPlayer({
  lesson,
  brief,
}: {
  lesson: Lesson
  brief?: LessonBrief
}) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const details = rootRef.current?.closest('details')
      if (!details || !details.open) return
      const path = typeof event.composedPath === 'function' ? event.composedPath() : [event.target]
      if (!path.includes(details)) return
      // Let the player handle Escape first (it exits its pseudo-fullscreen).
      queueMicrotask(() => {
        if (event.defaultPrevented || !details.open) return
        details.open = false
        const summary = details.querySelector('summary')
        if (summary instanceof HTMLElement) summary.focus()
      })
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div ref={rootRef} className={s.lessonBody}>
      <AnimatedLesson slug={lesson.slug} embedded />
      {brief && (
        <div className={s.actionRow}>
          <span className={s.actionLabel}>Try it</span>
          <span className={s.actionText}>
            <RichText text={brief.task} />
          </span>
          <span className={s.actionArrow} aria-hidden="true">
            →
          </span>
          <span className={s.actionText}>
            <RichText text={brief.check} />
          </span>
        </div>
      )}
    </div>
  )
}
