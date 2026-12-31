'use client'

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Activity, ArrowRight, Download, LayoutDashboard } from 'lucide-react'
import { useViewer } from '@/components/app/useViewer'
import { useRelayLang } from '../components/relayLang'
import AuroraField from './AuroraField'
import styles from './BlueHero.module.css'

/*
 * Planner → workers routes, traced from the supplied artwork bitmap
 * (viewBox 0 0 1774 887). The same geometry lives in both the dark and the
 * light artwork, so one transparent overlay aligns in either theme: each
 * path starts at the planner's emitter hub (1108, 422), rides the wire's
 * relay cube, and ends on the matching worker's port.
 */
const ROUTES = [
  {
    key: 'top',
    d: 'M1108 417.5C1118.7 414.3 1129.3 412.8 1140 408C1150.7 403.2 1161.7 398 1172 389C1182.3 380 1192 367.6 1202 354C1212 340.4 1222 319.7 1232 307.5C1242 295.3 1252 287.6 1262 281C1272 274.4 1278.7 272.7 1292 268C1305.3 263.3 1325.3 258 1342 253C1358.7 248 1375.3 242.4 1392 238C1408.7 233.6 1425.3 230.1 1442 226.5C1458.7 222.9 1475.5 219.4 1492 216.5C1508.5 213.6 1524.7 211.7 1541 209.3',
    laneClass: styles.laneTop,
    portX: 1541,
    portY: 209.3,
  },
  {
    key: 'mid',
    d: 'M1108 422.3L1540 422.5',
    laneClass: styles.laneMid,
    portX: 1540,
    portY: 422.5,
  },
  {
    key: 'bottom',
    d: 'M1108 424C1119.3 428.3 1131.3 432.1 1142 437C1152.7 441.9 1162 445.7 1172 453.5C1182 461.3 1192 471.5 1202 484C1212 496.5 1222 516.3 1232 528.5C1242 540.7 1250.7 549.2 1262 557.4C1273.3 565.6 1284 571 1300 577.5C1316 584 1339.7 590.5 1358 596.5C1376.3 602.5 1394.7 608.8 1410 613.5C1425.3 618.2 1436.7 621.3 1450 624.5C1463.3 627.7 1474.8 630.1 1490 632.5C1505.2 634.9 1524 636.7 1541 638.8',
    laneClass: styles.laneBottom,
    portX: 1541,
    portY: 638.8,
  },
] as const

/* One full route cycle: each lane's electron travels ~1.3s, then rests while
   the wake's trailing glow fades; the next cycle starts at 6.5s. CSS owns the
   loop; the hero only pauses it while off-screen or in a hidden tab. */
const PARALLAX_PX = 6

/**
 * Homepage hero.
 *
 * Headline and copy sit over the looping AuroraField (canvas aurora + faint
 * stars, static gradient under reduced motion); the supplied planner → workers
 * artwork (public/media/agent-to-workers.webp) sits in the right column,
 * aligned to the shared 1200px content gutter and vertically centered on
 * desktop, then stacks centered under the copy below 960px. Light mode swaps
 * in the transparent cutout (public/media/agent-to-workers-light.webp) so the
 * dark stage never shows as a panel.
 *
 * A transparent SVG overlay repeats the artwork's three wires so three
 * staggered electron comets travel from the planner to each worker on a 6.5s
 * cadence, each painting a fading wake. The artwork drifts up to ±6px toward
 * a fine pointer (rAF-throttled, off for touch and reduced motion). Layout,
 * type and motion live in the CSS module; the section keeps the original
 * `bh-hero-title` anchor semantics.
 */
