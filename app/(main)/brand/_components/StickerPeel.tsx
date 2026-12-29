'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRelayLang } from '../../components/relayLang'
import s from './StickerPeel.module.css'

/**
 * One optional paper-cut fox sticker (React Bits sticker-peel reference).
 * A real button: click, Enter or Space peels it once and back; no drag needed.
 * Under reduced motion the peeled and placed states switch without a transition.
 */
export default function StickerPeel() {
  const [peeled, setPeeled] = useState(false)
  const [lang] = useRelayLang()
  const km = lang === 'km'

  return (
    <div className={s.card} data-peeled={peeled ? 'true' : undefined} lang={km ? 'km' : 'en'}>
      <p className={s.kicker}>{km ? 'ការសិក្សាស្ទីករ' : 'Sticker study'}</p>
      <div className={s.bench}>
        <p className={s.note} id="sticker-backing-note">
          {km
            ? 'សម្រាប់ឱកាសបង្រៀនតែប៉ុណ្ណោះ៖ ការចាប់ផ្តើមដំបូង ការសង្ខេប ស្ថានភាពទទេ និងការគាំទ្រ។'
            : 'For teaching moments only: first runs, recaps, empty states and support.'}
        </p>
        <button
          type="button"
          className={s.stickerBtn}
          aria-pressed={peeled}
          aria-describedby="sticker-backing-note"
          aria-label={
            km
              ? peeled
                ? 'បិទស្ទីករកញ្ជ្រោងត្រឡប់ទៅផ្ទៃដើមវិញ'
                : 'លាស្ទីករកញ្ជ្រោងចេញពីផ្ទៃដើម'
              : peeled
                ? 'Place the fox sticker back on its backing'
                : 'Peel the fox sticker off its backing'
          }
          onClick={() => setPeeled((value) => !value)}
        >
          <span className={s.stickerArt} aria-hidden="true">
            <Image
              src="/brand-showcase/fox-companion.svg"
              alt=""
              width={1000}
              height={1600}
              sizes="156px"
              unoptimized
              draggable={false}
              loading="lazy"
            />
          </span>
          <span className={s.curl} aria-hidden="true" />
        </button>
      </div>
      <p className={s.hint} aria-hidden="true">
        {km
          ? peeled
            ? 'លារួច — ចុចម្តងទៀតដើម្បីបិទត្រឡប់វិញ។'
            : 'ចុចលើស្ទីករដើម្បីលាវា។'
          : peeled
            ? 'Peeled — press again to put it back.'
            : 'Press the sticker to peel it.'}
      </p>
      <span className={s.srOnly} role="status" aria-live="polite">
        {km
          ? peeled
            ? 'បានលាស្ទីករ។ ចំណាំនៅខាងក្រោយត្រូវបានបង្ហាញ។'
            : 'បានបិទស្ទីករត្រឡប់ទៅផ្ទៃដើមវិញ។'
          : peeled
            ? 'Sticker peeled. The note on the backing is revealed.'
            : 'Sticker placed back on its backing.'}
      </span>
    </div>
  )
}
