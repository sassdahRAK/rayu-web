'use client'

import { useState } from 'react'

const AVATARS = [
  { initials: 'AK', bg: '#1a2744', color: '#61afef' },
  { initials: 'SR', bg: '#2a1a2e', color: '#c678dd' },
  { initials: 'MJ', bg: '#1a2a1a', color: '#00FF88' },
  { initials: 'TL', bg: '#2a2218', color: '#e5c07b' },
]

/**
 * One command for every machine. The installer downloads the pre-bundled CLI
 * (and a private Node runtime if the machine has none), so it does not depend
 * on the visitor's Node/npm version or on write access to a global npm prefix —
 * the two things that made `npm install -g` fail differently on every computer.
 */
const UNIX_COMMAND = 'curl -fsSL https://rayucode.com/install | bash'
const WINDOWS_COMMAND = 'irm https://rayucode.com/install.ps1 | iex'

type Platform = 'unix' | 'windows'

export default function HeroCTA() {
  const [copied, setCopied] = useState(false)
  const [platform, setPlatform] = useState<Platform>('unix')

  const command = platform === 'unix' ? UNIX_COMMAND : WINDOWS_COMMAND

  function copy() {
    navigator.clipboard.writeText(command).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      },
      () => {
        // Clipboard is unavailable over plain http or when the user denied
        // permission — the command is visible on the button, so say nothing.
      },
    )
  }

  return (
    <>
      <button
        onClick={copy}
        className="btn-terminal cursor-pointer flex items-center gap-2"
        title="Click to copy"
        aria-label={`Copy install command: ${command}`}
      >
        <span className="truncate">{copied ? '✓ Copied!' : `$ ${command}`}</span>
        <span aria-hidden="true" className="text-[0.75rem] opacity-50">
          {copied ? '' : '⎘'}
        </span>
      </button>

      <div
        className="flex items-center gap-3 mt-3 text-[0.8rem]"
        role="group"
        aria-label="Choose your operating system"
      >
        {(
          [
            ['unix', 'macOS / Linux'],
            ['windows', 'Windows'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setPlatform(value)
              setCopied(false)
            }}
            aria-pressed={platform === value}
            className={`cursor-pointer px-2 py-1 rounded transition-opacity ${
              platform === value
                ? 'text-white opacity-100 underline underline-offset-4'
                : 'text-[var(--text)] opacity-55 hover:opacity-85'
            }`}
          >
            {label}
          </button>
        ))}
        <a
          href="/install.sh"
          className="text-[var(--text)] opacity-55 hover:opacity-85 underline underline-offset-4"
        >
          read the script
        </a>
      </div>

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
