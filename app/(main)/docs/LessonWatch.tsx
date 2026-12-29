import React from 'react'
import { ChevronDown, PlayCircle } from 'lucide-react'
import type { Lesson } from './lessons'
import { getLessonBrief } from './lessonBriefs'
import LessonPlayer from './LessonPlayer'
import s from './docs.module.css'

/**
 * "Watch this lesson" strip under the article title. A native <details> so the
 * strip is keyboard reachable on phones (where the TOC hides) and opens
 * without JavaScript; LessonPlayer mounts the supplied animated player inside
 * and its server-rendered step text is the no-JS fallback.
 */
export default function LessonWatch({ lesson }: { lesson: Lesson }) {
  const brief = getLessonBrief(lesson.slug)
  const seconds = lesson.steps.length * 11

  return (
    <details
      key={lesson.slug}
      className={s.lesson}
      data-lesson
      data-lesson-slug={lesson.slug}
      open
    >
      <summary className={s.lessonSummary}>
        <span className={s.lessonIcon} aria-hidden="true">
          <PlayCircle size={18} strokeWidth={1.6} />
        </span>
        <span className={s.lessonSummaryText}>
          <span className={s.lessonKicker}>Watch this lesson</span>
          <span className={s.lessonTitle}>{lesson.heading}</span>
          <span className={s.lessonDesc}>{lesson.summary}</span>
        </span>
        <span className={s.lessonMeta}>
          {lesson.steps.length} steps, {seconds} sec
        </span>
        <ChevronDown className={s.lessonChev} size={17} strokeWidth={1.7} aria-hidden="true" />
      </summary>
      <div className={s.lessonPanel}>
        <LessonPlayer lesson={lesson} brief={brief} />
      </div>
    </details>
  )
}
