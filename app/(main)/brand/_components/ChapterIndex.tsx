'use client'

import { useEffect, useState } from 'react'
import { useRelayLang } from '../../components/relayLang'
import s from './ChapterIndex.module.css'

type Item = { id: string; n: string; title: string; titleKm: string }

/** Desktop sticky chapter index that becomes a horizontal chip row on phones. */
export default function ChapterIndex({ items }: { items: readonly Item[] }) {
  const [active, setActive] = useState(items[0]?.id ?? '')
  const [lang] = useRelayLang()
  const km = lang === 'km'

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null)
    if (!sections.length) return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: '-16% 0px -70% 0px', threshold: 0 },
    )
    sections.forEach((section) => io.observe(section))
    return () => io.disconnect()
  }, [items])

  return (
    <nav className={s.index} aria-label={km ? 'ជំពូក' : 'Chapters'} lang={km ? 'km' : 'en'}>
      <ol className={s.list}>
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className={s.item}
              aria-current={active === item.id ? 'true' : undefined}
            >
              <span className={s.n} aria-hidden="true">{item.n}</span>
              <span>{km ? item.titleKm : item.title}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
