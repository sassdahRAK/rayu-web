'use client'

import { useEffect, useRef } from 'react'

/**
 * Interactive wireframe dragon that roams the landing page as a transparent
 * fixed background layer, ported from the portfolio's DragonVisualization
 * (Rayu_Portfolio/version_dragon).
 *
 * What it draws (all geometry preserved from the original):
 *  - the dragon itself (cross-sectional rings, longitudinal wires, diagonal
 *    bracing, dorsal fin spines, clawed limbs, head wireframe + eye, swaying
 *    whiskers, tail fin, tail particles, smoothed head angle, mouse/touch
 *    follow and idle figure-eight auto-flight).
 *
 * What it does to the page:
 *  - the dragon renders behind the page content and follows the pointer. It
 *    intentionally does NOT affect page layout or interaction in any way: no
 *    element is moved, offset, or restyled, so clicking, hovering and text
 *    selection behave exactly as if the canvas were not there.
 *
 * Adaptations for this repo, all deliberate:
 *  - This is a page BACKGROUND, not a takeover. The canvas stays
 *    `fixed inset-0 pointer-events-none -z-10` and aria-hidden; there is no
 *    opaque #0a0a0a fill (only clearRect) so the page's own background shows
 *    through, and the canvas is never interactive.
 *  - Brand palette: purple (#895ef6 / #ae8eff) instead of the original orange.
 *  - Touch listeners are passive — the original preventDefault()s global
 *    touch events, which would break mobile scrolling on a content page.
 *  - The original's "SHAHNAB" footer markup is intentionally not copied.
 */
