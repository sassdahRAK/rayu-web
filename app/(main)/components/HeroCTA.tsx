'use client'

import { useState } from 'react'

const AVATARS = [
  { initials: 'AK', bg: '#1a2744', color: '#61afef' },
  { initials: 'SR', bg: '#2a1a2e', color: '#c678dd' },
  { initials: 'MJ', bg: '#1a2a1a', color: '#00FF88' },
  { initials: 'TL', bg: '#2a2218', color: '#e5c07b' },
]

export default function HeroCTA() {
  const [copied, setCopied] = useState(false)

  function copy() {
    navigator.clipboard.writeText('npm install -g @rayu-dev/rayu-cli').then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <>
      <button
        onClick={copy}
        className="btn-terminal cursor-pointer flex items-center gap-2"
        title="Click to copy"
      >
        {copied ? '✓ Copied!' : '$ npm install -g @rayu-dev/rayu-cli'}
        <span className="text-[0.75rem] opacity-50">{copied ? '' : '⎘'}</span>
      </button>

      {/* Social proof */}
      <div className="flex items-center gap-3 mt-12">
        <div className="flex items-center">
          {AVATARS.map((a, i) => (
            <div
              key={i}
              className="w-8 h-8 rounded-full border-2 border-[#030507] flex items-center justify-center text-[0.65rem] font-bold font-['Inter',sans-serif] tracking-[0.5px]"
              style={{ background: a.bg, color: a.color, marginLeft: i === 0 ? 0 : -10 }}
            >
              {a.initials}
            </div>
          ))}
        </div>
        <span className="text-[0.9rem] text-[var(--text)] opacity-65">
          Used by <strong className="text-white font-semibold">2,400+ engineers</strong> shipping agents today
        </span>
      </div>
    </>
  )
}
