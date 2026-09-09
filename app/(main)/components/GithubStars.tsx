'use client'

import { useEffect, useState } from 'react'

const REPO = 'Choeng-Rayu/rayu-cli'
const GITHUB_API = `https://api.github.com/repos/${REPO}`

function formatStars(count: number): string {
  if (count >= 1000) {
    return (count / 1000).toFixed(count >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k'
  }
  return count.toLocaleString()
}

export default function GithubStars() {
  const [stars, setStars] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false

    async function fetchStars() {
      try {
        const res = await fetch(GITHUB_API, {
          headers: { Accept: 'application/vnd.github.v3+json' },
        })
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled) setStars(data.stargazers_count ?? null)
      } catch {
        // silently fail — stars are non-critical
      }
    }

    fetchStars()
    return () => { cancelled = true }
  }, [])

  return (
    <a
      href={`https://github.com/${REPO}`}
      target="_blank"
      rel="noopener noreferrer"
      className="h-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-[6px] border border-[#3d3a39] bg-[#1a1a1a] hover:bg-[#222222] hover:border-[#00d992]/60 text-[#bdbdbd] hover:text-white transition-all text-xs sm:text-sm font-mono group cursor-pointer shadow-sm"
      title="Star Choeng-Rayu/rayu-cli on GitHub"
    >
      <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" className="text-[#8b949e] group-hover:text-white transition-colors shrink-0">
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
      </svg>
      <span className="text-[#00d992] group-hover:scale-110 transition-transform text-xs">★</span>
      <span className="font-semibold text-[#f2f2f2] group-hover:text-white text-xs sm:text-sm">
        {stars !== null ? formatStars(stars) : 'Star'}
      </span>
    </a>
  )
}

