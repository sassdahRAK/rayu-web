'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
import Image from 'next/image'
import { useRelayLang } from '../../components/relayLang'
import CopyPath from './CopyPath'
import StickerPeel from './StickerPeel'
import s from './MascotStage.module.css'

type Cast = {
  key: 'fox' | 'female' | 'male'
  en: {
    tab: string
    tabNote: string
    name: string
    blurb: string
    posterAlt: string
    posterNote: string
    fileNotes: string[]
  }
  km: {
    tab: string
    tabNote: string
    name: string
    blurb: string
    posterAlt: string
    posterNote: string
    fileNotes: string[]
  }
  poster: { src: string; path: string }
  files: { path: string }[]
}

const CAST: Cast[] = [
  {
    key: 'fox',
    en: {
      tab: 'Arctic fox',
      tabNote: 'The guide',
      name: 'Arctic fox — the guide',
      blurb:
        'The single guide character on product surfaces. It appears where a page teaches or helps a first run, points to the next action, and never adds a second accent.',
      posterAlt:
        'Arctic fox mascot in a navy and blue hoodie with a fox shield, waving one gloved hand and smiling, with white fur, blue-tipped ears and a large blue-tipped tail.',
      posterNote: 'poster, 864 × 960 — shown here',
      fileNotes: ['rig, about 4 MB — not requested', '2D illustration, 864 × 1152'],
    },
    km: {
      tab: 'កញ្ជ្រោងអាកទិក',
      tabNote: 'អ្នកនាំផ្លូវ',
      name: 'កញ្ជ្រោងអាកទិក — អ្នកនាំផ្លូវ',
      blurb:
        'តួអង្គអ្នកនាំផ្លូវតែមួយគត់លើផ្ទៃផលិតផល។ វាលេចឡើងនៅកន្លែងដែលទំព័របង្រៀន ឬជួយដល់ការចាប់ផ្តើមដំបូង ចង្អុលទៅសកម្មភាពបន្ទាប់ ហើយមិនបន្ថែមពណ៌សង្កត់ទីពីរឡើយ។',
      posterAlt:
        'ម៉ាស្កូតកញ្ជ្រោងអាកទិកក្នុងអាវដាក់ក្បាលពណ៌ខៀវជ្រៅ និងខៀវ មានខែលកញ្ជ្រោង កំពុងគ្រវីដៃមួយដែលពាក់ស្រោមដៃ និងញញឹម មានរោមពណ៌ស ត្រចៀកចុងពណ៌ខៀវ និងកន្ទុយធំចុងពណ៌ខៀវ។',
      posterNote: 'ផ្ទាំងរូប 864 × 960 — បង្ហាញនៅទីនេះ',
      fileNotes: ['គ្រោងឆ្អឹង 3D ប្រហែល 4 MB — មិនមានការស្នើសុំទេ', 'រូបភាព 2D 864 × 1152'],
    },
    poster: {
      src: '/brand-showcase/rayu-still.webp',
      path: 'mascot/avatar-3d/assets/rayu-still.webp',
    },
    files: [
      { path: 'mascot/avatar-3d/assets/rayu.glb' },
      { path: 'mascot/rayu-mascot.png' },
    ],
  },
  {
    key: 'female',
    en: {
      tab: 'Blue Wolf, female',
      tabNote: 'Athlete study',
      name: 'Blue Wolf — female athlete',
      blurb:
        'One of two Blue Wolf athletes kept for the mascot room. Neither Blue Wolf nor the human-style studies appear on product or service surfaces.',
      posterAlt:
        'Full-body illustration of the female Blue Wolf athlete: white fur with blue ears and tail, a teal and white cropped jacket over a black top, dark pleated skirt and trainers.',
      posterNote: 'reference sheet, 420 × 1047 — shown here',
      fileNotes: ['rig, about 13 MB — not requested'],
    },
    km: {
      tab: 'Blue Wolf ស្រី',
      tabNote: 'ការសិក្សាអត្តពលិកា',
      name: 'Blue Wolf — អត្តពលិកាស្រី',
      blurb:
        'អត្តពលិកាស្រីម្នាក់ក្នុងចំណោមអត្តពលិកាពីររូបរបស់ Blue Wolf ដែលរក្សាទុកក្នុងបន្ទប់ម៉ាស្កូត។ ទាំង Blue Wolf និងការសិក្សាបែបមនុស្សមិនលេចឡើងលើផ្ទៃផលិតផល ឬសេវាកម្មណាមួយឡើយ។',
      posterAlt:
        'រូបភាពពេញខ្លួនរបស់អត្តពលិកាស្រី Blue Wolf៖ រោមពណ៌ស ត្រចៀក និងកន្ទុយពណ៌ខៀវ អាវខ្លីពណ៌បៃតងខ្ចី និងស ពីលើអាវខ្មៅ សំពត់ជ្រុងពណ៌ខ្មៅ និងស្បែកជើងពណ៌ខៀវ។',
      posterNote: 'សន្លឹកយោង 420 × 1047 — បង្ហាញនៅទីនេះ',
      fileNotes: ['គ្រោងឆ្អឹង 3D ប្រហែល 13 MB — មិនមានការស្នើសុំទេ'],
    },
    poster: {
      src: '/brand-showcase/blue-wolf-female.jpg',
      path: 'mascot/blue-wolf-3d/assets/wolf-reference.jpg',
    },
    files: [{ path: 'mascot/blue-wolf-3d/assets/blue-wolf.glb' }],
  },
  {
    key: 'male',
    en: {
      tab: 'Blue Wolf, male',
      tabNote: 'Athlete study',
      name: 'Blue Wolf — male athlete',
      blurb:
        'The second Blue Wolf athlete, drawn as a turnaround study. Both rigs stay unpublished in this room until licensing review clears them.',
      posterAlt:
        'Full-body illustration of the male Blue Wolf athlete: white fur with blue ears and tail, blue athletic shorts, gloves and trainers.',
      posterNote: 'reference sheet, 400 × 974 — shown here',
      fileNotes: ['rig, about 11 MB — not requested'],
    },
    km: {
      tab: 'Blue Wolf ប្រុស',
      tabNote: 'ការសិក្សាអត្តពលិកា',
      name: 'Blue Wolf — អត្តពលិកាប្រុស',
      blurb:
        'អត្តពលិកាប្រុសទីពីររបស់ Blue Wolf គូរជាការសិក្សាពីច្រើនទិស។ គ្រោងឆ្អឹង 3D ទាំងពីរនៅតែមិនបានបង្ហាញក្នុងបន្ទប់នេះ រហូតដល់ការពិនិត្យអាជ្ញាបណ្ណអនុម័ត។',
      posterAlt:
        'រូបភាពពេញខ្លួនរបស់អត្តពលិកាប្រុស Blue Wolf៖ រោមពណ៌ស ត្រចៀក និងកន្ទុយពណ៌ខៀវ ខោកីឡាពណ៌ខៀវ មដាប់ដៃ និងស្បែកជើងពណ៌ខៀវ។',
      posterNote: 'សន្លឹកយោង 400 × 974 — បង្ហាញនៅទីនេះ',
      fileNotes: ['គ្រោងឆ្អឹង 3D ប្រហែល 11 MB — មិនមានការស្នើសុំទេ'],
    },
    poster: {
      src: '/brand-showcase/blue-wolf-male.jpg',
      path: 'mascot/blue-wolf-3d/assets/male-reference.jpg',
    },
    files: [{ path: 'mascot/blue-wolf-3d/assets/blue-wolf-male.glb' }],
  },
]

