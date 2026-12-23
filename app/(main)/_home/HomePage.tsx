'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Glyph from './Glyph'
import LiveSession from './LiveSession'
import HeroInstall from './HeroInstall'
import BrandMark from '../components/BrandMark'
import ModelApiExample from '../components/ModelApiExample'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import {
  arrangeModels,
  cost,
  ctxLabel,
  fmt,
  MODEL_FILTER_LABELS,
  MODEL_SORT_LABELS,
  pickAgentRoles,
  priceLabel,
  type HomeData,
  type HomeModel,
  type ModelFilter,
  type ModelSort,
} from './data'
import './home.css'

const INSTALL_CMD = 'curl -fsSL https://rayucode.com/install | bash'

const SIZES = [
  { label: 'Small fix', i: 40_000, o: 4_000 },
  { label: 'New feature', i: 300_000, o: 30_000 },
  { label: 'Big refactor', i: 1_200_000, o: 120_000 },
]

type Task = [state: 'done' | 'run' | 'rev' | 'plan' | 'grep', title: string, model: string]
const TASK_STATE = {
  done: ['p-done', 'Done'], run: ['p-read', 'Running'], rev: ['p-edit', 'Review'], plan: ['p-think', 'Planning'], grep: ['p-grep', 'Searching'],
} as const

/** Board rows name real models from the live catalog, so they follow admin changes. */
function boardRows(models: HomeModel[]): Task[][] {
  const { main, subagent } = pickAgentRoles(models)
  const mid = models.find((m) => m.id !== main.id && m.id !== subagent.id) ?? subagent
  const cr = (m: HomeModel, i: number, o: number) => {
    const c = cost(m, i, o)
    return `${m.name} · ${fmt(c === 0 ? 0 : Math.max(1, c))} cr`
  }
  return [
    [['done', 'Fix token refresh', cr(subagent, 20_000, 3_000)], ['run', 'Add rate limiter', main.name], ['rev', 'Refactor billing query', cr(mid, 15_000, 3_000)], ['done', 'Upgrade worker', cr(subagent, 28_000, 4_000)], ['grep', 'Find dead exports', mid.name]],
    [['plan', 'Migrate auth to sessions', main.name], ['done', 'Retry webhooks', cr(subagent, 20_000, 3_000)], ['rev', 'Tune cache headers', cr(main, 20_000, 4_000)], ['done', 'Rename user fields', cr(subagent, 10_000, 2_000)]],
    [['run', 'Write e2e for checkout', subagent.name], ['done', 'Split utils module', cr(mid, 14_000, 2_000)], ['grep', 'Trace slow query', mid.name], ['rev', 'Audit log export', cr(main, 48_000, 8_000)], ['done', 'Bump Next.js', cr(subagent, 18_000, 3_000)]],
    [['done', 'Fix KHQR callback', cr(mid, 24_000, 4_000)], ['plan', 'Design plan limits', main.name], ['done', 'Typecheck admin pages', cr(subagent, 12_000, 2_000)], ['run', 'Sandbox resume fix', mid.name]],
  ]
}

