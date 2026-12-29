'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, Copy, ExternalLink, Play } from 'lucide-react'
import { CLI_INSTALL_OPTIONS, type CliOs } from '@/lib/cliInstallers'
import { PRODUCTS } from '@/lib/installProducts'
import RelayDemo from './RelayDemo'
import type { HomeModel } from './data'
import { useRelayLang } from '../components/relayLang'
import s from './sections.module.css'
import './relay-stage.css'

const TABS = ['Swarm', 'Ask the repo', 'Continue in Studio'] as const
const TABS_KM = ['Swarm', 'សួរ repo', 'បន្តក្នុង Studio'] as const
const TAB_IDS = ['home-demo-tab-swarm', 'home-demo-tab-ask', 'home-demo-tab-studio']
const PANEL_IDS = ['home-demo-panel-swarm', 'home-demo-panel-ask', 'home-demo-panel-studio']

const CLI_OS: CliOs[] = ['macos', 'linux', 'windows']
const CLI_OS_LABEL: Record<CliOs, string> = { macos: 'macOS', linux: 'Linux', windows: 'Windows' }

const WALKTHROUGH_STEPS = [
  'One planner reads the request and writes the plan.',
  'Three workers receive scoped file packets and edit in parallel.',
  'Their edits return together as one patch for review.',
]

const WALKTHROUGH_STEPS_KM = [
  'អ្នករៀបចំផែនការម្នាក់អានសំណើ ហើយសរសេរផែនការ។',
  'Worker បីនាក់ទទួលកញ្ចប់ឯកសារដាច់ដោយឡែក ហើយកែសម្រួលស្របគ្នា។',
  'ការកែសម្រួលរបស់ពួកគេត្រឡប់មកវិញជា patch តែមួយសម្រាប់ពិនិត្យ។',
]

/**
 * Copy button shared by the demo scenes: writes to the clipboard, swaps its
 * label to "Copied" for ~2.2s and announces the result. When the clipboard is
 * denied it selects the command text instead of failing silently.
 */
function CopyButton({ text, label, targetId }: { text: string; label: string; targetId: string }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [copied, setCopied] = useState(false)
  const [notice, setNotice] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const copy = useCallback(async () => {
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        ok = true
      }
    } catch {
      ok = false
    }
    if (!ok) {
      try {
        const node = document.getElementById(targetId)
        if (node) {
          const range = document.createRange()
          range.selectNodeContents(node)
          const selection = window.getSelection()
          selection?.removeAllRanges()
          selection?.addRange(range)
        }
      } catch {
        // Selection is a convenience; the message still explains what to copy.
      }
      setCopied(false)
      setNotice(
        km
          ? 'មិនអាចចម្លងដោយស្វ័យប្រវត្តិបានទេ។ អក្សរត្រូវបានជ្រើសរើស — សូមចម្លងដោយខ្លួនឯង។'
          : 'Couldn’t copy automatically. The text is selected — copy it manually.',
      )
      return
    }
    setNotice('')
    setCopied(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2200)
  }, [text, targetId, km])

  return (
    <span className={s.copyWrap}>
      <button type="button" className={s.copyBtn} onClick={copy}>
        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
        <span>{copied ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}</span>
        <span className={s.srOnly}>{label}</span>
      </button>
      <span className={s.copyStatus} role="status">
        {copied ? (km ? `${label} ត្រូវបានចម្លង។` : `${label} copied.`) : notice}
      </span>
    </span>
  )
}

