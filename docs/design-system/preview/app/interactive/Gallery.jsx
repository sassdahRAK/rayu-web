'use client'

/**
 * Direction D · Product gallery.
 *
 * An original layered-deck gallery built from four genuine screenshots of the
 * current RayuCode site (home, /models, /docs, /plans), captured locally and
 * stored in ./media. The deck is the single authored interaction of this view:
 * the active screen leaves, the stack settles, and the copy on the left always
 * describes the screen at the front. Figures inside the screenshots are
 * illustrative, never a live account.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import shotAgent from './media/gallery-agent.webp'
import shotModels from './media/gallery-models.webp'
import shotDocs from './media/gallery-docs.webp'
import shotPlans from './media/gallery-plans.webp'
import './gallery.css'

const AUTOPLAY_MS = 5600
const EXIT_MS = 460
const SWIPE_MIN = 52

const SLIDES = [
  {
    id: 'agent',
    image: shotAgent,
    host: 'rayucode.com',
    path: '/',
    nav: { en: 'Agent', km: 'ភ្នាក់ងារ' },
    title: { en: 'Plan, build, review', km: 'រៀបផែនការ សាងសង់ ពិនិត្យ' },
    body: {
      en: 'In your terminal, VS Code or desktop: one model plans the job, parallel workers build when it divides cleanly, and every change returns as a diff you approve.',
      km: 'នៅក្នុង Terminal, VS Code ឬកម្មវិធីលើកុំព្យូទ័រ៖ ម៉ូដែលមួយរៀបចំផែនការ ហើយភ្នាក់ងារកូនធ្វើការស្របគ្នានៅពេលការងារបែងចែកបាន រួចការកែប្រែទាំងអស់ត្រឡប់មកជា diff ឱ្យអ្នកពិនិត្យ និងអនុម័ត។',
    },
    alt: {
      en: 'RayuCode home page: the headline “One model plans. A swarm builds.” beside blue planner and worker robots.',
      km: 'ទំព័រដើម RayuCode៖ ចំណងជើង “One model plans. A swarm builds.” នៅជាប់រូបរ៉ូបូតអ្នករៀបចំផែនការ និងកម្មករពណ៌ខៀវ។',
    },
  },
  {
    id: 'models',
    image: shotModels,
    host: 'rayucode.com',
    path: '/models',
    nav: { en: 'Models', km: 'ម៉ូដែល' },
    title: { en: 'One catalog, one balance', km: 'កាតាឡុកតែមួយ សមតុល្យតែមួយ' },
    body: {
      en: 'Every AI model hosted by RayuCode, with its credit rate per million tokens, context window and capabilities — behind one Rayu API and a single credit balance.',
      km: 'ម៉ូដែល AI ទាំងអស់ដែលបង្ហោះដោយ RayuCode ជាមួយអត្រាឥណទានក្នុង 1M តូខិន ទំហំបរិបទ និងសមត្ថភាព — ស្ថិតនៅក្រោម API តែមួយ និងសមតុល្យឥណទានតែមួយ។',
    },
    alt: {
      en: 'Models page: a searchable table of hosted AI models with context window, capabilities and credit rates per million tokens.',
      km: 'ទំព័រម៉ូដែល៖ តារាងម៉ូដែល AI ដែលអាចស្វែងរកបាន ជាមួយទំហំបរិបទ សមត្ថភាព និងអត្រាឥណទានក្នុង 1M តូខិន។',
    },
  },
  {
    id: 'docs',
    image: shotDocs,
    host: 'rayucode.com',
    path: '/docs',
    nav: { en: 'Docs', km: 'ឯកសារ' },
    title: { en: 'Install to first session', km: 'ពីការដំឡើងដល់វគ្គដំបូង' },
    body: {
      en: 'Guides cover install, sign-in and your first prompt in a project folder, then permissions, models, billing and the reference chapters.',
      km: 'មគ្គុទ្ទេសក៍គ្របដណ្តប់ការដំឡើង ការចូលគណនី និងសំណួរដំបូងក្នុងថតគម្រោង បន្ទាប់មកសិទ្ធិ ម៉ូដែល ការគិតថ្លៃ និងជំពូកយោង។',
    },
    alt: {
      en: 'Documentation page: a sidebar of guides beside an interactive first-session lesson card showing rayu login and launching inside a project.',
      km: 'ទំព័រឯកសារ៖ របារចំហៀងនៃមគ្គុទ្ទេសក៍ ជាមួយកាតមេរៀនវគ្គដំបូងដែលបង្ហាញ rayu login និងការបើកក្នុងគម្រោង។',
    },
  },
  {
    id: 'plans',
    image: shotPlans,
    host: 'rayucode.com',
    path: '/plans',
    nav: { en: 'Plans', km: 'គម្រោងតម្លៃ' },
    title: { en: 'Plans in plain view', km: 'គម្រោងតម្លៃដែលច្បាស់លាស់' },
    body: {
      en: 'Compare personal, add-on and team plans across billing intervals, with credits, included features and every tier laid out side by side.',
      km: 'ប្រៀបធៀបគម្រោងសម្រាប់បុគ្គល ការបន្ថែម និងក្រុម ឆ្លងកាត់រយៈពេលវិក្កយបត្រ ជាមួយឥណទាន មុខងាររួមបញ្ចូល និងកម្រិតនីមួយៗនៅជាប់គ្នា។',
    },
    alt: {
      en: 'Plans page: personal, add-on and team tabs above billing intervals and a row of plan cards with prices and included features.',
      km: 'ទំព័រគម្រោងតម្លៃ៖ ផ្ទាំងបុគ្គល ការបន្ថែម និងក្រុម ពីលើរយៈពេលវិក្កយបត្រ និងជួរកាតគម្រោងដែលមានតម្លៃ និងមុខងារ។',
    },
  },
]

const COPY = {
  en: {
    kicker: 'Product tour',
    title: 'RayuCode, up close.',
    lead: 'Four genuine screens from the current RayuCode site. Drag the deck, step through, or choose an experience.',
    deckLabel: 'RayuCode product experiences',
    deckRole: 'carousel',
    hint: 'Drag or swipe the deck, or press ← and →.',
    prev: 'Previous experience',
    next: 'Next experience',
    play: 'Play tour',
    pause: 'Pause tour',
    chapters: 'Choose a product experience',
    caption:
      'Screenshots from the current RayuCode site, captured locally. Figures and names inside them are illustrative, not a live account.',
    reduced: 'Reduced motion is on, so slides only change when you choose.',
    relatedKicker: 'Next in this preview',
    relatedTitle: 'Keep exploring',
    relatedBody:
      'The rest of this local preview walks through models, credits and plans with illustrative data.',
    related: { models: 'Explore models', credits: 'See credits', plans: 'View plans' },
  },
  km: {
    kicker: 'ទស្សនាផលិតផល',
    title: 'ស្គាល់ RayuCode ឱ្យជិតបន្ថែម។',
    lead: 'រូបថតអេក្រង់ពិតៗបួនសន្លឹកពីគេហទំព័រ RayuCode បច្ចុប្បន្ន។ អូសក្រុមប័ណ្ណ រំកិលមួយជំហានម្តងៗ ឬជ្រើសរើសបទពិសោធន៍ណាមួយ។',
    deckLabel: 'បទពិសោធន៍ផលិតផល RayuCode',
    deckRole: 'ការបង្ហាញស្លាយ',
    hint: 'អូសក្រុមប័ណ្ណ ឬចុច ← និង →។',
    prev: 'បទពិសោធន៍មុន',
    next: 'បទពិសោធន៍បន្ទាប់',
    play: 'លេង',
    pause: 'ផ្អាក',
    chapters: 'ជ្រើសរើសបទពិសោធន៍ផលិតផល',
    caption:
      'រូបថតអេក្រង់ពីគេហទំព័រ RayuCode បច្ចុប្បន្ន ថតនៅក្នុងម៉ាស៊ីន។ តួលេខ និងឈ្មោះក្នុងរូបជាឧទាហរណ៍ មិនមែនជាគណនីផ្ទាល់ខ្លួនទេ។',
    reduced: 'ការកាត់បន្ថយចលនាត្រូវបានបើក ដូច្នេះស្លាយប្តូរតែពេលអ្នកជ្រើសរើសប៉ុណ្ណោះ។',
    relatedKicker: 'បន្តនៅក្នុងការមើលជាមុននេះ',
    relatedTitle: 'ស្វែងយល់បន្ថែម',
    relatedBody:
      'ផ្នែកដែលនៅសល់នៃការមើលជាមុនក្នុងម៉ាស៊ីននេះ បង្ហាញម៉ូដែល ឥណទាន និងគម្រោងតម្លៃជាមួយទិន្នន័យឧទាហរណ៍។',
    related: { models: 'មើលម៉ូដែល', credits: 'មើលឥណទាន', plans: 'មើលគម្រោងតម្លៃ' },
  },
}

function pad(value) {
  return String(value).padStart(2, '0')
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(query.matches)
    sync()
    query.addEventListener?.('change', sync)
    return () => query.removeEventListener?.('change', sync)
  }, [])
  return reduced
}

export default function Gallery({ lang = 'en', theme = 'dark', onView } = {}) {
  const isKm = lang === 'km'
  const t = COPY[isKm ? 'km' : 'en']
  const themeKey = theme === 'light' ? 'light' : 'dark'
  const total = SLIDES.length

  const [active, setActive] = useState(0)
  const [exiting, setExiting] = useState(null)
  const [settling, setSettling] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const reduced = useReducedMotion()

  const exitTimer = useRef(null)
  const settleFrame = useRef(0)
  const drag = useRef({ id: null, startX: 0, startY: 0, axis: null, card: null })

  const activeSlide = SLIDES[active] ?? SLIDES[0]
  const canView = typeof onView === 'function'

  const cancelSettle = useCallback(() => {
    if (settleFrame.current) {
      window.cancelAnimationFrame(settleFrame.current)
      settleFrame.current = 0
    }
  }, [])

  useEffect(
    () => () => {
      window.clearTimeout(exitTimer.current)
      cancelSettle()
    },
    [cancelSettle],
  )

  useEffect(() => {
    if (reduced) setPlaying(false)
  }, [reduced])

  const moveTo = useCallback(
    (target, dir, options = {}) => {
      if (target === active || target < 0 || target >= total) return
      const direction = dir || (target > active ? 1 : -1)
      const { auto = false } = options
      if (!auto) setPlaying(false)
      window.clearTimeout(exitTimer.current)
      cancelSettle()
      setSettling(null)
      if (reduced) {
        setExiting(null)
        setActive(target)
        return
      }
      const leaving = active
      setExiting({ index: leaving, dir: direction })
      setActive(target)
      exitTimer.current = window.setTimeout(() => {
        setExiting(null)
        setSettling(leaving)
        settleFrame.current = window.requestAnimationFrame(() => {
          settleFrame.current = window.requestAnimationFrame(() => {
            setSettling(null)
            settleFrame.current = 0
          })
        })
      }, EXIT_MS)
    },
    [active, cancelSettle, reduced, total],
  )

  const step = useCallback(
    (dir) => {
      moveTo((active + dir + total) % total, dir)
    },
    [active, moveTo, total],
  )

  useEffect(() => {
    if (!playing || reduced) return undefined
    const timer = window.setTimeout(() => {
      moveTo((active + 1) % total, 1, { auto: true })
    }, AUTOPLAY_MS)
    return () => window.clearTimeout(timer)
  }, [active, moveTo, playing, reduced, total])

  const togglePlay = () => {
    if (reduced) return
    setPlaying((value) => !value)
  }

  const selectSlide = (index) => {
    if (index === active) {
      setPlaying(false)
      return
    }
    moveTo(index, index > active ? 1 : -1)
  }

  const stopPlaying = () => {
    setPlaying((value) => (value ? false : value))
  }

  const handleStageKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      step(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      step(-1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      moveTo(0, -1)
    } else if (event.key === 'End') {
      event.preventDefault()
      moveTo(total - 1, 1)
    }
  }

  const handlePointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    stopPlaying()
    const target = event.target instanceof Element ? event.target : null
    const cardEl = target ? target.closest('[data-card-index]') : null
    const card = cardEl ? Number(cardEl.getAttribute('data-card-index')) : null
    drag.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      axis: null,
      card,
    }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Pointer capture is an enhancement; dragging still works without it.
    }
  }

  const handlePointerMove = (event) => {
    const state = drag.current
    if (state.id !== event.pointerId) return
    const dx = event.clientX - state.startX
    const dy = event.clientY - state.startY
    if (!state.axis) {
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return
      state.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (state.axis === 'x') setDragging(true)
    }
    if (state.axis !== 'x') return
    setDragX(Math.max(-300, Math.min(300, dx)))
  }

  const finishPointer = (event, cancelled) => {
    const state = drag.current
    if (state.id !== event.pointerId) return
    drag.current = { id: null, startX: 0, startY: 0, axis: null, card: null }
    setDragging(false)
    setDragX(0)
    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    } catch {
      // Already released by the browser.
    }
    if (cancelled) return
    const dx = event.clientX - state.startX
    if (state.axis === 'x') {
      if (dx <= -SWIPE_MIN) {
        step(1)
        return
      }
      if (dx >= SWIPE_MIN) {
        step(-1)
        return
      }
    }
    if (
      state.axis !== 'y' &&
      Math.abs(dx) < 7 &&
      state.card != null &&
      state.card !== active
    ) {
      moveTo(state.card, state.card > active ? 1 : -1)
    }
  }

  const deckStyle = {
    '--dg-drag-x': `${dragX}px`,
    '--dg-drag-rot': `${Math.max(-6, Math.min(6, dragX * 0.03))}deg`,
  }

  return (
    <section className="dg" data-dg-theme={themeKey} aria-labelledby="dg-title">
      <div className="dg-hero">
        <div className="dg-copy">
          <p className="di-kicker">{t.kicker}</p>
          <h1 id="dg-title" className="di-title dg-title">
            {t.title}
          </h1>
          <p className="di-lead dg-lead">{t.lead}</p>

          <p className="di-sr" role="status" aria-live="polite" aria-atomic="true">
            {`${activeSlide.nav[isKm ? 'km' : 'en']}. ${activeSlide.title[isKm ? 'km' : 'en']}. ${
              activeSlide.body[isKm ? 'km' : 'en']
            }`}
          </p>

          <div className="dg-now">
            {SLIDES.map((slide, index) => (
              <div
                key={slide.id}
                className="dg-now-slide"
                data-current={index === active ? 'true' : undefined}
                aria-hidden={index === active ? undefined : 'true'}
              >
                <div className="dg-now-meta">
                  <span className="dg-count" aria-hidden="true">
                    {pad(index + 1)}
                    <span className="dg-count-total"> / {pad(total)}</span>
                  </span>
                  <span className="dg-now-name">{slide.nav[isKm ? 'km' : 'en']}</span>
                </div>
                <h2 className="dg-now-title">{slide.title[isKm ? 'km' : 'en']}</h2>
                <p className="dg-now-body">{slide.body[isKm ? 'km' : 'en']}</p>
              </div>
            ))}
          </div>

          <div className="dg-progress" aria-hidden="true">
            {playing && !reduced && (
              <span
                key={`${active}-${playing}`}
                className="dg-progress-fill"
                style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
              />
            )}
          </div>

          <div className="dg-controls">
            <button
              type="button"
              className="di-secondary dg-iconbtn"
              aria-label={t.prev}
              title={t.prev}
              onClick={() => step(-1)}
            >
              <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="di-secondary dg-iconbtn"
              aria-label={t.next}
              title={t.next}
              onClick={() => step(1)}
            >
              <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="di-button dg-play"
              aria-pressed={playing}
              disabled={reduced}
              onClick={togglePlay}
            >
              {playing ? (
                <Pause size={16} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Play size={16} strokeWidth={2} aria-hidden="true" />
              )}
              <span>{playing ? t.pause : t.play}</span>
            </button>
          </div>
          {reduced && (
            <p className="dg-reduced" role="note">
              {t.reduced}
            </p>
          )}
        </div>

        <div className="dg-stage-wrap">
          <div
            className="dg-stage"
            role="group"
            aria-roledescription={t.deckRole}
            aria-label={t.deckLabel}
            aria-describedby="dg-hint"
            tabIndex={0}
            onKeyDown={handleStageKeyDown}
            onFocus={stopPlaying}
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') stopPlaying()
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(event) => finishPointer(event, false)}
            onPointerCancel={(event) => finishPointer(event, true)}
            onDragStart={(event) => event.preventDefault()}
          >
            <div
              className="dg-deck"
              data-dragging={dragging ? 'true' : undefined}
              style={deckStyle}
            >
              {SLIDES.map((slide, index) => {
                const rel = (index - active + total) % total
                const isExiting = exiting?.index === index
                const isSettling = settling === index
                return (
                  <div
                    key={slide.id}
                    className="dg-card"
                    data-card-index={index}
                    data-rel={isExiting ? undefined : rel}
                    data-exit={isExiting ? (exiting.dir > 0 ? 'next' : 'prev') : undefined}
                    data-settle={isSettling ? 'true' : undefined}
                    aria-hidden={index === active ? undefined : 'true'}
                  >
                    <div className="dg-card-bar" aria-hidden="true" lang="en" dir="ltr">
                      <span className="dg-card-host">{slide.host}</span>
                      <span className="dg-card-path">{slide.path}</span>
                    </div>
                    <div className="dg-card-shot">
                      <Image
                        src={slide.image}
                        alt={index === active ? slide.alt[isKm ? 'km' : 'en'] : ''}
                        sizes="(max-width: 620px) calc(100vw - 64px), (max-width: 1020px) 84vw, 600px"
                        loading={index === 0 ? 'eager' : 'lazy'}
                        unoptimized
                        draggable={false}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <p className="dg-hint" id="dg-hint">
            {t.hint}
          </p>
          <p className="dg-caption">{t.caption}</p>
        </div>
      </div>

      <nav className="dg-chapters" aria-label={t.chapters}>
        {SLIDES.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            className="dg-chapter"
            aria-current={index === active ? 'true' : undefined}
            onClick={() => selectSlide(index)}
          >
            <span className="dg-chapter-num" aria-hidden="true">
              {pad(index + 1)}
            </span>
            <span className="dg-chapter-name">{slide.nav[isKm ? 'km' : 'en']}</span>
          </button>
        ))}
      </nav>

      {canView && (
        <section className="dg-related" aria-labelledby="dg-related-title">
          <div className="dg-related-copy">
            <p className="di-kicker">{t.relatedKicker}</p>
            <h2 id="dg-related-title" className="dg-related-title">
              {t.relatedTitle}
            </h2>
            <p className="dg-related-body">{t.relatedBody}</p>
          </div>
          <div className="dg-related-actions">
            <button type="button" className="di-button" onClick={() => onView('models')}>
              {t.related.models}
            </button>
            <button type="button" className="di-secondary" onClick={() => onView('credits')}>
              {t.related.credits}
            </button>
            <button type="button" className="di-secondary" onClick={() => onView('plans')}>
              {t.related.plans}
            </button>
          </div>
        </section>
      )}
    </section>
  )
}
