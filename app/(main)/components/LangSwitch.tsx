'use client'

import { useRelayLang, type ChromeText } from './relayLang'

/**
 * EN / ខ្មែរ segmented switch for the shared chrome. Each language is its own
 * button with aria-pressed; the Khmer label carries lang="km" so it shapes in
 * Kantumruy Pro and is read with a Khmer voice. The choice persists in
 * localStorage["rayu-lang"] (see relayLang.ts).
 */
export default function LangSwitch({
  text,
  className = '',
}: {
  text: ChromeText
  className?: string
}) {
  const [lang, setLang] = useRelayLang()
  return (
    <div
      className={`lang-seg${className ? ` ${className}` : ''}`}
      role="group"
      aria-label={text.language}
      {...(lang === 'km' ? { lang: 'km' as const } : {})}
    >
      <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
        {text.langEn}
      </button>
      <button type="button" lang="km" aria-pressed={lang === 'km'} onClick={() => setLang('km')}>
        {text.langKm}
      </button>
    </div>
  )
}