export default function HomePage({ data }: { data: HomeData }) {
  const { models, plans, addonDescription, testimonials, version, usingDefaults } = data
  const root = useRef<HTMLDivElement>(null)

  /* circuit steps: spine fills with scroll */

  const stepsRef = useRef<HTMLDivElement>(null)
  const [fill, setFill] = useState(0)
  const [lit, setLit] = useState<boolean[]>([false, false, false, false])
  useEffect(() => {
    const onScroll = () => {
      const s = stepsRef.current
      if (!s) return
      const r = s.getBoundingClientRect()
      const mid = window.innerHeight * 0.55
      setFill(Math.min(1, Math.max(0, (mid - r.top) / r.height)))
      setLit([...s.querySelectorAll('.node')].map((n) => n.getBoundingClientRect().top < mid))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /* price race */
  const [size, setSize] = useState(0)
  const [raced, setRaced] = useState(false)
  const raceRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = raceRef.current
    if (!el) return
    // A low threshold because this element is as tall as the catalog: a
    // ratio-based threshold can never be met once the list outgrows the
    // viewport, and the bars would stay at zero width.
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setRaced(true); io.disconnect() } }, { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const job = SIZES[size]

  /* filters + sort: default is the API's own order (sortOrder ASC, id ASC) */
  const [filters, setFilters] = useState<ModelFilter[]>([])
  const [sort, setSort] = useState<ModelSort>('catalog')
  const toggleFilter = (filter: ModelFilter) =>
    setFilters((current) => (current.includes(filter) ? current.filter((f) => f !== filter) : [...current, filter]))

  // EVERY hosted model that passes the capability chips. With no chips and the
  // default sort this is exactly the API's order, so the section, `/models` and
  // `GET /api/models` agree; sorting by credits prices the job the visitor has
  // selected rather than an abstract 1-token request.
  const lanes = arrangeModels(models, filters, sort, job)
  const vals = lanes.map((m) => cost(m, job.i, job.o))
  const max = Math.max(...vals)
  const min = Math.min(...vals)
  // One "best" lane, not every free model: several models tie at 0 credits, and
  // highlighting all of them turns the card into a wall of green.
  const bestIndex = vals.indexOf(min)
  const [openModel, setOpenModel] = useState<string | null>(null)

  /* ways to work: tabs auto-advance, pause on hover */
  const [tab, setTab] = useState(0)
  const [paused, setPaused] = useState(false)
  const [tabStarted, setTabStarted] = useState(false)
  const ucRef = useRef<HTMLDivElement>(null)
  const DUR = 7000
  useEffect(() => {
    const el = ucRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setTabStarted(true); io.disconnect() } }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!tabStarted || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setTab((x) => (x + 1) % 3), DUR)
    return () => clearTimeout(t)
  }, [tab, paused, tabStarted])

  const { main, subagent } = pickAgentRoles(models)
  const rows = boardRows(models)
  const ringNames = models.slice(0, 9).map((m) => m.name)
  const paid = plans.filter((p) => p.priceCents > 0)
  const paidBase = paid.filter((p) => !p.isAddon)
  const featured =
    paid.find((p) => p.isFeatured)?.code ??
    paidBase.find((p) => p.code === 'pro')?.code ??
    paidBase[1]?.code ??
    paidBase[0]?.code ??
    paid[0]?.code
  const cheapestPaid = paid.length ? Math.min(...paid.map((p) => p.priceCents)) : null
  const hasAddonPlans = plans.some((p) => p.isAddon)
  const tierCols =
    plans.length <= 5 ? Math.max(1, plans.length) : plans.length === 6 ? 3 : plans.length <= 8 ? 4 : 5

  return (
    <div className="rh" ref={root}>
      {/* hero */}
      <header className="hero">
        <div className="discovery">
          {cheapestPaid !== null && <a className="discovery-strip" href="#pricing">Explore Rayu plans from {priceLabel(cheapestPaid)} a month <span aria-hidden="true">↗</span></a>}
          <div className="discovery-stage">
            <div className="discovery-art" aria-hidden="true" />
            <div className="c">
              <div className="hero-copy">
                <h1 className="d-mega hook">One model plans.<br /><span className="hero-line">A swarm <em className="s">builds.</em></span></h1>
                <p className="lead">Choose a planner. Find your workers. Build in your terminal, desktop app, or VS Code.</p>
                <HeroInstall />
              </div>
            </div>
          </div>
        </div>
        <nav className="c discovery-links" aria-label="Explore Rayu Code">
          <Link href="/download">Install Rayu <span aria-hidden="true">↗</span></Link>
          <a href="#walkthrough">Watch the swarm <span aria-hidden="true">↓</span></a>
          <a href="#models" onClick={() => setFilters([])}>Compare model prices <span aria-hidden="true">↓</span></a>
          <Link href="/docs">Read the docs <span aria-hidden="true">↗</span></Link>
        </nav>
        <LiveSession models={models} />

        <div className="board-wrap" aria-hidden="true">
          <div className="board">
            {rows.map((r, k) => (
              <div className="brow" key={k}>
                {[0, 1, 2, 3].flatMap((rep) => r.map(([s, t, m], j) => (
                  <div className="task" key={`${rep}-${j}`}>
                    <span className={`pill ${TASK_STATE[s][0]}`}>{TASK_STATE[s][1]}</span>{t}<span className="m">{m}</span><span className="k">⋮</span>
                  </div>
                )))}
              </div>
            ))}
          </div>
        </div>
        <div className="board-cap"><span className="live" />Every job runs on the model you assign, from one balance</div>
      </header>

      {/* price race */}
      <section className="sec" id="models" tabIndex={-1}>
        <div className="c">
          <div className="sec-head rv">
            <span className="label"><Glyph />Model prices</span>
            <h2 className="d-lg">Same job. <em className="s">Different</em> prices.</h2>
            <p className="lead">Pick the size of the job and see what each hosted model would charge before you run it.</p>
          </div>
          <div className="race rv" ref={raceRef}>
            <div className="race-top">
              <div className="hseg" role="group" aria-label="Job size">
                {SIZES.map((s, k) => (
                  <button key={s.label} type="button" aria-pressed={k === size} onClick={() => setSize(k)}>{s.label}</button>
                ))}
              </div>
              <span className="race-meta">{lanes.length} models · {fmt(job.i / 1000)}k tokens in · {fmt(job.o / 1000)}k out</span>
            </div>

            <div className="race-tools">
              <div className="chips" role="group" aria-label="Filter by capability">
                {(Object.keys(MODEL_FILTER_LABELS) as ModelFilter[]).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    aria-pressed={filters.includes(filter)}
                    onClick={() => toggleFilter(filter)}
                  >
                    {MODEL_FILTER_LABELS[filter]}
                  </button>
                ))}
                {filters.length > 0 && (
                  <button type="button" className="clear" onClick={() => setFilters([])}>Clear</button>
                )}
              </div>
              <label className="sort">
                <span>Sort</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as ModelSort)} aria-label="Sort models">
                  {(Object.keys(MODEL_SORT_LABELS) as ModelSort[]).map((value) => (
                    <option key={value} value={value}>{MODEL_SORT_LABELS[value]}</option>
                  ))}
                </select>
              </label>
            </div>

            {lanes.length === 0 ? (
              <p className="race-empty">
                No hosted model matches these filters.{' '}
                <button type="button" className="lane-api" onClick={() => setFilters([])}>Show all models</button>
              </p>
            ) : (
            <div className="lanes">
              {lanes.map((m, k) => (
                <Fragment key={m.id}>
                  <div className={`lane${k === bestIndex ? ' best' : ''}`}>
                    <span className="nm">
                      <span className="nm-row">
                        <BrandMark of={m.id} />
                        {m.name}
                        <ModelDiscountBadge discountPercent={m.discountPercent} variant="site" />
                      </span>
                      <small>{[ctxLabel(m.ctx), `${fmt(m.inp)} · ${fmt(m.out)} per 1M`].filter(Boolean).join(' · ')}</small>
                      <button type="button" className="lane-api" aria-expanded={openModel === m.id} aria-controls={`home-api-${k}`} onClick={() => setOpenModel(openModel === m.id ? null : m.id)}>{openModel === m.id ? 'Hide API example' : 'API example'}</button>
                    </span>
                    <span className="track"><i style={{ width: raced ? `${max > 0 ? Math.max(2.5, (vals[k] / max) * 100) : 2.5}%` : 0 }} /></span>
                    <span className="cr"><b>{fmt(vals[k])}</b><small>credits</small></span>
                  </div>
                  {openModel === m.id && (
                    <div className="lane-ex" id={`home-api-${k}`}>
                      <ModelApiExample modelId={m.id} />
                    </div>
                  )}
                </Fragment>
              ))}
            </div>
            )}
            <div className="race-note">
              <span className="small">{usingDefaults ? 'Default rates shown; the live catalog is unavailable right now.' : 'Live catalog rates.'} Before cache discounts; cache reads cost about a tenth of input.</span>
              <Link className="hbtn hbtn-text" href="/models">All models and rates →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* circuit steps */}
      <section className="sec" id="how">
        <div className="c">
          <div className="sec-head center rv">
            <span className="label"><Glyph kind="cross" />How it works</span>
            <h2 className="d-lg">From install to merged fix<br />in <em className="s">four</em> steps.</h2>
          </div>
          <div className="steps" ref={stepsRef}>
            <svg className="traces" viewBox="0 0 1320 1600" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
              <path d="M60 0V300l40 40V700" /><path d="M110 0V180l-30 30V520l40 40V1100" /><path d="M1260 0V260l-40 40V820" /><path d="M1210 120V400l30 30V1300" />
              <path d="M60 900V1250l40 40v310" /><path d="M1260 980V1400l-40 40v160" />
              <g fill="currentColor" stroke="none"><circle cx="100" cy="700" r="3" /><circle cx="120" cy="1100" r="3" /><circle cx="1220" cy="820" r="3" /><circle cx="1240" cy="1300" r="3" /></g>
            </svg>
            <div className="spine"><i style={{ height: `${fill * 100}%` }} /></div>
            {STEPS(models, subagent, main).map((s, k) => (
              <div className={`step ${k % 2 ? 'l' : 'r'}${lit[k] ? ' on' : ''}`} key={s.title}>
                <span className="node">0{k + 1}</span>
                <div className="slot">
                  <span className="link" />
                  <article className="scard">
                    <div className="stage-art">{s.art}</div>
                    <div className="cap">
                      <h3>{s.title} <span className="ticks">{[0, 1, 2, 3].map((t) => <i key={t} className={t <= k ? 'f' : ''} />)}</span></h3>
                      <p>{s.body}</p>
                    </div>
                  </article>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ways to work */}
      <section className="sec">
        <div className="c">
          <div className="sec-head rv">
            <span className="label"><Glyph kind="ring" />Ways to work</span>
            <h2 className="d-lg">Spend on thinking.<br />Save on <em className="s">typing</em>.</h2>
          </div>
          <div className={`uc${paused ? ' paused' : ''}`} ref={ucRef} style={{ ['--dur' as string]: `${DUR}ms` }} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <div className="uc-list" role="tablist" aria-label="Ways to work">
              {WAYS.map((w, k) => (
                <button key={w.title} className="uc-item" type="button" role="tab" aria-selected={k === tab} aria-controls={`sc${k}`} onClick={() => setTab(k)}>
                  <div className="row"><span className="d-sm">{w.title}</span><Glyph kind={w.glyph} size={18} className="glyph" /></div>
                  <div className="more"><div><p>{w.body}</p><div className="bar"><i key={k === tab ? `on-${tab}` : 'off'} /></div></div></div>
                </button>
              ))}
            </div>
            <div className="uc-stage rv">
              <div className={`scene${tab === 0 ? ' on' : ''}`} id="sc0" role="tabpanel">
                <div className="win" style={{ width: '62%' }}>
                  <div className="wh"><Image className="logo" src="/rayu-fox.png" width={20} height={20} alt="" />Swarm<span className="tag">{main.name}</span></div>
                  <div className="wb">
                    <div className="plan-li"><b>1</b>Move rate limits into middleware</div>
                    <div className="plan-li"><b>2</b>Update 3 route files to use it</div>
                    <div className="plan-li"><b>3</b>Add tests for burst and reset</div>
                  </div>
                </div>
                <div className="win" style={{ width: '66%', margin: '22px 0 0 auto' }}>
                  <div className="wh">Workers<span className="tag g">{subagent.name} × 3</span></div>
                  <div className="wb">
                    {[['routes/orders.ts', 70_000, 9_000], ['routes/users.ts', 62_000, 8_000]].map(([f, i, o]) => (
                      <div className="worker" key={f as string}><span className="ok-ic"><Glyph kind="check" size={10} /></span>{f}<span className="m">{fmt(cost(subagent, i as number, o as number))} cr</span></div>
                    ))}
                    <div className="worker"><span className="spin" />routes/payments.ts<span className="m">running</span></div>
                    <div className="total">
                      <span>Plan {fmt(cost(main, 60_000, 8_000))} cr · Edits {fmt(cost(subagent, 220_000, 30_000))} cr</span>
                      <span>{fmt(cost(main, 60_000, 8_000) + cost(subagent, 220_000, 30_000))} cr</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className={`scene${tab === 1 ? ' on' : ''}`} id="sc1" role="tabpanel">
                <div className="win">
                  <div className="wh">Ask the repo<span className="tag">{longest(models).name}{ctxLabel(longest(models).ctx) ? ` · ${ctxLabel(longest(models).ctx)}` : ''}</span></div>
                  <div className="wb">
                    <div className="small">Context used</div>
                    <div className="meter"><i /></div>
                    <div className="small mono">812,400 tokens · 1,420 files</div>
                    <div className="files" style={{ marginTop: 12 }}>
                      {['src/billing/ledger.ts', 'src/billing/stripe.ts', 'src/payments/khqr.ts', 'src/jobs/settle.ts'].map((f) => <div key={f}><span>{f}</span><span>read</span></div>)}
                    </div>
                    <div className="answer">Refunds are written in <code>ledger.ts</code> but <code>settle.ts</code> never reads them back, so a refunded top-up still counts toward the balance until the nightly job reruns.</div>
                  </div>
                </div>
              </div>
              <div className={`scene${tab === 2 ? ' on' : ''}`} id="sc2" role="tabpanel">
                <div className="win">
                  <div className="wh">Rayu Studio · /remote<span className="tag g">Connected</span></div>
                  <div className="wb">
                    <div className="worker" style={{ marginTop: 0 }}><span className="ok-ic"><Glyph size={10} /></span>MacBook Pro · rayu · shop-api<span className="m">live</span></div>
                    <div className="term" style={{ marginTop: 12 }}><span className="d">›</span> run the migration on staging<br /><span className="d">Plan</span>  bun run db:migrate --env=staging<br /><span className="d">Waiting for approval…</span></div>
                    <div className="approve"><span style={{ flex: 1, fontSize: 13.5 }}>Allow <code>bun run db:migrate</code>?</span><span className="hbtn hbtn-white">Deny</span><span className="hbtn hbtn-primary">Allow once</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* roadmap */}
      <section className="sec" id="roadmap">
        <div className="c">
          <div className="sec-head rv">
            <span className="label"><Glyph kind="cross" />Surfaces</span>
            <h2 className="d-lg">Terminal and desktop today.<br />Browser <em className="s">next</em>.</h2>
            <p className="lead">The same agent, account and credits on every surface.</p>
          </div>
          <div className="road">
            <div className="stop now rv">
              <span className="pin">{version} · Now</span>
              <div className="rcard">
                <div className="frame"><div className="fwin"><div className="fh"><i /><i /><i />Terminal</div><div className="fb"><span className="g">$</span> rayu<br />› /model {main.id}<br />› /agents swarm {subagent.id}<br /><span className="g">✓</span> main {main.name} · subagents {subagent.name}</div></div></div>
                <h3>CLI and VS Code</h3>
                <p>Run Rayu in any terminal or inside VS Code. Both share one engine and one account.</p>
                <div className="tags"><span className="tag g">Available</span></div>
              </div>
            </div>
            <div className="stop rv">
              <span className="pin">3.0 · Next</span>
              <div className="rcard">
                <div className="frame"><div className="fwin"><div className="fh"><i /><i /><i /><span className="url" /></div><div className="fb"><div className="bars"><i style={{ width: '70%' }} /><i style={{ width: '90%' }} /><i style={{ width: '55%' }} /></div></div></div></div>
                <h3>Rayu Code 3.0 in the browser</h3>
                <p>Open the agent in a browser tab and work on your projects without installing anything.</p>
                <div className="tags"><span className="tag">Coming next</span></div>
              </div>
            </div>
            <div className="stop now rv">
              <span className="pin">Desktop · 1.0.0</span>
              <div className="rcard">
                <div className="frame"><div className="fwin desk"><div className="fh"><i /><i /><i />RayuCode Desktop</div><div className="rail" /><div className="fb"><div className="bars"><i style={{ width: '85%' }} /><i style={{ width: '60%' }} /><i style={{ width: '75%' }} /></div></div></div></div>
                <h3>RayuCode Desktop</h3>
                <p>A standalone desktop app for macOS, Windows and Linux with the Rust engine bundled in.</p>
                <div className="tags"><span className="tag g">Available</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* testimonials — admin-published only; hidden when none are live */}
      {testimonials.length > 0 ? (
        <section className="sec" id="testimonials">
          <div className="c">
            <div className="sec-head rv">
              <span className="label"><Glyph kind="ring" />Testimonials</span>
              <h2 className="d-lg">People who ship with <em className="s">Rayu</em>.</h2>
              <p className="lead">Notes from engineers and founders using Rayu Code every day.</p>
            </div>
            <div className="quotes">
              {testimonials.map((t) => (
                <article className="qcard rv" key={t.id}>
                  {t.rating ? <Stars n={t.rating} /> : null}
                  <blockquote>{t.quote}</blockquote>
                  <footer>
                    <b>{t.authorName}</b>
                    {t.authorRole ? <span>{t.authorRole}</span> : null}
                  </footer>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* pricing */}
      <section className="sec" id="pricing">
        <div className="c">
          <div className="sec-head center rv">
            <span className="label"><Glyph />Pricing</span>
            <h2 className="d-lg">Pay for tokens, <em className="s">not</em> seats.</h2>
            <p className="lead">
              Plan credits renew each month. Top-up credits never expire and are used after your plan credits. Pay by card, or by QR with Bakong KHQR in Cambodia.
              {hasAddonPlans
                ? ` ${addonDescription || 'Need only an add-on pack? Buy it standalone with no paid base plan required, or stack it alongside any base plan.'}`
                : ''}
            </p>
          </div>
          <div className="tiers" style={{ ['--n' as string]: tierCols }}>
            {plans.map((p) => (
              <div className={`tier${p.code === featured ? ' feat' : ''} rv`} key={p.code}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h3 className="t-md">{p.name}</h3>
                  {p.isAddon && <span className="tag g">Add-on</span>}
                </div>
                <div className="hprice">{priceLabel(p.priceCents)} <small>{p.priceCents === 0 ? 'forever' : '/ month'}</small></div>
                <p className="desc">
                  {p.isAddon
                    ? p.description?.trim()
                      ? p.description
                      : p.credits
                        ? `${fmt(p.credits)} dedicated credits / month. Standalone or stackable.`
                        : 'Standalone or stackable with any base plan.'
                    : p.credits
                      ? `${fmt(p.credits)} credits a month.`
                      : 'Bring your own keys.'}
                </p>
                <ul>{p.features.map((f) => <li key={f}><Glyph className="glyph" />{f}</li>)}</ul>
                <Link className={`hbtn ${p.code === featured ? 'hbtn-primary' : 'hbtn-white'}`} href={p.priceCents === 0 && !p.isAddon ? '/download' : p.isAddon ? '/plans?tab=addons' : '/plans'}>
                  {p.ctaLabel?.trim() || (p.priceCents === 0 && !p.isAddon ? 'Install free' : p.isAddon ? `Get ${p.name}` : `Choose ${p.name}`)}
                </Link>
              </div>
            ))}
          </div>
          <p className="small" style={{ textAlign: 'center', marginTop: 16 }}>
            {usingDefaults ? 'Default plans shown; live pricing is unavailable right now. ' : ''}Full details and checkout on the <Link href="/plans" style={{ textDecoration: 'underline' }}>plans page</Link>.
          </p>
        </div>
      </section>

      <div className="c"><div className="rule" /></div>

      {/* faq */}
      <section className="sec" style={{ paddingTop: 100 }}>
        <div className="c faq">
          <div className="faq-head rv">
            <span className="label"><Glyph kind="cross" />FAQ</span>
            <h2 className="d-lg" style={{ marginTop: 16 }}>Questions we<br />get <em className="s">asked</em>.</h2>
            <p className="lead">Short answers. The <Link href="/docs" style={{ textDecoration: 'underline' }}>docs</Link> have the long ones.</p>
          </div>
          <div className="faq-list rv">
            <details open><summary>Which models can I use?<span className="pm" /></summary><p>Signed in on a paid plan, you get Rayu&rsquo;s hosted catalog: {models.map((m) => m.name).join(', ')}. The list updates live. Builds compiled with other providers enabled can also use Anthropic, OpenAI, Gemini, OpenRouter and about 30 other providers.</p></details>
            <details><summary>How do I give each job its own model?<span className="pm" /></summary><p>Use <code>/model</code> to set the main model, and <code>/agents</code> to put swarm workers, review, judging, memory or ambient sessions on a different one. <code>/agents profile</code> saves named model choices the coordinator picks from.</p></details>
            <details><summary>How do credits work?<span className="pm" /></summary><p>Each hosted model charges credits per million tokens at its own rate, and cache reads cost about a tenth of fresh input. Plan credits are used first, then any top-up credits. Plan credits renew monthly; top-up credits never expire.</p></details>
            <details><summary>Can I use my own keys or local models?<span className="pm" /></summary><p>Yes, on every plan including Free, in builds compiled with external providers enabled. Run <code>rayu login &lt;provider&gt;</code> or <code>rayu provider add</code>, or point Rayu at Ollama, LM Studio or vLLM. That traffic goes straight to the provider and uses no Rayu credits. Public release binaries are Rayu-only.</p></details>
            <details><summary>How do I pay?<span className="pm" /></summary><p>By card, or by QR with Bakong KHQR in Cambodia. Open billing on rayucode.com, or run <code>/account rayu manage</code> in the CLI to jump straight there.</p></details>
            <details><summary>Is there a desktop or browser version?<span className="pm" /></summary><p>Yes &mdash; RayuCode Desktop 1.0.0 is available now for macOS, Windows and Linux on the <Link href="/download#desktop" style={{ textDecoration: 'underline' }}>download page</Link>, and Rayu Studio runs in the browser. Follow the <Link href="/changelog" style={{ textDecoration: 'underline' }}>changelog</Link> or the Telegram community for release news.</p></details>
          </div>
        </div>
      </section>

      {/* closing */}
      <section className="orbit">
        <svg className="ring" viewBox="0 0 640 640" aria-hidden="true">
          <defs><path id="rh-circ" d="M320,320 m-280,0 a280,280 0 1,1 560,0 a280,280 0 1,1 -560,0" /></defs>
          <text><textPath href="#rh-circ" textLength="1755">
            {ringNames.map((n, k) => <tspan key={n} className={k % 3 === 1 ? 'hl' : undefined}>{n} · </tspan>)}
            <tspan className="hl">your own keys</tspan> ·
          </textPath></text>
        </svg>
        <div className="orbit-in rv">
          <h2 className="d-lg">Right model.<br />Right <em className="s">price</em>.</h2>
          <p className="lead">Install the CLI, pick a plan{cheapestPaid ? ` from ${priceLabel(cheapestPaid)}` : ''}, and give every job the model it needs.</p>
          <div className="hero-ctas"><Link className="hbtn hbtn-primary" href="/download" style={{ height: 44, padding: '0 18px' }}>Install Rayu Code <Glyph /></Link></div>
          <div className="orbit-install"><HeroInstall /></div>
        </div>
      </section>

    </div>
  )
}

function longest(models: HomeModel[]) {
  return [...models].sort((a, b) => (b.ctx ?? 0) - (a.ctx ?? 0) || cost(a, 1, 1) - cost(b, 1, 1))[0]
}

const WAYS = [
  { title: 'Plan big, edit cheap', glyph: 'dots' as const, body: <>Turn on <code>/swarm</code> and the main agent plans the work, then hands each piece to a worker. Put those workers on a cheaper model with <code>/agents swarm</code>.</> },
  { title: 'Read the whole repo', glyph: 'cross' as const, body: <>Point a long-context model at the entire codebase when you need an answer that spans hundreds of files, then hand the fix to whichever model fits.</> },
  { title: 'Drive it from another device', glyph: 'ring' as const, body: <>Run <code>/remote pair</code> and control the session from another machine or your phone. Pair once, then reuse the device.</> },
]

function Stars({ n }: { n: number }) {
  return (
    <span className="qstars" role="img" aria-label={`${n} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" className={i < n ? 'on' : undefined}>
          <path d="M10 1.6l2.6 5.3 5.8.85-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.85z" />
        </svg>
      ))}
    </span>
  )
}

function STEPS(models: HomeModel[], subagent: HomeModel, main: HomeModel) {
  const picks = [main, ...models.filter((m) => m.id !== main.id && m.id !== subagent.id).slice(0, 2), subagent]
  return [
    {
      title: 'Install the CLI',
      body: 'One command on macOS and Linux, or PowerShell on Windows. The VS Code extension runs the same engine with the same account.',
      art: <div className="mini"><div className="mh"><i /><i /><i />Terminal</div><div className="mb"><span className="g">$</span> {INSTALL_CMD}<br />✓ rayu installed<div className="prog"><i /></div></div></div>,
    },
    {
      title: 'Sign in once',
      body: <>Run <code>rayu</code> and choose Sign in. Your browser opens, you approve with Google, and the terminal finishes on its own. No API keys to copy.</>,
      art: <div className="mini"><div className="mh"><i /><i /><i />rayucode.com/cli-login</div><div className="mb" style={{ fontFamily: 'var(--sans)', textAlign: 'center', color: 'var(--ink)' }}>Approve sign-in for Rayu CLI?<div className="small" style={{ margin: '6px 0 4px' }}>you@example.com · Google</div></div><div className="acts"><span>Cancel</span><span className="ok">Approve</span></div></div>,
    },
    {
      title: 'Assign a model per job',
      body: <>Set the main model with <code>/model</code> and the workers with <code>/agents swarm</code>. Every hosted model draws from the same credits.</>,
      art: <div className="mini"><div className="mh"><i /><i /><i />/model</div><div style={{ padding: '6px 0' }}>{picks.map((m) => <div className={`mrow${m.id === subagent.id ? ' on' : ''}`} key={m.id}><span className="rd" />{m.name}<em>{fmt(m.inp)} · {fmt(m.out)}</em></div>)}</div></div>,
    },
    {
      title: 'Review and ship',
      body: <>The agent edits, runs your tests and shows the diff before anything lands. Check what it cost with <code>/usage</code>.</>,
      art: <div className="mini"><div className="mh"><i /><i /><i />src/auth/refresh.ts</div><div className="mb diff"><div className="d">- return now &gt; exp</div><div className="a">+ const drift = 60_000</div><div className="a">+ return now &gt; exp + drift</div><div style={{ marginTop: 6 }}><span className="g">✓</span> 18/18 tests pass · {fmt(Math.max(1, cost(subagent, 22_000, 4_000)))} credits</div></div></div>,
    },
  ]
}
