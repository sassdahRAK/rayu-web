'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRelayLang } from '../components/relayLang'
import s from './sections.module.css'

/** The five steps the relay diagram draws; the ordered list is the truth. */
const STEPS_EN = [
  {
    title: 'Request',
    text: 'You describe the change in plain language, pointing at files or symbols when they matter.',
  },
  {
    title: 'Read & plan',
    text: 'The orchestrator reads the repository and writes a plan before editing anything.',
  },
  {
    title: 'Split cleanly (or stay solo)',
    text: 'Work is divided only when it separates across files, modules or verification.',
  },
  {
    title: 'Workers edit owned files',
    text: 'Each worker changes only the files in its packet and returns the result.',
  },
  {
    title: 'Review the diff',
    text: 'Everything comes back through one review gate as a diff you inspect and approve.',
  },
]

const STEPS_KM = [
  {
    title: 'សំណើ',
    text: 'អ្នកពិពណ៌នាការផ្លាស់ប្តូរជាភាសាធម្មតា ដោយបញ្ជាក់ឯកសារ ឬនិមិត្តសញ្ញានៅពេលវាសំខាន់។',
  },
  {
    title: 'អាន និងរៀបផែនការ',
    text: 'Orchestrator អានឃ្លាំងកូដ ហើយសរសេរផែនការមុនពេលកែសម្រួលអ្វីមួយ។',
  },
  {
    title: 'បែងចែកស្អាត (ឬនៅតែម្នាក់ឯង)',
    text: 'ការងារបែងចែកតែនៅពេលវាអាចបំបែកតាមឯកសារ ម៉ូឌុល ឬការផ្ទៀងផ្ទាត់។',
  },
  {
    title: 'Worker កែឯកសាររបស់ខ្លួន',
    text: 'Worker ម្នាក់ៗកែតែឯកសារក្នុងកញ្ចប់របស់ខ្លួន ហើយបញ្ជូនលទ្ធផលត្រឡប់មកវិញ។',
  },
  {
    title: 'ពិនិត្យ diff',
    text: 'អ្វីៗត្រឡប់មកវិញតាមច្រកពិនិត្យតែមួយជា diff ដែលអ្នកត្រួតពិនិត្យ និងអនុម័ត។',
  },
]

/**
 * Section 3 — the orchestration loop.
 *
 * The trace draws once, 560ms, when the stage first enters the viewport. It is
 * decorative (`aria-hidden`) and rests on the completed line state; the ordered
 * list carries the same five steps for assistive tech and reduced motion.
 */
export default function HomeOrchestration() {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const STEPS = km ? STEPS_KM : STEPS_EN
  const stageRef = useRef<HTMLDivElement>(null)
  const [run, setRun] = useState(false)

  useEffect(() => {
    const node = stageRef.current
    if (!node || run) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRun(true)
          observer.disconnect()
        }
      },
      { threshold: 0.35 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [run])

  return (
    <section className={`${s.sec} ${s.band}`} id="swarm" aria-labelledby="bh-swarm-title">
      <div className={`bh-wrap ${s.orchGrid}`}>
        <div className={s.head}>
          <h2 id="bh-swarm-title" className={s.h2}>
            {km
              ? 'សំណើមួយ។ Orchestrator មួយ។ Diff មួយដែលបានពិនិត្យ។'
              : 'One request. One orchestrator. A reviewed diff.'}
          </h2>
          <p className={s.lead}>
            {km
              ? 'Orchestrator អានឃ្លាំងកូដ សរសេរផែនការ ហើយបែងចែកការងារតែនៅពេលវាបែងចែកបានស្អាតតាមឯកសារ ម៉ូឌុល ឬការផ្ទៀងផ្ទាត់។ អ្វីៗទាំងអស់ត្រឡប់មកវិញតាមច្រកពិនិត្យតែមួយ។'
              : 'The orchestrator reads the repository, writes a plan, and splits the work only when it divides cleanly across files, modules or verification. Everything returns through one review gate.'}
          </p>
        </div>

        <div ref={stageRef} className={`${s.orchStage}${run ? ` ${s.animate}` : ''}`}>
          <p className={s.orchLabel}>{km ? 'លំហូរការងារឧទាហរណ៍' : 'Illustrative workflow'}</p>
          <div className={s.trace} aria-hidden="true">
            <span className={s.traceRun} />
            {STEPS.map((step) => (
              <span className={s.traceNode} key={step.title} />
            ))}
          </div>
          <ol className={s.steps}>
            {STEPS.map((step, index) => (
              <li className={s.step} key={step.title}>
                <span className={s.stepNum} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className={s.stepTitle}>{step.title}</h3>
                <p className={s.stepText}>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className={s.orchNotes}>
          <p className={s.asideNote}>
            <span>
              {km
                ? 'មិនមែនគ្រប់ការងារត្រូវបែងចែកទេ។ ការកែតូចតាច ផ្តោតលើចំណុចតែមួយ ជាធម្មតាសម្រាប់ session តែមួយ។'
                : 'Not every task should split. Small, focused edits usually fit one session.'}
            </span>
            <Link className={s.link} href="/product/swarm">
              {km ? 'មើលពេលណាគួរបែងចែក' : 'See when it splits'}
            </Link>
          </p>
          <p className={s.p}>
            {km ? (
              <>
                Orchestrator គឺជាម៉ូដសិទ្ធិមួយ៖ ចុច <code>Shift+Tab</code> ក្នុងចំណុចប្រទាក់ terminal
                ឬជ្រើស Orchestrator ក្នុងផ្ទាំងជ្រើសម៉ូដរបស់ Desktop ឬ VS Code។ វដ្តគឺ Full Manage →
                Plan → Ask → Auto-edit → Orchestrator។ បន្ទាប់មកភ្នាក់ងារចម្បងសម្របសម្រួលតាមរយៈឧបករណ៍{' '}
                <code>swarm</code> ហើយប្រគល់កញ្ចប់ឯកសាររៀងៗខ្លួនឲ្យ worker ម្នាក់ៗ។ តាមដានការងារដោយ{' '}
                <code>/activity</code> (<code>Alt+N</code>) ឬ <code>/bg</code>។ Desktop និង VS Code
                បង្ហាញវានៅផ្ទាំង Swarm។
              </>
            ) : (
              <>
                Orchestrator is a permission mode: press <code>Shift+Tab</code> in the terminal UI, or
                pick Orchestrator in the Desktop or VS Code composer mode picker. The cycle is Full
                Manage → Plan → Ask → Auto-edit → Orchestrator. The main agent then coordinates through
                the <code>swarm</code> tool and hands each worker its own file packet. Follow the work
                with <code>/activity</code> (<code>Alt+N</code>) or <code>/bg</code>; Desktop and VS
                Code show it in the Swarm tab.
              </>
            )}
          </p>
          <div className={s.linkRow}>
            <Link className={s.link} href="/docs/28-subagents-and-orchestrator">
              {km ? 'របៀបដែល Orchestrator ដំណើរការ' : 'How Orchestrator works'}
            </Link>
            <Link className={s.link} href="/docs/23-permissions-and-plan-mode">
              {km ? 'សិទ្ធិ និងសុវត្ថិភាព' : 'Permissions and safety'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