function TerminalScene({ os, onOs }: { os: CliOs; onOs: (next: CliOs) => void }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const install = CLI_INSTALL_OPTIONS.v3[os]
  const askPrompt = km
    ? 'ពន្យល់ពីរបៀបដែល authentication ដំណើរការក្នុង repo នេះ។ ផ្តល់ផ្លូវឯកសារឲ្យខ្ញុំ។'
    : 'Explain how authentication works in this repo. Give me file paths.'
  return (
    <div className={s.term}>
      <div className={s.termBar}>
        <span>{km ? 'Terminal · ដំណើរការដំបូង · លំហូរការងារឧទាហរណ៍' : 'Terminal · first run · Illustrative workflow'}</span>
        <label htmlFor="home-demo-os">
          <span className={s.srOnly}>{km ? 'វេទិកាដំឡើង' : 'Installation platform'}</span>
          <select
            id="home-demo-os"
            className={s.osSelect}
            value={os}
            onChange={(event) => {
              const next = CLI_OS.find((item) => item === event.target.value)
              if (next) onOs(next)
            }}
          >
            {CLI_OS.map((item) => (
              <option key={item} value={item}>
                {CLI_OS_LABEL[item]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={s.termBody}>
        <div className={s.termLine}>
          <span className={s.prompt} aria-hidden="true">
            $
          </span>
          <code id="home-demo-install" className={s.cmd}>
            {install.cmd}
          </code>
          <CopyButton
            text={install.cmd}
            label={km ? 'ពាក្យបញ្ជាដំឡើង' : 'Install command'}
            targetId="home-demo-install"
          />
        </div>
        <div className={s.termLine}>
          <span className={s.prompt} aria-hidden="true">
            $
          </span>
          <code id="home-demo-rayu" className={s.cmd}>
            rayu
          </code>
          <CopyButton
            text="rayu"
            label={km ? 'ពាក្យបញ្ជាចាប់ផ្តើម' : 'Start command'}
            targetId="home-demo-rayu"
          />
        </div>
        <p className={s.termNote}>
          {km ? (
            <>
              នៅការបើកលើកដំបូង Rayu នាំអ្នកចូលគណនីជាមួយគណនី Rayu (OAuth ក្នុង browser របស់អ្នក)
              ឬអ្នកអាចបិទភ្ជាប់ <code>RAYU_API_KEY</code>។
            </>
          ) : (
            <>
              On first launch Rayu walks you through signing in with your Rayu account (OAuth in your
              browser), or you can paste a <code>RAYU_API_KEY</code>.
            </>
          )}
        </p>
        <div className={s.termLine}>
          <span className={s.prompt} aria-hidden="true">
            &gt;
          </span>
          <code id="home-demo-ask" className={s.cmd}>
            {askPrompt}
          </code>
          <CopyButton
            text={askPrompt}
            label={km ? 'prompt ឧទាហរណ៍' : 'Example prompt'}
            targetId="home-demo-ask"
          />
        </div>
        <div className={s.termLine}>
          <span className={s.prompt} aria-hidden="true">
            &gt;
          </span>
          <code id="home-demo-ref" className={s.cmd}>
            {km
              ? '@src/auth/session.rs ពិនិត្យថាតើ refresh token ផុតកំណត់អាចប្រកួតគ្នាបានឬទេ'
              : '@src/auth/session.rs check if expired refresh tokens can race'}
          </code>
        </div>
        <div className={s.termLine}>
          <span className={s.prompt} aria-hidden="true">
            &gt;
          </span>
          <code id="home-demo-git" className={s.cmd}>
            !git status --short
          </code>
        </div>
        <div className={s.termLine}>
          <span className={s.prompt} aria-hidden="true">
            &gt;
          </span>
          <code id="home-demo-btw" className={s.cmd}>
            {km ? '/btw helper retry ត្រឡប់អ្វីនៅ 429?' : '/btw what does the retry helper return on 429?'}
          </code>
        </div>
        <div className={s.reply}>
          <span className={s.replyLabel}>{km ? 'ចម្លើយឧទាហរណ៍' : 'Illustrative reply'}</span>
          {km ? (
            <>
              Rayu អានកន្លែងធ្វើការដោយឧបករណ៍របស់វា ហើយឆ្លើយជាមួយផ្លូវឯកសារ។ <code>@</code>{' '}
              យោងឯកសារមួយ <code>!</code> ដំណើរការការត្រួតពិនិត្យ shell មូលដ្ឋានដោយមិនចាប់ផ្តើមវេនភ្នាក់ងារ
              ហើយ <code>/btw</code> សួរសំណួរបញ្ចេកដោយមិនរំខានខ្សែសន្ទនាចម្បង។
            </>
          ) : (
            <>
              Rayu reads the workspace with its tools and answers with file paths. <code>@</code>{' '}
              references a file, <code>!</code> runs a local shell check without starting an agent
              turn, and <code>/btw</code> asks a side question without cluttering the main thread.
            </>
          )}
        </div>
        <div className={s.linkRow}>
          <Link className={s.link} href="/docs/02-quickstart">
            {km ? 'ការណែនាំចាប់ផ្តើមរហ័ស' : 'Quickstart guide'}
          </Link>
          <Link className={s.link} href="/docs/07-slash-commands">
            {km ? 'ពាក្យបញ្ជា slash' : 'Slash commands'}
          </Link>
        </div>
      </div>
    </div>
  )
}

function StudioScene() {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const studio = PRODUCTS.studio
  const facts = km
    ? ['គណនី Rayu និងឥណទានដូចគ្នា', 'ភ្ជាប់ session CLI ឬ VS Code ដែលកំពុងដំណើរការ ដោយប្រើ /web-bridge', 'មិនមានអ្វីត្រូវទាញយកទេ']
    : studio.facts
  return (
    <div className={s.studio}>
      <div className={s.studioStep}>
        <span className={s.stepBadge} aria-hidden="true">
          1
        </span>
        <div>
          <h3 className={s.h3}>
            {km ? (
              <>
                វាយ <code>/web-bridge</code> ក្នុង session ដែលកំពុងដំណើរការ
              </>
            ) : (
              <>
                Type <code>/web-bridge</code> in a running session
              </>
            )}
          </h3>
          <p className={s.p}>
            {km ? (
              <>
                ក្នុង CLI ឬផ្នែកបន្ថែម VS Code ដំណើរការ <code>/web-bridge</code>។ session
                ភ្ជាប់ចេញទៅ Rayu ដូច្នេះវាដំណើរការពីក្រោយ NAT ដោយគ្មាន port forwarding។
              </>
            ) : (
              <>
                In the CLI or the VS Code extension, run <code>/web-bridge</code>. The session dials
                out to Rayu, so it works from behind NAT with no port forwarding.
              </>
            )}
          </p>
          <div className={s.termLine}>
            <span className={s.prompt} aria-hidden="true">
              &gt;
            </span>
            <code id="home-demo-bridge" className={s.cmd}>
              /web-bridge
            </code>
            <CopyButton
              text="/web-bridge"
              label={km ? 'ពាក្យបញ្ជា Web bridge' : 'Web bridge command'}
              targetId="home-demo-bridge"
            />
          </div>
        </div>
      </div>
      <div className={s.studioStep}>
        <span className={s.stepBadge} aria-hidden="true">
          2
        </span>
        <div>
          <h3 className={s.h3}>
            {km ? 'បើក Rayu Studio ក្នុង browser របស់អ្នក' : 'Open Rayu Studio in your browser'}
          </h3>
          <p className={s.p}>
            {km
              ? 'មិនចាំបាច់ដំឡើងអ្វីទេ៖ Rayu Studio បើកក្នុង browser ជាមួយគណនី Rayu និងឥណទានដូចគ្នា ហើយភ្ជាប់ទៅ session CLI ឬ VS Code ដែលអ្នកទើបភ្ជាប់។'
              : 'Nothing to install: Rayu Studio opens in the browser with the same Rayu account and credits, and attaches to the running CLI or VS Code session you just bridged.'}
          </p>
          <div className={s.linkRow}>
            <a className={s.btn} href={studio.url} target="_blank" rel="noopener noreferrer">
              {km ? 'បើក Rayu Studio' : 'Open Rayu Studio'}
              <ExternalLink size={16} aria-hidden="true" />
              <span className={s.srOnly}>{km ? '(បើកក្នុងផ្ទាំងថ្មី)' : '(opens in a new tab)'}</span>
            </a>
            <Link className={s.link} href="/download#studio">
              {km ? 'កាតទាញយក Studio' : 'Studio download card'}
            </Link>
          </div>
        </div>
      </div>
      <ul className={s.factList}>
        {facts.map((fact) => (
          <li key={fact}>
            <Check size={15} aria-hidden="true" />
            <span>{fact}</span>
          </li>
        ))}
      </ul>
      <div className={s.linkRow}>
        <Link className={s.link} href="/docs/11-remote-ssh-and-bridges">
          {km ? 'Remote, SSH និង bridge' : 'Remote, SSH and bridges'}
        </Link>
      </div>
    </div>
  )
}

/**
 * Section 4 — Ways to work.
 *
 * Three scenes in one keyboard-operable tablist. The first render keeps every
 * panel visible so the page reads without JavaScript; after hydration inactive
 * panels are hidden. No auto-advance, and each scene labels its mock parts
 * "Illustrative".
 */
export default function HomeDemo({ models }: { models: HomeModel[] }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const tabs = km ? TABS_KM : TABS
  const walkthroughSteps = km ? WALKTHROUGH_STEPS_KM : WALKTHROUGH_STEPS
  const [active, setActive] = useState(0)
  const [enhanced, setEnhanced] = useState(false)
  const [os, setOs] = useState<CliOs>('macos')
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    setEnhanced(true)
  }, [])

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = tabs.length
    let next = -1
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % count
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + count) % count
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = count - 1
    if (next < 0) return
    event.preventDefault()
    setActive(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <section className={s.sec} id="demo" aria-labelledby="bh-demo-title">
      <div className="bh-wrap">
        <div className={s.head}>
          <h2 id="bh-demo-title" className={s.h2}>
            {km ? 'វិធីធ្វើការ' : 'Ways to work'}
          </h2>
          <p className={s.lead}>
            {km
              ? 'តាមដានការងារមួយពីសំណើរហូតដល់ diff ដែលបានពិនិត្យ សាកល្បងវដ្ត terminal លើកដំបូង ឬប្រគល់ session ដែលកំពុងដំណើរការទៅ Rayu Studio ក្នុង browser។'
              : 'Follow one task from request to reviewed diff, try the first-run terminal loop, or hand a running session to Rayu Studio in the browser.'}
          </p>
        </div>

        <div className={s.tabs} role="tablist" aria-label={km ? 'វិធីធ្វើការ' : 'Ways to work'}>
          {tabs.map((tab, index) => (
            <button
              key={tab}
              ref={(element) => {
                tabRefs.current[index] = element
              }}
              id={TAB_IDS[index]}
              type="button"
              role="tab"
              className={s.tab}
              aria-selected={active === index}
              aria-controls={PANEL_IDS[index]}
              tabIndex={active === index ? 0 : -1}
              onClick={() => setActive(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {tab}
            </button>
          ))}
        </div>

        <div
          id={PANEL_IDS[0]}
          className={s.panel}
          role="tabpanel"
          aria-labelledby={TAB_IDS[0]}
          tabIndex={0}
          hidden={enhanced && active !== 0}
        >
          <div className={`ba-stage ${s.stageWrap}`}>
            <RelayDemo models={models} />
          </div>
          <details className={s.walk}>
            <summary>
              <Play size={15} aria-hidden="true" />
              {km ? 'មើលការបង្ហាញពេញលេញ' : 'Watch the full walkthrough'}
            </summary>
            <div className={s.walkBody}>
              <p className={s.p}>
                {km
                  ? 'ការបង្ហាញបង្ហាញអ្នករៀបចំផែនការម្នាក់ចាត់ការងារឲ្យ worker បីនាក់៖ ផែនការមួយ worker បីនាក់ patch មួយសម្រាប់ពិនិត្យ។ វីដេអូបើកក្នុងផ្ទាំងថ្មី។'
                  : 'The walkthrough shows one planner assigning work to three workers: one plan, three workers, one patch for review. The video opens in its own tab.'}
              </p>
              <ol className={s.walkSteps}>
                {walkthroughSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <div className={s.linkRow}>
                <a
                  className={s.link}
                  href="/media/swarm-walkthrough.mp4"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {km ? 'បើកវីដេអូបង្ហាញ' : 'Open the walkthrough video'}
                  <ExternalLink size={14} aria-hidden="true" />
                  <span className={s.srOnly}>{km ? '(បើកក្នុងផ្ទាំងថ្មី)' : '(opens in a new tab)'}</span>
                </a>
              </div>
            </div>
          </details>
        </div>

        <div
          id={PANEL_IDS[1]}
          className={s.panel}
          role="tabpanel"
          aria-labelledby={TAB_IDS[1]}
          tabIndex={0}
          hidden={enhanced && active !== 1}
        >
          <TerminalScene os={os} onOs={setOs} />
        </div>

        <div
          id={PANEL_IDS[2]}
          className={s.panel}
          role="tabpanel"
          aria-labelledby={TAB_IDS[2]}
          tabIndex={0}
          hidden={enhanced && active !== 2}
        >
          <StudioScene />
        </div>
      </div>
    </section>
  )
}
