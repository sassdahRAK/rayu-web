'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Pause, Play } from 'lucide-react'
import { cost, fmt, pickAgentRoles, type HomeModel } from './data'
import { useRelayLang } from '../components/relayLang'

/**
 * The relay explainer's second half: a live-computed cost comparison for the
 * walkthrough's token split, plus the existing walkthrough video folded behind
 * a "Watch the full walkthrough" disclosure. Nothing plays on its own.
 */
export default function LiveSession({ models }: { models: HomeModel[] }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const { main, subagent } = pickAgentRoles(models)
  const [workerId, setWorkerId] = useState(subagent.id)
  const worker = models.find((model) => model.id === workerId) ?? subagent
  const plannerOnly = cost(main, 280_000, 38_000)
  const swarm = cost(main, 60_000, 8_000) + cost(worker, 220_000, 30_000)
  const scale = Math.max(swarm, plannerOnly, 1)

  const video = useRef<HTMLVideoElement>(null)
  const fold = useRef<HTMLDetailsElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const player = video.current
    if (!player) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pauseIfReduced = () => {
      if (preference.matches) player.pause()
    }
    pauseIfReduced()
    preference.addEventListener('change', pauseIfReduced)
    return () => preference.removeEventListener('change', pauseIfReduced)
  }, [])

  const togglePlayback = () => {
    const player = video.current
    if (!player) return
    if (player.paused) void player.play().catch(() => setPlaying(false))
    else player.pause()
  }

  const onFoldToggle = () => {
    if (!fold.current?.open) video.current?.pause()
  }

  const cheapest = swarm <= plannerOnly
  const workerCount =
    worker.id === subagent.id && subagent.id !== main.id
      ? km
        ? 'worker បីនាក់'
        : 'three workers'
      : km
        ? 'worker'
        : 'workers'

  return (
    <div className="live">
      <section
        className="cost"
        aria-label={km ? 'ប្រៀបធៀបតម្លៃម៉ូដែល worker សម្រាប់ការបង្ហាញ' : 'Compare worker model costs for the walkthrough'}
      >
        <span className="kicker">{km ? 'ការដំណើរការឧទាហរណ៍' : 'Illustrative run'}</span>
        <h3 className="cost-title">{km ? 'ការដំណើរការ relay មានតម្លៃប៉ុន្មាន' : 'What a relay run costs'}</h3>
        <p className="cost-sub">
          {km
            ? 'អ្នករៀបចំផែនការអានម្តង ហើយ worker ធ្វើការកែសម្រួល។ ប្តូរម៉ូដែល worker ដើម្បីប្រៀបធៀបតាមអត្រាពីកាតាឡុកផ្ទាល់។'
            : 'The planner reads once and workers do the edits. Swap the worker model to compare on live catalog rates.'}
        </p>

        <label className="cost-field" htmlFor="hero-worker">
          <span>{km ? 'ម៉ូដែល worker' : 'Worker model'}</span>
          <span className="cost-select">
            <select id="hero-worker" value={worker.id} onChange={(event) => setWorkerId(event.target.value)}>
              {models.map((model) => (
                <option key={model.id} value={model.id}>{model.name}</option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </span>
        </label>

        <div className="cost-rows">
          <div className="cost-row">
            <div className="cost-row-top">
              <span>{km ? 'អ្នករៀបចំផែនការ' : 'Planner'} + {workerCount}</span>
              <b>{fmt(swarm)} <small>{km ? 'ឥណទាន' : 'credits'}</small></b>
            </div>
            <div className="cost-track"><i style={{ width: `${(swarm / scale) * 100}%` }} /></div>
          </div>
          <div className="cost-row">
            <div className="cost-row-top">
              <span>{km ? 'តែអ្នករៀបចំផែនការ' : 'Planner only'}</span>
              <b>{fmt(plannerOnly)} <small>{km ? 'ឥណទាន' : 'credits'}</small></b>
            </div>
            <div className="cost-track"><i style={{ width: `${(plannerOnly / scale) * 100}%` }} /></div>
          </div>
        </div>

        <p className="cost-delta" aria-live="polite">
          {cheapest ? (
            km ? (
              <>Worker សន្សំបាន <b>{fmt(plannerOnly - swarm)} ឥណទាន</b> ក្នុងការដំណើរការនេះជាមួយ {worker.name}។</>
            ) : (
              <>Workers save <b>{fmt(plannerOnly - swarm)} credits</b> on this run with {worker.name}.</>
            )
          ) : (
            km ? (
              <>ជាមួយ {worker.name} worker បន្ថែម <b>{fmt(swarm - plannerOnly)} ឥណទាន</b> ក្នុងការដំណើរការនេះ។</>
            ) : (
              <>With {worker.name}, workers add <b>{fmt(swarm - plannerOnly)} credits</b> to this run.</>
            )
          )}
        </p>
        <p className="cost-note">
          {km
            ? 'គណនាពីអត្រាកាតាឡុកផ្ទាល់សម្រាប់ការបែងចែក token ខាងលើ។ មិនរាប់បញ្ចូលការបញ្ចុះតម្លៃ cache ទេ។'
            : 'Computed from the live catalog rates for the token split shown; cache discounts are not included.'}
        </p>
      </section>

      <details className="film" ref={fold} onToggle={onFoldToggle}>
        <summary>
          <span className="film-play" aria-hidden="true"><Play size={15} /></span>
          <span className="film-sum">
            <b>{km ? 'មើលការបង្ហាញពេញលេញ' : 'Watch the full walkthrough'}</b>
            <small>
              {km
                ? 'អ្នករៀបចំផែនការម្នាក់ចាត់ការងារឲ្យ worker បីនាក់'
                : 'One planner assigns work to three workers'}
            </small>
          </span>
          <ChevronDown className="film-chev" size={16} aria-hidden="true" />
        </summary>
        <figure className="film-body">
          <div className="film-bar">
            <span>{km ? 'ផែនការមួយ worker បីនាក់' : 'One plan, three workers'}</span>
            <button
              className="film-control"
              type="button"
              onClick={togglePlayback}
              aria-label={
                playing
                  ? km
                    ? 'ផ្អាកការបង្ហាញ'
                    : 'Pause walkthrough'
                  : km
                    ? 'ចាក់ការបង្ហាញ'
                    : 'Play walkthrough'
              }
            >
              {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
              {playing ? (km ? 'ផ្អាក' : 'Pause') : km ? 'ចាក់' : 'Play'}
            </button>
          </div>
          <video
            ref={video}
            muted
            loop
            playsInline
            preload="none"
            aria-label={
              km
                ? 'អ្នករៀបចំផែនការម្នាក់ចាត់ middleware route និងតេស្តឲ្យ worker បីនាក់។ ការកែសម្រួលរបស់ពួកគេប្រមូលគ្នាជា patch មួយសម្រាប់ពិនិត្យ។'
                : 'One planner assigns middleware, routes and tests to three workers. Their edits come together in one patch for review.'
            }
            src="/media/swarm-walkthrough.mp4"
            poster="/media/swarm-walkthrough.webp"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
        </figure>
      </details>
    </div>
  )
}