/** Poster-first cast stage with an ARIA tablist and an optional fox sticker. */
export default function MascotStage() {
  const [active, setActive] = useState(0)
  const [loaded, setLoaded] = useState<Record<string, boolean>>({})
  const [failed, setFailed] = useState<Record<string, boolean>>({})
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const cast = CAST[active]
  const copy = km ? cast.km : cast.en

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = -1
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % CAST.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + CAST.length) % CAST.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = CAST.length - 1
    if (next < 0) return
    event.preventDefault()
    setActive(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <section className={s.stage} aria-labelledby="cast-stage-title" lang={km ? 'km' : 'en'}>
      <div className={s.wrap}>
        <div className={s.head}>
          <div>
            <p className={s.kicker}>{km ? 'ឆាកតួអង្គ' : 'Cast stage'}</p>
            <h2 id="cast-stage-title" className={s.title}>
              {km ? 'មើលគំរូផ្ទាំងរូប ខណៈគ្រោងឆ្អឹង 3D បិទ' : 'Poster previews, rigs offline'}
            </h2>
          </div>
          <p className={s.headStatus}>
            <span className={s.statusDot} aria-hidden="true" />
            {km
              ? 'គ្មាន WebGL គ្មានការចាក់ស្វ័យប្រវត្តិ — មិនមានការស្នើសុំឯកសារ GLB ពេលបើកទំព័រទេ'
              : 'No WebGL, no autoplay — GLB files are not requested on load'}
          </p>
        </div>

        <div className={s.grid}>
          <div className={s.tabsCol}>
            <div className={s.tablist} role="tablist" aria-label={km ? 'តួអង្គម៉ាស្កូត' : 'Mascot cast'}>
              {CAST.map((item, index) => {
                const selected = index === active
                const itemCopy = km ? item.km : item.en
                return (
                  <button
                    key={item.key}
                    ref={(el) => { tabRefs.current[index] = el }}
                    type="button"
                    role="tab"
                    id={`cast-tab-${item.key}`}
                    aria-selected={selected}
                    aria-controls="cast-panel"
                    tabIndex={selected ? 0 : -1}
                    className={s.tab}
                    onClick={() => setActive(index)}
                    onKeyDown={(event) => onTabKeyDown(event, index)}
                  >
                    <span className={s.tabName}>{itemCopy.tab}</span>
                    <span className={s.tabNote}>{itemCopy.tabNote}</span>
                  </button>
                )
              })}
            </div>
            <p className={s.tabHint}>
              {km ? 'ប្រើគ្រាប់ចុចព្រួញដើម្បីប្តូររវាងតួអង្គ។' : 'Arrow keys move between cast members.'}
            </p>
          </div>

          <div
            className={s.panelCol}
            id="cast-panel"
            role="tabpanel"
            aria-labelledby={`cast-tab-${cast.key}`}
          >
            <div className={s.posterFrame}>
              {failed[cast.key] ? (
                <p className={s.posterMissing}>
                  {km ? (
                    <>
                      រកមិនឃើញផ្ទាំងរូប៖ <code>{cast.poster.path}</code>។ មិនមានការជំនួសតួអង្គទេ។
                    </>
                  ) : (
                    <>
                      Poster unavailable: <code>{cast.poster.path}</code>. The cast is not substituted.
                    </>
                  )}
                </p>
              ) : (
                <>
                  <span className={s.posterSkeleton} aria-hidden="true" data-loaded={loaded[cast.key] ? 'true' : undefined} />
                  <Image
                    key={cast.key}
                    src={cast.poster.src}
                    alt={copy.posterAlt}
                    width={cast.key === 'fox' ? 864 : cast.key === 'female' ? 420 : 400}
                    height={cast.key === 'fox' ? 960 : cast.key === 'female' ? 1047 : 974}
                    sizes="(max-width: 640px) calc(100vw - 40px), (max-width: 760px) calc(100vw - 64px), (max-width: 1020px) calc(97vw - 314px), (max-width: 1200px) calc(94vw - 528px), 600px"
                    decoding="async"
                    draggable={false}
                    ref={(el) => {
                      if (el?.complete && el.naturalWidth > 0) {
                        setLoaded((prev) => (prev[cast.key] ? prev : { ...prev, [cast.key]: true }))
                      }
                    }}
                    onLoad={() => setLoaded((prev) => (prev[cast.key] ? prev : { ...prev, [cast.key]: true }))}
                    onError={() => setFailed((prev) => (prev[cast.key] ? prev : { ...prev, [cast.key]: true }))}
                  />
                </>
              )}
            </div>

            <div className={s.panelMeta}>
              <h3 className={s.castName}>{copy.name}</h3>
              <p className={s.blurb}>{copy.blurb}</p>
              <ul className={s.files}>
                <li className={s.fileRow}>
                  <CopyPath
                    value={cast.poster.path}
                    name={`file path ${cast.poster.path}`}
                    nameKm={`ផ្លូវឯកសារ ${cast.poster.path}`}
                    tone="stage"
                  />
                  <span className={s.fileNote}>{copy.posterNote}</span>
                </li>
                {cast.files.map((file, index) => (
                  <li key={file.path} className={s.fileRow}>
                    <CopyPath
                      value={file.path}
                      name={`file path ${file.path}`}
                      nameKm={`ផ្លូវឯកសារ ${file.path}`}
                      tone="stage"
                    />
                    <span className={s.fileNote}>{copy.fileNotes[index]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className={s.stickerCol} aria-label={km ? 'ការសិក្សាស្ទីករកញ្ជ្រោង' : 'Fox sticker study'}>
            <StickerPeel />
          </aside>
        </div>
      </div>
    </section>
  )
}
