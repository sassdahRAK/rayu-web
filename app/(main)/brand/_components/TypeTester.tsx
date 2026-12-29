'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { useRelayLang } from '../../components/relayLang'
import SpecimenLine from './SpecimenLine'
import s from './TypeTester.module.css'

type Tone = 'paper' | 'graphite'

const DEFAULTS = {
  latin: 'Rayu Code',
  khmer: 'រាយុកូដ',
  size: 88,
  tone: 'paper' as Tone,
  guides: false,
}

/** Live typography proof sheet: editable lines, size, tone, guides and lens. */
export default function TypeTester() {
  const [latin, setLatin] = useState(DEFAULTS.latin)
  const [khmer, setKhmer] = useState(DEFAULTS.khmer)
  const [size, setSize] = useState(DEFAULTS.size)
  const [tone, setTone] = useState<Tone>(DEFAULTS.tone)
  const [guides, setGuides] = useState(DEFAULTS.guides)
  const [fontState, setFontState] = useState<'checking' | 'ready' | 'fallback'>('checking')
  const [lang] = useRelayLang()
  const km = lang === 'km'

  useEffect(() => {
    let alive = true
    async function check() {
      if (typeof document === 'undefined' || !('fonts' in document)) {
        if (alive) setFontState('fallback')
        return
      }
      try {
        const [en, kmBrand, kmBody] = await Promise.all([
          document.fonts.load('400 16px "Rayu Custom Color"', 'Rayu'),
          document.fonts.load('400 16px "Rayu Khmer"', 'រ៉ា'),
          document.fonts.load('400 16px "Kantumruy Pro"', 'រ៉ា'),
        ])
        if (!alive) return
        const ok = en.length > 0 && kmBrand.length > 0 && kmBody.length > 0
        setFontState(ok ? 'ready' : 'fallback')
      } catch {
        if (alive) setFontState('fallback')
      }
    }
    check()
    return () => { alive = false }
  }, [])

  function reset() {
    setLatin(DEFAULTS.latin)
    setKhmer(DEFAULTS.khmer)
    setSize(DEFAULTS.size)
    setTone(DEFAULTS.tone)
    setGuides(DEFAULTS.guides)
  }

  return (
    <div className={s.tester} lang={km ? 'km' : 'en'}>
      <p className={s.fontStatus} data-state={fontState} role="status" aria-live="polite">
        {fontState === 'checking' &&
          (km
            ? 'កំពុងពិនិត្យឯកសារពុម្ពអក្សរដែលផ្ទុកក្នុងម៉ាស៊ីន…'
            : 'Checking the self-hosted font files…')}
        {fontState === 'ready' &&
          (km
            ? 'ពុម្ពអក្សរបានផ្ទុកហើយ៖ Rayu Custom Color, Rayu Khmer និង Kantumruy Pro ពី /brand។'
            : 'Fonts loaded: Rayu Custom Color, Rayu Khmer and Kantumruy Pro from /brand.')}
        {fontState === 'fallback' &&
          (km
            ? 'Rayu Custom Color ឬ Rayu Khmer មិនបានផ្ទុកទេ។ គំរូកំពុងប្រើឈុតពុម្ពអក្សរប្រព័ន្ធជំនួស អក្សរខ្លួនឯងមិនផ្លាស់ប្តូរទេ។'
            : 'Rayu Custom Color or Rayu Khmer did not load. The specimen is using system fallback stacks; the text is unchanged.')}
      </p>

      <section
        className={s.sheet}
        data-tone={tone}
        data-guides={guides ? 'true' : undefined}
        aria-label={km ? 'សន្លឹកបង្ហាញគំរូ' : 'Specimen proof sheet'}
        style={{ '--spec-size': `${size}px` } as CSSProperties}
      >
        <div className={s.sheetHead}>
          <span className={s.sheetTitle}>{km ? 'សន្លឹកបង្ហាញ' : 'Proof sheet'}</span>
          <span className={s.sheetNote}>{km ? 'មើលផ្ទាល់' : 'Live preview'}</span>
        </div>

        <div className={s.sheetBody}>
          <dl className={s.ruler}>
            <div><dt>{km ? 'ពុម្ពអក្សរ' : 'Face'}</dt><dd>Rayu Custom Color</dd></div>
            <div><dt>{km ? 'ខ្មែរ' : 'Khmer'}</dt><dd>Rayu Khmer</dd></div>
            <div><dt>{km ? 'ទម្ងន់អក្សរ' : 'Cut'}</dt><dd>Regular 400</dd></div>
            <div><dt>{km ? 'ទំហំ' : 'Size'}</dt><dd>{size} px</dd></div>
            <div><dt>{km ? 'ចន្លោះបន្ទាត់' : 'Leading'}</dt><dd>1.05 / 1.8</dd></div>
            <div>
              <dt>{km ? 'ប្រភេទផ្ទៃ' : 'Tone'}</dt>
              <dd>{tone === 'paper' ? (km ? 'ក្រដាស' : 'Paper') : km ? 'ក្រាហ្វិត' : 'Graphite'}</dd>
            </div>
            <div>
              <dt>{km ? 'បន្ទាត់ណែនាំ' : 'Guides'}</dt>
              <dd>{guides ? (km ? 'បើក' : 'On') : km ? 'បិទ' : 'Off'}</dd>
            </div>
          </dl>

          <div className={s.specimen}>
            <SpecimenLine
              id="latin"
              label={km ? 'បន្ទាត់គំរូឡាតាំង ពុម្ព Rayu Custom Color' : 'Latin specimen line, Rayu Custom Color'}
              lang="en"
              text={latin}
              size={size}
              onChange={setLatin}
              placeholder={km ? 'វាយពាក្យ ឬបន្ទាត់មួយ' : 'Type a word or line'}
              meta="Rayu Custom Color · 400"
            />
            <SpecimenLine
              id="khmer"
              label={km ? 'បន្ទាត់គំរូខ្មែរ ពុម្ព Rayu Khmer' : 'Khmer specimen line, Rayu Khmer'}
              lang="km"
              text={khmer}
              size={size}
              onChange={setKhmer}
              placeholder="សរសេរអក្សរខ្មែរ"
              meta="Rayu Khmer · 400"
            />

            <div className={s.enlarged} role="group" aria-label={km ? 'ព័ត៌មានលម្អិតពង្រីកនៅស្ងៀម' : 'Static enlarged details'}>
              <span className={s.enlargedLabel}>{km ? 'ព័ត៌មានលម្អិតពង្រីក' : 'Enlarged details'}</span>
              <span className={`${s.enlargedGlyph} ${s.enlargedEn}`} lang="en">R</span>
              <span className={`${s.enlargedGlyph} ${s.enlargedEn}`} lang="en">y</span>
              <span className={`${s.enlargedGlyph} ${s.enlargedKm}`} lang="km">រ៉ា</span>
              <span className={`${s.enlargedGlyph} ${s.enlargedKm}`} lang="km">កូ</span>
            </div>
          </div>
        </div>
      </section>

      <div className={s.controls} role="group" aria-label={km ? 'ការគ្រប់គ្រងគំរូ' : 'Specimen controls'}>
        <div className={s.control}>
          <label htmlFor="spec-latin" className={s.cLabel}>{km ? 'គំរូឡាតាំង' : 'Latin sample'}</label>
          <input
            id="spec-latin"
            className={s.cInput}
            type="text"
            value={latin}
            onChange={(event) => setLatin(event.target.value)}
            maxLength={72}
            spellCheck={false}
            autoComplete="off"
          />
        </div>
        <div className={s.control}>
          <label htmlFor="spec-khmer" className={s.cLabel}>{km ? 'គំរូខ្មែរ' : 'Khmer sample'}</label>
          <input
            id="spec-khmer"
            className={s.cInput}
            type="text"
            lang="km"
            value={khmer}
            onChange={(event) => setKhmer(event.target.value)}
            maxLength={72}
            spellCheck={false}
            autoComplete="off"
          />
        </div>
        <div className={s.control}>
          <label htmlFor="spec-size" className={s.cLabel}>
            {km ? 'ទំហំ' : 'Size'} <output htmlFor="spec-size" className={s.cValue}>{size} px</output>
          </label>
          <input
            id="spec-size"
            className={s.range}
            type="range"
            min={40}
            max={160}
            step={4}
            value={size}
            onChange={(event) => setSize(Number(event.target.value))}
          />
        </div>
        <div className={s.control}>
          <span className={s.cLabel} id="spec-tone-label">{km ? 'ប្រភេទផ្ទៃសន្លឹក' : 'Sheet tone'}</span>
          <div className={s.seg} role="group" aria-labelledby="spec-tone-label">
            <button type="button" className={s.segBtn} aria-pressed={tone === 'paper'} onClick={() => setTone('paper')}>
              {km ? 'ក្រដាស' : 'Paper'}
            </button>
            <button type="button" className={s.segBtn} aria-pressed={tone === 'graphite'} onClick={() => setTone('graphite')}>
              {km ? 'ក្រាហ្វិត' : 'Graphite'}
            </button>
          </div>
        </div>
        <div className={s.control}>
          <span className={s.cLabel} id="spec-guides-label">{km ? 'បន្ទាត់ណែនាំគោល' : 'Baseline guides'}</span>
          <div className={s.seg} role="group" aria-labelledby="spec-guides-label">
            <button type="button" className={s.segBtn} aria-pressed={guides} onClick={() => setGuides((value) => !value)}>
              {km ? 'បន្ទាត់ណែនាំគោល' : 'Baseline guides'}
            </button>
          </div>
        </div>
        <div className={`${s.control} ${s.controlEnd}`}>
          <button type="button" className={s.resetBtn} onClick={reset}>
            {km ? 'កំណត់មកលំនាំដើមវិញ' : 'Reset defaults'}
          </button>
        </div>
      </div>
    </div>
  )
}