export default function BlueHero() {
  const [lang] = useRelayLang()
  const viewer = useViewer()
  const heroRef = useRef<HTMLElement>(null)
  const signedIn = viewer !== null
  const km = lang === 'km'

  /* Pause the looping route sweep and scroll cue while the hero is off-screen
     or the tab is hidden. */
  useEffect(() => {
    const el = heroRef.current
    if (!el) return
    let onScreen = true
    const sync = () => {
      el.dataset.motion = onScreen && !document.hidden ? 'run' : 'pause'
    }
    const observer = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting)
        sync()
      },
      { threshold: 0.01 },
    )
    observer.observe(el)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  /* Pointer parallax: the artwork drifts toward the cursor by up to ±6px. */
  useEffect(() => {
    const el = heroRef.current
    if (!el) return
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarseQuery = window.matchMedia('(hover: none), (pointer: coarse)')
    let raf = 0
    let x = 0
    let y = 0
    const flush = () => {
      raf = 0
      el.style.setProperty('--hero-art-px', `${x.toFixed(2)}px`)
      el.style.setProperty('--hero-art-py', `${y.toFixed(2)}px`)
    }
    const queue = () => {
      if (!raf) raf = window.requestAnimationFrame(flush)
    }
    const reset = () => {
      x = 0
      y = 0
      queue()
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || coarseQuery.matches || motionQuery.matches) return
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1))
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1))
      x = nx * PARALLAX_PX
      y = ny * PARALLAX_PX
      queue()
    }
    const onMotionChange = () => {
      if (motionQuery.matches) reset()
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', reset)
    el.addEventListener('pointercancel', reset)
    motionQuery.addEventListener('change', onMotionChange)
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', reset)
      el.removeEventListener('pointercancel', reset)
      motionQuery.removeEventListener('change', onMotionChange)
      el.style.removeProperty('--hero-art-px')
      el.style.removeProperty('--hero-art-py')
    }
  }, [])

  const trackSpotlight = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType === 'touch') return
    const el = event.currentTarget
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--cta-x', `${(event.clientX - rect.left).toFixed(1)}px`)
    el.style.setProperty('--cta-y', `${(event.clientY - rect.top).toFixed(1)}px`)
  }

  const artAlt = km
    ? 'រូបរ៉ូបូតអ្នករៀបចំផែនការពណ៌ខៀវភ្លឺថ្លា ភ្ជាប់ដោយខ្សែពន្លឺទៅរូបរ៉ូបូតកម្មករតូចជាងបីនៅខាងស្តាំ។'
    : 'A glossy blue planner robot connected by glowing light trails to three smaller worker robots on the right.'

  return (
    <section
      ref={heroRef}
      className={styles.hero}
      aria-labelledby="bh-hero-title"
      data-motion="run"
    >
      <AuroraField variant="hero" />
      <div className={styles.inner}>
        <div className={styles.copy}>
          <h1 id="bh-hero-title" className={styles.title}>
            <span className={styles.titleLine}>
              {km ? (
                <>
                  ដាក់មួយ Prompt <br />
                  AI មេរៀបចំផែនការ
                </>
              ) : (
                'One model plans.'
              )}
            </span>
            <span className={styles.titleLine}>
              {km ? (
                <em className={styles.builds}>ហើយបញ្ជាឱ្យ AI កូនជាច្រើនធ្វើការរួមគ្នា</em>
              ) : (
                <>
                  A swarm <em className={styles.builds}>builds.</em>
                </>
              )}
            </span>
          </h1>

          <p className={styles.lead}>
            {km ? (
              <>
                <span className={styles.brandword}>រាយុកូដ</span> ជាអ្នកជំនួយសរសេរកូដសម្រាប់ប្រើក្នុង Terminal,
                VS Code និងកម្មវិធីលើកុំព្យូទ័រ។ ម៉ូដែលមួយរៀបចំផែនការ ហើយក្រុមភ្នាក់ងារធ្វើការស្របគ្នានៅពេលអាចបែងចែកការងារបាន។
                អ្នកអាចពិនិត្យ និងអនុម័តការកែប្រែទាំងអស់ក្នុងពេលតែមួយ។
              </>
            ) : (
              <>
                <span className={styles.brandword}>RayuCode</span> is the coding agent for your
                terminal, VS Code and desktop. One model plans the work, workers build in parallel only
                when the job divides cleanly, and every change comes back as a diff you review and
                approve.
              </>
            )}
          </p>

          <div className={styles.actions}>
            {signedIn ? (
              <>
                <Link
                  className={`${styles.cta} ${styles.ctaPrimary}`}
                  href="/dashboard"
                  onPointerMove={trackSpotlight}
                >
                  <LayoutDashboard size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{km ? 'ផ្ទាំងគ្រប់គ្រង' : 'Dashboard'}</span>
                </Link>
                <Link className={`${styles.cta} ${styles.ctaSecondary}`} href="/dashboard/usage">
                  <Activity size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{km ? 'ការប្រើប្រាស់' : 'Usage'}</span>
                  <ArrowRight className={styles.ctaArrow} size={16} strokeWidth={2} aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  className={`${styles.cta} ${styles.ctaPrimary}`}
                  href="/download"
                  onPointerMove={trackSpotlight}
                >
                  <Download size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{km ? 'ទាញយក Rayu' : 'Download Rayu'}</span>
                </Link>
                <Link className={`${styles.cta} ${styles.ctaSecondary}`} href="/docs">
                  <span>{km ? 'អានឯកសារ' : 'Read the docs'}</span>
                  <ArrowRight className={styles.ctaArrow} size={16} strokeWidth={2} aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          <ul
            className={styles.quietLinks}
            aria-label={km ? 'វិធីផ្សេងទៀតដើម្បីស្វែងយល់ពី រាយុកូដ' : 'More ways to explore Rayu Code'}
          >
            {signedIn && (
              <li>
                <Link className={styles.quietLink} href="/docs">
                  {km ? 'អានឯកសារ' : 'Read the docs'}
                  <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                </Link>
              </li>
            )}
            <li>
              <Link className={styles.quietLink} href="/plans">
                {km ? 'មើលកញ្ចប់តម្លៃ' : 'See plans'}
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
              </Link>
            </li>
            <li>
              <Link className={styles.quietLink} href="/models">
                {km ? 'រកមើលម៉ូដែល' : 'Browse models'}
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
              </Link>
            </li>
          </ul>

          <a className={styles.scrollCue} href="#models">
            <span className={styles.scrollLabel}>{km ? 'រំកិលចុះក្រោម' : 'Scroll'}</span>
            <span className={styles.scrollLine} aria-hidden="true">
              <span className={styles.scrollFill} />
            </span>
          </a>
        </div>
      </div>

      <div className={styles.art}>
        <Image
          className={styles.artImage}
          src="/media/agent-to-workers.webp"
          alt={artAlt}
          width={1774}
          height={887}
          sizes="(max-width: 959px) 100vw, 60vw"
          preload
          unoptimized
        />
        <Image
          className={`${styles.artImage} ${styles.artImageLight}`}
          src="/media/agent-to-workers-light.webp"
          alt={artAlt}
          width={1774}
          height={887}
          sizes="(max-width: 959px) 100vw, 60vw"
          loading="eager"
          unoptimized
        />
        <svg className={styles.routes} viewBox="0 0 1774 887" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id="blueHeroPulsePort" cx="50%" cy="50%" r="50%">
              <stop offset="0" className={styles.stopCore} stopOpacity="1" />
              <stop offset="0.3" className={styles.stopMid} stopOpacity="0.7" />
              <stop offset="1" className={styles.stopHalo} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g className={styles.routeRun}>
            <circle
              className={`${styles.portGlow} ${styles.hubGlow}`}
              cx="1118"
              cy="421.5"
              r="64"
              fill="url(#blueHeroPulsePort)"
            />
            {ROUTES.map((route) => (
              <g key={route.key} className={`${styles.lane} ${route.laneClass}`}>
                <path
                  className={`${styles.wake} ${styles.wakeHalo}`}
                  d={route.d}
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className={`${styles.wake} ${styles.wakeMid}`}
                  d={route.d}
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className={`${styles.pulse} ${styles.pulseAura}`}
                  d={route.d}
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className={`${styles.pulse} ${styles.pulseHalo}`}
                  d={route.d}
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className={`${styles.pulse} ${styles.pulseMid}`}
                  d={route.d}
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className={`${styles.pulse} ${styles.pulseCore}`}
                  d={route.d}
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className={`${styles.bead} ${styles.beadHalo}`}
                  d={route.d}
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className={`${styles.bead} ${styles.beadCore}`}
                  d={route.d}
                  pathLength={1}
                  vectorEffect="non-scaling-stroke"
                />
                <circle
                  className={`${styles.portGlow} ${styles.portPulse}`}
                  cx={route.portX}
                  cy={route.portY}
                  r="46"
                  fill="url(#blueHeroPulsePort)"
                />
              </g>
            ))}
          </g>
        </svg>
      </div>
    </section>
  )
}
