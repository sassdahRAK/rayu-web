'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRelayLang } from '../../components/relayLang'
import CopyPath from './CopyPath'
import s from './MarkStage.module.css'

type GroundKey = 'paper' | 'night' | 'mono'

const GROUNDS: {
  key: GroundKey
  en: { label: string; title: string; note: string; alt: string }
  km: { label: string; title: string; note: string; alt: string }
  file: string
  src: string
}[] = [
  {
    key: 'paper',
    en: {
      label: 'Paper',
      title: 'Paper ground',
      note: 'Original tile',
      alt: 'The proposed Rayu Code fox mark, original tile: a blue and cyan fox across a square split into white and deep navy.',
    },
    km: {
      label: 'ក្រដាស',
      title: 'ផ្ទៃក្រដាស',
      note: 'ក្បឿងដើម',
      alt: 'សញ្ញាកញ្ជ្រោង Rayu Code ដែលស្នើឡើង ជាក្បឿងដើម៖ កញ្ជ្រោងពណ៌ខៀវ និងខៀវខ្ចី ឆ្លងកាត់ការេបែងចែកជាពណ៌ស និងខៀវជ្រៅ។',
    },
    file: 'brand/Fox.svg',
    src: '/brand/Fox.svg',
  },
  {
    key: 'night',
    en: {
      label: 'Night',
      title: 'Night ground',
      note: 'Derived transparent export',
      alt: 'The same blue and cyan fox mark on a night ground, with the tile background removed so the dark ground shows through.',
    },
    km: {
      label: 'យប់',
      title: 'ផ្ទៃយប់',
      note: 'ឯកសារបង្ហាញថ្លាដែលកកើតពីឯកសារដើម',
      alt: 'សញ្ញាកញ្ជ្រោងពណ៌ខៀវ និងខៀវខ្ចីដូចគ្នា លើផ្ទៃយប់ ដោយបានដកផ្ទៃក្បឿងចេញ ដើម្បីឱ្យផ្ទៃងងឹតបង្ហាញច្បាស់។',
    },
    file: 'public/brand-showcase/fox-transparent.svg',
    src: '/brand-showcase/fox-transparent.svg',
  },
  {
    key: 'mono',
    en: {
      label: 'Mono',
      title: 'Mono ground',
      note: 'Mono print test',
      alt: 'Single-colour black fox silhouette, the mono print test, on a plain light ground.',
    },
    km: {
      label: 'ពណ៌តែមួយ',
      title: 'ផ្ទៃពណ៌តែមួយ',
      note: 'ការសាកល្បងបោះពុម្ពពណ៌តែមួយ',
      alt: 'ស្រមោលកញ្ជ្រោងពណ៌ខ្មៅតែមួយពណ៌ ជាការសាកល្បងបោះពុម្ពពណ៌តែមួយ លើផ្ទៃភ្លឺធម្មតា។',
    },
    file: 'fox/Black.svg',
    src: '/brand-showcase/fox-mono.svg',
  },
]

/** Dark bench for the mark: the switch restyles only the ground behind the artwork. */
export default function MarkStage() {
  const [ground, setGround] = useState<GroundKey>('paper')
  const [loaded, setLoaded] = useState<Record<string, boolean>>({})
  const [failed, setFailed] = useState<Record<string, boolean>>({})
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const current = GROUNDS.find((g) => g.key === ground) ?? GROUNDS[0]
  const cur = km ? current.km : current.en

  return (
    <section className={s.stage} aria-labelledby="mark-stage-title" lang={km ? 'km' : 'en'}>
      <div className={s.wrap}>
        <div className={s.head}>
          <div>
            <p className={s.kicker}>{km ? 'ឆាកសញ្ញាសម្គាល់' : 'Mark stage'}</p>
            <h2 id="mark-stage-title" className={s.title}>
              {km ? 'សញ្ញាសម្គាល់តែមួយ លើផ្ទៃបីប្រភេទ' : 'One mark, three grounds'}
            </h2>
          </div>
          <div className={s.switch} role="group" aria-label={km ? 'ផ្ទៃឆាក' : 'Stage ground'}>
            {GROUNDS.map((g) => (
              <button
                key={g.key}
                type="button"
                className={s.switchBtn}
                aria-pressed={ground === g.key}
                onClick={() => setGround(g.key)}
              >
                {km ? g.km.label : g.en.label}
              </button>
            ))}
          </div>
        </div>

        <div className={s.bench}>
          {GROUNDS.map((g) => {
            const active = g.key === ground
            const copy = km ? g.km : g.en
            return (
              <div
                key={g.key}
                className={s.ground}
                data-ground={g.key}
                data-active={active ? 'true' : undefined}
                data-loaded={loaded[g.key] ? 'true' : undefined}
                aria-hidden={active ? undefined : true}
              >
                <div className={s.frame}>
                  {failed[g.key] ? (
                    <p className={s.missing}>
                      {km ? (
                        <>
                          រកមិនឃើញឯកសារ៖ <code>{g.file}</code>។ ផ្ទៃត្រូវទុកទទេ ជាជាងបំពេញដោយរូបជំនួស។
                        </>
                      ) : (
                        <>
                          Asset unavailable: <code>{g.file}</code>. The ground is left empty instead of filled with a substitute.
                        </>
                      )}
                    </p>
                  ) : (
                    <>
                      <span className={s.skeleton} aria-hidden="true" />
                      <Image
                        src={g.src}
                        alt={copy.alt}
                        width={1024}
                        height={1024}
                        sizes="(max-width: 640px) 260px, (max-width: 1120px) 30vw, 320px"
                        unoptimized
                        decoding="async"
                        draggable={false}
                        ref={(el) => {
                          if (el?.complete && el.naturalWidth > 0) {
                            setLoaded((prev) => (prev[g.key] ? prev : { ...prev, [g.key]: true }))
                          }
                        }}
                        onLoad={() => setLoaded((prev) => (prev[g.key] ? prev : { ...prev, [g.key]: true }))}
                        onError={() => setFailed((prev) => (prev[g.key] ? prev : { ...prev, [g.key]: true }))}
                      />
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <div className={s.foot}>
          <div className={s.fileNow}>
            <span className={s.nowLabel}>{cur.title} — {cur.note}</span>
            <CopyPath
              value={current.file}
              name={`file path ${current.file}`}
              nameKm={`ផ្លូវឯកសារ ${current.file}`}
              tone="stage"
            />
          </div>
          <p className={s.stageNote}>
            {km
              ? 'កុងតាក់ប្តូរតែផ្ទៃខាងក្រោយរូបប៉ុណ្ណោះ។ មិនដែលប្តូរពណ៌សញ្ញាសម្គាល់ឡើយ ហើយផ្ទៃនីមួយៗរក្សាស៊ុមការេដូចគ្នា។'
              : 'The switch changes only the ground behind the artwork. The mark is never recoloured, and every ground keeps the same square frame.'}
          </p>
          <p className={s.srOnly} role="status" aria-live="polite">
            {km
              ? `កំពុងបង្ហាញ ${cur.title.toLowerCase()}៖ ${cur.note} — ${current.file}។`
              : `Showing ${cur.title.toLowerCase()}: ${cur.note}, ${current.file}.`}
          </p>
        </div>
      </div>
    </section>
  )
}
