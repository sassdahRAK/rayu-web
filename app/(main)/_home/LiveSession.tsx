'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { cost, fmt, pickAgentRoles, type HomeModel } from './data'

export default function LiveSession({ models }: { models: HomeModel[] }) {
  const { main, subagent } = pickAgentRoles(models)
  const [workerId, setWorkerId] = useState(subagent.id)
  const worker = models.find((model) => model.id === workerId) ?? subagent
  const plannerOnly = cost(main, 280_000, 38_000)
  const swarm = cost(main, 60_000, 8_000) + cost(worker, 220_000, 30_000)
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const player = video.current
    if (!player) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const applyPreference = () => {
      if (preference.matches) player.pause()
      else void player.play().catch(() => setPlaying(false))
    }
    applyPreference()
    preference.addEventListener('change', applyPreference)
    return () => preference.removeEventListener('change', applyPreference)
  }, [])

  const togglePlayback = () => {
    const player = video.current
    if (!player) return
    if (player.paused) void player.play().catch(() => setPlaying(false))
    else player.pause()
  }

  return (
    <div className="c">
      <div className="session-workbench" id="walkthrough">
        <figure className="session-film">
          <figcaption>
            <span>One plan, three workers</span>
            <button className="film-control" type="button" onClick={togglePlayback}
              aria-label={playing ? 'Pause walkthrough' : 'Play walkthrough'}>
              {playing ? <Pause size={14} /> : <Play size={14} />}
              {playing ? 'Pause' : 'Play'}
            </button>
          </figcaption>
          <video ref={video} muted loop playsInline preload="none" aria-label="One planner assigns middleware, routes and tests to three workers. Their edits come together in one patch for review."
            src="/media/swarm-walkthrough.mp4" poster="/media/swarm-walkthrough.webp"
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
        </figure>
        <section className="session-console" aria-label="Compare worker model costs for the walkthrough">
          <h2>Compare session costs</h2>
          <label htmlFor="hero-worker">Worker model
            <select id="hero-worker" value={worker.id} onChange={(event) => setWorkerId(event.target.value)}>
              {models.map((model) => <option key={model.id} value={model.id}>{model.name}</option>)}
            </select>
          </label>
          <p aria-live="polite">With this worker <strong>{fmt(swarm)} credits</strong></p>
          <p>Planner only <strong>{fmt(plannerOnly)} credits</strong></p>
        </section>
      </div>
    </div>
  )
}
