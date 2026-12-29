'use client'

import { useEffect, useRef, useState } from 'react'
import { LESSONS, getLesson } from './lessons'
import s from './AnimatedLesson.module.css'

const DEFAULT_SLUG = '02-quickstart'
const STAGE_SRC = '/docs-lessons/stage.js'
const PLAYER_SRC = '/docs-lessons/rayu-lesson.js'

type LessonRuntimeWindow = Window & {
  RayuLessons?: typeof LESSONS
  createRayuStage?: (container: HTMLElement) => unknown
}

let runtimePromise: Promise<void> | null = null

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-docs-lesson="${src}"]`,
    )
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve()
      } else if (existing.dataset.failed === 'true') {
        reject(new Error(`Failed to load ${src}`))
      } else {
        existing.addEventListener('load', () => resolve(), { once: true })
        existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), {
          once: true,
        })
      }
      return
    }

    const script = document.createElement('script')
    script.src = src
    script.async = false
    script.dataset.docsLesson = src
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true'
        resolve()
      },
      { once: true },
    )
    script.addEventListener(
      'error',
      () => {
        script.dataset.failed = 'true'
        reject(new Error(`Failed to load ${src}`))
      },
      { once: true },
    )
    document.head.appendChild(script)
  })
}

function loadLessonRuntime(): Promise<void> {
  if (runtimePromise) return runtimePromise
  runtimePromise = (async () => {
    const runtimeWindow = window as LessonRuntimeWindow
    // lessons.ts is identical to the supplied lessons.js data; feed the
    // custom element from the single TypeScript source instead of duplicating.
    runtimeWindow.RayuLessons = LESSONS
    if (typeof runtimeWindow.createRayuStage !== 'function') await loadScript(STAGE_SRC)
    if (!customElements.get('rayu-lesson')) await loadScript(PLAYER_SRC)
  })()
  runtimePromise.catch(() => {
    runtimePromise = null
  })
  return runtimePromise
}

export interface AnimatedLessonProps {
  slug?: string
  /**
   * Hides the player's own lesson heading and previous/next lesson pager when
   * the surrounding page already renders that heading and its docs pager.
   */
  embedded?: boolean
}

/**
 * Mounts the supplied rayu-lesson custom element (stage.js + rayu-lesson.js)
 * for one lesson slug. The server-rendered step text stays visible without
 * JavaScript and is replaced once the player runtime attaches.
 */
export default function AnimatedLesson({
  slug = DEFAULT_SLUG,
  embedded = false,
}: AnimatedLessonProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [readySlug, setReadySlug] = useState<string | null>(null)
  const lesson = getLesson(slug)

  useEffect(() => {
    const host = hostRef.current
    if (!host || !lesson) return

    let active = true
    loadLessonRuntime()
      .then(() => {
        if (!active) return
        const player = document.createElement('rayu-lesson')
        player.setAttribute('lesson', slug)
        if (embedded) player.setAttribute('embedded', '')
        host.replaceChildren(player)
        setReadySlug(slug)
      })
      .catch(() => {
        // Leave the server-rendered text fallback in place if the runtime fails.
      })

    return () => {
      active = false
      host.replaceChildren()
    }
  }, [slug, embedded, lesson])

  const lessonNumber = lesson ? LESSONS.findIndex((item) => item.slug === lesson.slug) + 1 : 0

  return (
    <div
      className={s.root}
      data-animated-lesson={slug}
      data-embedded={embedded ? '' : undefined}
    >
      <div ref={hostRef} className={s.host} />
      {readySlug !== slug && (
        <div className={s.fallback}>
          {lesson ? (
            <>
              {!embedded && (
                <header className={s.fallbackHead}>
                  <p className={s.fallbackKicker}>
                    {lesson.group} · Lesson {String(lessonNumber).padStart(2, '0')}
                  </p>
                  <p className={s.fallbackTitle}>{lesson.heading}</p>
                  <p className={s.fallbackSummary}>{lesson.summary}</p>
                </header>
              )}
              <ol className={s.fallbackSteps}>
                {lesson.steps.map((step) => (
                  <li key={step.title}>
                    <strong>{step.title}</strong> {step.caption}{' '}
                    <code>{step.input}</code> → <code>{step.output}</code>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className={s.fallbackSummary}>No lesson is available for “{slug}”.</p>
          )}
        </div>
      )}
    </div>
  )
}