export default function DragonCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight

    const sizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      // setTransform (not scale) so repeated calls on resize do not
      // compound the DPR scale — the original's ctx.scale is buggy here.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    sizeCanvas()

    const numSegments = 120
    const segmentLength = 6
    const dragonStartX = width * 0.85
    const dragonStartY = height * 0.18

    const segments = Array.from({ length: numSegments }, (_, i) => ({
      x: dragonStartX - i * segmentLength * 0.7 + Math.sin(i * 0.09) * 80,
      y: dragonStartY + i * segmentLength * 0.55 + Math.cos(i * 0.09) * 40,
      angle: Math.PI + 0.4,
    }))

    let mouseX = dragonStartX
    let mouseY = dragonStartY
    let baseTargetX = dragonStartX
    let baseTargetY = dragonStartY
    let hasMouseInput = false
    let hasActiveTouch = false
    let autoAngle = 0

    const handleMouseMove = (e: MouseEvent) => {
      hasMouseInput = true
      baseTargetX = e.clientX
      baseTargetY = e.clientY
    }

    // Passive listeners on purpose: unlike the portfolio original (a
    // fullscreen takeover), this dragon shares the page with real
    // content, so touch events must never block scrolling.
    const handleTouchStart = (e: TouchEvent) => {
      hasActiveTouch = true
      baseTargetX = e.touches[0].clientX
      baseTargetY = e.touches[0].clientY
    }

    const handleTouchMove = (e: TouchEvent) => {
      hasActiveTouch = true
      baseTargetX = e.touches[0].clientX
      baseTargetY = e.touches[0].clientY
    }

    const handleTouchEnd = () => {
      hasActiveTouch = false
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: true })
    window.addEventListener('touchend', handleTouchEnd)

    let resizeTimeout: ReturnType<typeof setTimeout>
    const handleResize = () => {
      clearTimeout(resizeTimeout)
      resizeTimeout = setTimeout(() => {
        width = window.innerWidth
        height = window.innerHeight
        sizeCanvas()
      }, 200)
    }
    window.addEventListener('resize', handleResize)

    let time = 0
    let particles: {
      x: number
      y: number
      vx: number
      vy: number
      life: number
      maxLife: number
    }[] = []

    let smoothHeadAngle = segments[0].angle

    const drawDragon = () => {
      if (!hasActiveTouch && !hasMouseInput) {
        autoAngle += 0.008
        baseTargetX = width * 0.5 + Math.sin(autoAngle * 1.1) * width * 0.38
        baseTargetY = height * 0.5 + Math.sin(autoAngle * 0.7 + 1.0) * height * 0.3
      }

      mouseX += (baseTargetX - mouseX) * 0.12
      mouseY += (baseTargetY - mouseY) * 0.12

      segments[0] = { x: mouseX, y: mouseY, angle: smoothHeadAngle }
      for (let i = 1; i < numSegments; i++) {
        const dx = segments[i - 1].x - segments[i].x
        const dy = segments[i - 1].y - segments[i].y
        const angle = Math.atan2(dy, dx)
        segments[i] = {
          x: segments[i - 1].x - Math.cos(angle) * segmentLength,
          y: segments[i - 1].y - Math.sin(angle) * segmentLength,
          angle: angle,
        }
      }
      const rawHeadAngle = Math.atan2(
        segments[0].y - segments[1].y,
        segments[0].x - segments[1].x
      )
      let diff = rawHeadAngle - smoothHeadAngle
      if (diff > Math.PI) diff -= Math.PI * 2
      if (diff < -Math.PI) diff += Math.PI * 2
      smoothHeadAngle += diff * 0.18
      segments[0] = { x: mouseX, y: mouseY, angle: smoothHeadAngle }

      const bodyProfile = (t: number): number => {
        if (t < 0.04) return 14 + (t / 0.04) * 4
        if (t < 0.12) return 18 - ((t - 0.04) / 0.08) * 4
        if (t < 0.22) return 14 + ((t - 0.12) / 0.1) * 12
        if (t < 0.38) return 26 - ((t - 0.22) / 0.16) * 4
        if (t < 0.6) return 22 - ((t - 0.38) / 0.22) * 6
        if (t < 0.75) return 16 - ((t - 0.6) / 0.15) * 6
        return 10 * Math.pow(1 - (t - 0.75) / 0.25, 1.8)
      }

      const dorsalProfile = (t: number): number => {
        if (t < 0.08 || t > 0.85) return 0
        const core = Math.sin(((t - 0.08) / 0.77) * Math.PI)
        return core * 18 + 4
      }

      const ventralProfile = (t: number): number => {
        if (t < 0.1 || t > 0.8) return bodyProfile(t) * 0.85
        return bodyProfile(t) * 0.78
      }

      const leftPoints: { x: number; y: number }[] = []
      const rightPoints: { x: number; y: number }[] = []
      const centerPoints: { x: number; y: number }[] = []
      const dorsalPts: { x: number; y: number }[] = []

      const limbSegs = [
        { idx: Math.floor(numSegments * 0.2), side: 1, scale: 1.0 },
        { idx: Math.floor(numSegments * 0.2), side: -1, scale: 1.0 },
        { idx: Math.floor(numSegments * 0.55), side: 1, scale: 0.85 },
        { idx: Math.floor(numSegments * 0.55), side: -1, scale: 0.85 },
      ]

      for (let i = 0; i < numSegments; i++) {
        const seg = segments[i]
        const t = i / numSegments
        const bw = bodyProfile(t)
        const dh = dorsalProfile(t)
        const vw = ventralProfile(t)
        const nx = Math.cos(seg.angle - Math.PI / 2)
        const ny = Math.sin(seg.angle - Math.PI / 2)

        leftPoints.push({ x: seg.x + nx * bw, y: seg.y + ny * bw })
        rightPoints.push({ x: seg.x - nx * vw, y: seg.y - ny * vw })
        centerPoints.push({ x: seg.x, y: seg.y })
        dorsalPts.push({ x: seg.x + nx * (bw + dh), y: seg.y + ny * (bw + dh) })
      }

      ctx.save()
      ctx.shadowBlur = 18
      ctx.shadowColor = '#895ef6'
      ctx.globalCompositeOperation = 'screen'

      const strokePath = (fn: () => void, color: string, lw: number) => {
        ctx.beginPath()
        ctx.lineWidth = lw
        ctx.strokeStyle = color
        fn()
        ctx.stroke()
      }

      // 1. CROSS-SECTIONAL RINGS
      strokePath(() => {
        const ringStep = 3
        for (let i = 0; i < numSegments - ringStep; i += ringStep) {
          const t = i / numSegments
          const bw = bodyProfile(t)
          const vw = ventralProfile(t)
          const dh = dorsalProfile(t)
          const seg = segments[i]
          const nx = Math.cos(seg.angle - Math.PI / 2)
          const ny = Math.sin(seg.angle - Math.PI / 2)

          const d = { x: seg.x + nx * (bw + dh), y: seg.y + ny * (bw + dh) }
          const l = { x: seg.x + nx * bw, y: seg.y + ny * bw }
          const v = { x: seg.x - nx * vw, y: seg.y - ny * vw }

          ctx.moveTo(d.x, d.y)
          ctx.bezierCurveTo(
            l.x + Math.cos(seg.angle) * bw * 0.6,
            l.y + Math.sin(seg.angle) * bw * 0.6,
            v.x + Math.cos(seg.angle) * vw * 0.3,
            v.y + Math.sin(seg.angle) * vw * 0.3,
            v.x,
            v.y
          )
          ctx.bezierCurveTo(
            v.x - Math.cos(seg.angle) * vw * 0.3,
            v.y - Math.sin(seg.angle) * vw * 0.3,
            d.x - Math.cos(seg.angle) * bw * 0.4,
            d.y - Math.sin(seg.angle) * bw * 0.4,
            d.x,
            d.y
          )
        }
      }, 'rgba(137, 94, 246, 0.25)', 0.8)

      // 2. LONGITUDINAL WIRES
      strokePath(() => {
        ctx.moveTo(centerPoints[0].x, centerPoints[0].y)
        for (let i = 1; i < numSegments; i++) ctx.lineTo(centerPoints[i].x, centerPoints[i].y)

        ctx.moveTo(dorsalPts[0].x, dorsalPts[0].y)
        for (let i = 1; i < numSegments; i++) ctx.lineTo(dorsalPts[i].x, dorsalPts[i].y)

        ctx.moveTo(leftPoints[0].x, leftPoints[0].y)
        for (let i = 1; i < numSegments; i++) ctx.lineTo(leftPoints[i].x, leftPoints[i].y)

        ctx.moveTo(rightPoints[0].x, rightPoints[0].y)
        for (let i = 1; i < numSegments; i++) ctx.lineTo(rightPoints[i].x, rightPoints[i].y)

        ctx.moveTo(
          leftPoints[0].x * 0.5 + centerPoints[0].x * 0.5,
          leftPoints[0].y * 0.5 + centerPoints[0].y * 0.5
        )
        for (let i = 1; i < numSegments; i++)
          ctx.lineTo(
            leftPoints[i].x * 0.5 + dorsalPts[i].x * 0.5,
            leftPoints[i].y * 0.5 + dorsalPts[i].y * 0.5
          )
      }, 'rgba(137, 94, 246, 0.55)', 0.9)

      // 3. DIAGONAL BRACING
      strokePath(() => {
        const step = 6
        for (let i = 0; i < numSegments - step; i += step) {
          const s = step
          ctx.moveTo(leftPoints[i].x, leftPoints[i].y)
          ctx.lineTo(dorsalPts[i + s].x, dorsalPts[i + s].y)

          ctx.moveTo(dorsalPts[i].x, dorsalPts[i].y)
          ctx.lineTo(leftPoints[i + s].x, leftPoints[i + s].y)

          ctx.moveTo(leftPoints[i].x, leftPoints[i].y)
          ctx.lineTo(rightPoints[i + s].x, rightPoints[i + s].y)

          ctx.moveTo(rightPoints[i].x, rightPoints[i].y)
          ctx.lineTo(dorsalPts[i + s].x, dorsalPts[i + s].y)

          ctx.moveTo(centerPoints[(i + (s / 2)) | 0].x, centerPoints[(i + (s / 2)) | 0].y)
          ctx.lineTo(leftPoints[(i + (s / 2)) | 0].x, leftPoints[(i + (s / 2)) | 0].y)

          ctx.moveTo(centerPoints[(i + (s / 2)) | 0].x, centerPoints[(i + (s / 2)) | 0].y)
          ctx.lineTo(rightPoints[(i + (s / 2)) | 0].x, rightPoints[(i + (s / 2)) | 0].y)
        }
      }, 'rgba(137, 94, 246, 0.22)', 0.6)

      // 4. DORSAL FIN SPINES
      {
        const finStart = Math.floor(numSegments * 0.08)
        const finEnd = Math.floor(numSegments * 0.82)
        const finSpacing = 5

        type FinSpine = {
          base: { x: number; y: number }
          tip: { x: number; y: number }
          midCtrl: { x: number; y: number }
        }

        const spines: FinSpine[] = []
        for (let i = finStart; i < finEnd; i += finSpacing) {
          const t = i / numSegments
          const seg = segments[i]
          const bw = bodyProfile(t)
          const dh = dorsalProfile(t)
          if (dh < 1) continue

          const nx = Math.cos(seg.angle - Math.PI / 2)
          const ny = Math.sin(seg.angle - Math.PI / 2)

          const leanAngle = seg.angle - Math.PI / 2 - 0.45
          const spineLen = dh * 1.7 + 8

          const base = { x: seg.x + nx * bw, y: seg.y + ny * bw }
          const tip = {
            x: base.x + Math.cos(leanAngle) * spineLen,
            y: base.y + Math.sin(leanAngle) * spineLen,
          }
          const midCtrl = {
            x: base.x + Math.cos(leanAngle + 0.25) * spineLen * 0.5,
            y: base.y + Math.sin(leanAngle + 0.25) * spineLen * 0.5,
          }
          spines.push({ base, tip, midCtrl })
        }

        strokePath(() => {
          for (let s = 0; s < spines.length - 1; s++) {
            const a = spines[s]
            const b = spines[s + 1]
            ctx.moveTo(a.tip.x, a.tip.y)
            ctx.quadraticCurveTo(
              (a.tip.x + b.tip.x) / 2 + (a.midCtrl.x - a.base.x) * 0.3,
              (a.tip.y + b.tip.y) / 2 + (a.midCtrl.y - a.base.y) * 0.3,
              b.tip.x,
              b.tip.y
            )
            ctx.moveTo(a.tip.x, a.tip.y)
            ctx.lineTo(b.base.x, b.base.y)
            ctx.moveTo(b.tip.x, b.tip.y)
            ctx.lineTo(a.base.x, a.base.y)
          }
        }, 'rgba(137, 94, 246, 0.30)', 0.7)

        strokePath(() => {
          for (const sp of spines) {
            ctx.moveTo(sp.base.x, sp.base.y)
            ctx.quadraticCurveTo(sp.midCtrl.x, sp.midCtrl.y, sp.tip.x, sp.tip.y)
          }
        }, 'rgba(137, 94, 246, 0.85)', 1.3)
      }

      // 5. CLAWED LIMBS
      {
        const drawLimb = (segIdx: number, side: number, scale: number) => {
          const seg = segments[Math.min(segIdx, numSegments - 1)]
          const t = segIdx / numSegments
          const bw = bodyProfile(t)
          const nx = Math.cos(seg.angle - Math.PI / 2) * side
          const ny = Math.sin(seg.angle - Math.PI / 2) * side
          const fx = Math.cos(seg.angle)
          const fy = Math.sin(seg.angle)

          const shoulder = { x: seg.x + nx * bw, y: seg.y + ny * bw }

          const armLen = 28 * scale
          const foreLen = 22 * scale
          const pawLen = 12 * scale

          const downAngle = 0.9
          const elbow = {
            x: shoulder.x + nx * armLen * Math.cos(downAngle) - fy * armLen * Math.sin(downAngle) * 0.6,
            y: shoulder.y + ny * armLen * Math.cos(downAngle) + fx * armLen * Math.sin(downAngle) * 0.6,
          }
          const wrist = {
            x: elbow.x + nx * foreLen * 0.5 + fx * foreLen * 0.7,
            y: elbow.y + ny * foreLen * 0.5 + fy * foreLen * 0.7,
          }
          const claws = [-0.5, 0, 0.5].map((offset) => ({
            x: wrist.x + nx * pawLen * 0.4 + fx * pawLen * 0.85 + Math.cos(seg.angle + offset) * pawLen * 0.5,
            y: wrist.y + ny * pawLen * 0.4 + fy * pawLen * 0.85 + Math.sin(seg.angle + offset) * pawLen * 0.5,
          }))

          strokePath(() => {
            ctx.moveTo(shoulder.x, shoulder.y)
            ctx.lineTo(elbow.x, elbow.y)
            ctx.lineTo(wrist.x, wrist.y)
            for (const c of claws) {
              ctx.moveTo(wrist.x, wrist.y)
              ctx.lineTo(c.x, c.y)
            }
            ctx.moveTo(shoulder.x, shoulder.y)
            ctx.lineTo(wrist.x, wrist.y)
          }, 'rgba(137, 94, 246, 0.75)', 1.1)
        }

        for (const limb of limbSegs) drawLimb(limb.idx, limb.side, limb.scale)
      }

      // 6. OUTER SILHOUETTE
      strokePath(() => {
        ctx.moveTo(centerPoints[numSegments - 1].x, centerPoints[numSegments - 1].y)
        for (let i = numSegments - 1; i >= 0; i--) ctx.lineTo(leftPoints[i].x, leftPoints[i].y)

        const hx = segments[0].x
        const hy = segments[0].y
        const ha = segments[0].angle
        const hp = (f: number, l: number) => {
          const nx = Math.cos(ha - Math.PI / 2)
          const ny = Math.sin(ha - Math.PI / 2)
          return {
            x: hx + Math.cos(ha) * f + nx * l,
            y: hy + Math.sin(ha) * f + ny * l,
          }
        }
        const HS = 1.5
        const headPts = [
          hp(0, 14 * HS),
          hp(-6 * HS, 22 * HS),
          hp(-14 * HS, 34 * HS),
          hp(-4 * HS, 18 * HS),
          hp(-20 * HS, 28 * HS),
          hp(4 * HS, 20 * HS),
          hp(14 * HS, 24 * HS),
          hp(22 * HS, 16 * HS),
          hp(36 * HS, 12 * HS),
          hp(52 * HS, 6 * HS),
          hp(56 * HS, 2 * HS),
          hp(44 * HS, -1 * HS),
          hp(28 * HS, -3 * HS),
          hp(50 * HS, -8 * HS),
          hp(36 * HS, -14 * HS),
          hp(14 * HS, -18 * HS),
          hp(-4 * HS, -20 * HS),
          hp(-16 * HS, -24 * HS),
          hp(0, -12 * HS),
        ]
        for (const p of headPts) ctx.lineTo(p.x, p.y)
        for (let i = 0; i < numSegments; i++) ctx.lineTo(rightPoints[i].x, rightPoints[i].y)
        ctx.lineTo(centerPoints[numSegments - 1].x, centerPoints[numSegments - 1].y)
      }, 'rgba(137, 94, 246, 0.95)', 1.4)

      // 7. HEAD INTERIOR WIREFRAME
      {
        const hx = segments[0].x
        const hy = segments[0].y
        const ha = segments[0].angle
        const HS = 1.5
        const hp = (f: number, l: number) => ({
          x: hx + Math.cos(ha) * f + Math.cos(ha - Math.PI / 2) * l,
          y: hy + Math.sin(ha) * f + Math.sin(ha - Math.PI / 2) * l,
        })

        const pts = {
          skullTopBack: hp(-6 * HS, 22 * HS),
          skullTopFront: hp(14 * HS, 24 * HS),
          orbitRim: hp(20 * HS, 14 * HS),
          orbitBottom: hp(20 * HS, 2 * HS),
          nasalBridge: hp(22 * HS, 16 * HS),
          snoutTop: hp(36 * HS, 12 * HS),
          premaxilla: hp(52 * HS, 6 * HS),
          upperLip: hp(52 * HS, 2 * HS),
          lowerJawFront: hp(50 * HS, -8 * HS),
          lowerJawMid: hp(36 * HS, -14 * HS),
          jawHinge: hp(14 * HS, -18 * HS),
          cheek: hp(-4 * HS, -20 * HS),
          occiput: hp(-16 * HS, -24 * HS),
          neckBack: hp(0, -12 * HS),
          neckFront: hp(0, 14 * HS),
          mainHornBase: hp(-6 * HS, 22 * HS),
          mainHornTip: hp(-14 * HS, 34 * HS),
          secHornBase: hp(-4 * HS, 18 * HS),
          secHornTip: hp(-20 * HS, 28 * HS),
          zygArch: hp(10 * HS, -8 * HS),
          palate: hp(30 * HS, 4 * HS),
          chin: hp(30 * HS, -12 * HS),
        }

        strokePath(() => {
          ctx.moveTo(pts.skullTopBack.x, pts.skullTopBack.y)
          ctx.lineTo(pts.orbitRim.x, pts.orbitRim.y)
          ctx.moveTo(pts.skullTopFront.x, pts.skullTopFront.y)
          ctx.lineTo(pts.orbitBottom.x, pts.orbitBottom.y)
          ctx.moveTo(pts.skullTopFront.x, pts.skullTopFront.y)
          ctx.lineTo(pts.jawHinge.x, pts.jawHinge.y)
          ctx.moveTo(pts.orbitRim.x, pts.orbitRim.y)
          ctx.lineTo(pts.zygArch.x, pts.zygArch.y)
          ctx.lineTo(pts.jawHinge.x, pts.jawHinge.y)
          ctx.moveTo(pts.nasalBridge.x, pts.nasalBridge.y)
          ctx.lineTo(pts.premaxilla.x, pts.premaxilla.y)
          ctx.moveTo(pts.orbitBottom.x, pts.orbitBottom.y)
          ctx.lineTo(pts.upperLip.x, pts.upperLip.y)
          ctx.moveTo(pts.lowerJawFront.x, pts.lowerJawFront.y)
          ctx.lineTo(pts.jawHinge.x, pts.jawHinge.y)
          ctx.moveTo(pts.lowerJawMid.x, pts.lowerJawMid.y)
          ctx.lineTo(pts.chin.x, pts.chin.y)
          ctx.moveTo(pts.palate.x, pts.palate.y)
          ctx.lineTo(pts.upperLip.x, pts.upperLip.y)
          ctx.moveTo(pts.palate.x, pts.palate.y)
          ctx.lineTo(pts.orbitBottom.x, pts.orbitBottom.y)
          ctx.moveTo(pts.occiput.x, pts.occiput.y)
          ctx.lineTo(pts.jawHinge.x, pts.jawHinge.y)
          ctx.moveTo(pts.occiput.x, pts.occiput.y)
          ctx.lineTo(pts.neckBack.x, pts.neckBack.y)
          ctx.moveTo(pts.neckFront.x, pts.neckFront.y)
          ctx.lineTo(pts.skullTopBack.x, pts.skullTopBack.y)
        }, 'rgba(137, 94, 246, 0.50)', 0.8)

        strokePath(() => {
          ctx.moveTo(pts.mainHornBase.x, pts.mainHornBase.y)
          ctx.lineTo(pts.mainHornTip.x, pts.mainHornTip.y)
          ctx.moveTo(pts.secHornBase.x, pts.secHornBase.y)
          ctx.lineTo(pts.secHornTip.x, pts.secHornTip.y)
          ctx.moveTo(pts.mainHornBase.x, pts.mainHornBase.y)
          ctx.lineTo(pts.secHornTip.x, pts.secHornTip.y)
          ctx.moveTo(pts.occiput.x, pts.occiput.y)
          ctx.lineTo(pts.skullTopBack.x, pts.skullTopBack.y)
        }, 'rgba(137, 94, 246, 0.85)', 1.2)

        strokePath(() => {
          const teethCount = 6
          for (let t = 0; t < teethCount; t++) {
            const frac = (t + 0.5) / teethCount
            const tf = frac * 40 * HS
            const toothTop = hp(14 * HS + tf, 1 * HS)
            const toothBot = hp(14 * HS + tf, -6 * HS)
            ctx.moveTo(toothTop.x, toothTop.y)
            ctx.lineTo(hp(14 * HS + tf, -2 * HS).x, hp(14 * HS + tf, -2 * HS).y)
            ctx.moveTo(toothBot.x, toothBot.y)
            ctx.lineTo(hp(14 * HS + tf, -4 * HS).x, hp(14 * HS + tf, -4 * HS).y)
          }
        }, 'rgba(137, 94, 246, 0.70)', 0.9)

        const eyeCenter = hp(18 * HS, 10 * HS)
        const eyeR = 5 * HS
        strokePath(() => {
          ctx.arc(eyeCenter.x, eyeCenter.y, eyeR, 0, Math.PI * 2)
          ctx.moveTo(hp(12 * HS, 18 * HS).x, hp(12 * HS, 18 * HS).y)
          ctx.lineTo(hp(26 * HS, 14 * HS).x, hp(26 * HS, 14 * HS).y)
          ctx.moveTo(hp(14 * HS, 4 * HS).x, hp(14 * HS, 4 * HS).y)
          ctx.lineTo(hp(26 * HS, 6 * HS).x, hp(26 * HS, 6 * HS).y)
        }, 'rgba(137, 94, 246, 0.65)', 0.8)

        ctx.beginPath()
        ctx.arc(eyeCenter.x, eyeCenter.y, 2.5, 0, Math.PI * 2)
        ctx.fillStyle = '#ffffff'
        ctx.shadowBlur = 20
        ctx.shadowColor = '#ffffff'
        ctx.fill()

        ctx.beginPath()
        ctx.ellipse(eyeCenter.x, eyeCenter.y, 1.0, 2.5, ha, 0, Math.PI * 2)
        ctx.fillStyle = '#000'
        ctx.shadowBlur = 0
        ctx.fill()

        ctx.shadowBlur = 18
        ctx.shadowColor = '#895ef6'
      }

      // 8. WHISKERS
      {
        const hx = segments[0].x
        const hy = segments[0].y
        const ha = segments[0].angle
        const HS = 1.5
        const hp = (f: number, l: number) => ({
          x: hx + Math.cos(ha) * f + Math.cos(ha - Math.PI / 2) * l,
          y: hy + Math.sin(ha) * f + Math.sin(ha - Math.PI / 2) * l,
        })

        const wSway = Math.sin(time * 0.04) * 0.25
        const wBase1 = hp(40 * HS, 5 * HS)
        const wBase2 = hp(40 * HS, -5 * HS)
        const wScale = Math.min(1, width / 1100)

        strokePath(() => {
          ctx.moveTo(wBase1.x, wBase1.y)
          ctx.bezierCurveTo(
            hx + Math.cos(ha + 1.2 + wSway) * 90 * wScale,
            hy + Math.sin(ha + 1.2 + wSway) * 90 * wScale,
            hx + Math.cos(ha + 2.0 + wSway) * 160 * wScale,
            hy + Math.sin(ha + 2.0 + wSway) * 160 * wScale,
            hx + Math.cos(ha + 2.6 + wSway) * 220 * wScale,
            hy + Math.sin(ha + 2.6 + wSway) * 220 * wScale
          )
          ctx.moveTo(wBase1.x, wBase1.y)
          ctx.bezierCurveTo(
            hx + Math.cos(ha + 0.9 + wSway) * 60 * wScale,
            hy + Math.sin(ha + 0.9 + wSway) * 60 * wScale,
            hx + Math.cos(ha + 1.5 + wSway) * 110 * wScale,
            hy + Math.sin(ha + 1.5 + wSway) * 110 * wScale,
            hx + Math.cos(ha + 2.0 + wSway) * 160 * wScale,
            hy + Math.sin(ha + 2.0 + wSway) * 160 * wScale
          )
          ctx.moveTo(wBase2.x, wBase2.y)
          ctx.bezierCurveTo(
            hx + Math.cos(ha - 1.2 - wSway) * 90 * wScale,
            hy + Math.sin(ha - 1.2 - wSway) * 90 * wScale,
            hx + Math.cos(ha - 2.0 - wSway) * 160 * wScale,
            hy + Math.sin(ha - 2.0 - wSway) * 160 * wScale,
            hx + Math.cos(ha - 2.6 - wSway) * 220 * wScale,
            hy + Math.sin(ha - 2.6 - wSway) * 220 * wScale
          )
          ctx.moveTo(wBase2.x, wBase2.y)
          ctx.bezierCurveTo(
            hx + Math.cos(ha - 0.9 - wSway) * 60 * wScale,
            hy + Math.sin(ha - 0.9 - wSway) * 60 * wScale,
            hx + Math.cos(ha - 1.5 - wSway) * 110 * wScale,
            hy + Math.sin(ha - 1.5 - wSway) * 110 * wScale,
            hx + Math.cos(ha - 2.0 - wSway) * 160 * wScale,
            hy + Math.sin(ha - 2.0 - wSway) * 160 * wScale
          )
        }, 'rgba(137, 94, 246, 0.75)', 1.0)
      }

      // 9. TAIL FIN
      {
        const finSegs = 12
        const tailStart = numSegments - finSegs
        const finTip = centerPoints[numSegments - 1]

        strokePath(() => {
          for (let i = tailStart; i < numSegments - 1; i++) {
            const t = (i - tailStart) / finSegs
            const seg = segments[i]
            const nx = Math.cos(seg.angle - Math.PI / 2)
            const ny = Math.sin(seg.angle - Math.PI / 2)
            const finH = (1 - t) * 20
            const finPt = {
              x: seg.x + nx * (bodyProfile(i / numSegments) + finH),
              y: seg.y + ny * (bodyProfile(i / numSegments) + finH),
            }
            ctx.moveTo(finPt.x, finPt.y)
            ctx.lineTo(finTip.x, finTip.y)
            ctx.moveTo(finPt.x, finPt.y)
            ctx.lineTo(dorsalPts[i].x, dorsalPts[i].y)
          }
        }, 'rgba(137, 94, 246, 0.55)', 0.8)
      }

      // 10. PARTICLES
      if (Math.random() < (width < 768 ? 0.2 : 0.4)) {
        const tailSeg = segments[numSegments - 1]
        const maxLife = 80 + Math.random() * 60
        particles.push({
          x: tailSeg.x + (Math.random() - 0.5) * 8,
          y: tailSeg.y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          life: maxLife,
          maxLife,
        })
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.x += p.vx
        p.y += p.vy
        p.life--
        if (p.life <= 0) {
          particles.splice(i, 1)
          continue
        }
        const alpha = p.life / p.maxLife
        ctx.beginPath()
        ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(137, 94, 246, ${alpha * 0.55})`
        ctx.shadowBlur = 6
        ctx.shadowColor = '#895ef6'
        ctx.fill()
      }

      ctx.globalCompositeOperation = 'source-over'
      ctx.restore()
    }

    let animationFrameId: number
    const loop = () => {
      // No opaque fill: clearRect keeps the canvas transparent so the page's
      // own background and content show through this layer.
      ctx.clearRect(0, 0, width, height)

      time += 1
      drawDragon()

      animationFrameId = requestAnimationFrame(loop)
    }

    loop()

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
      window.removeEventListener('resize', handleResize)
      clearTimeout(resizeTimeout)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed top-0 left-0 w-full h-full pointer-events-none -z-10"
    />
  )
}
