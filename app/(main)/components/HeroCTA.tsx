'use client'

import { useState } from 'react'

const AVATARS = [
  { initials: 'AK', role: 'Staff SRE', bg: '#1a2744', color: '#61afef' },
  { initials: 'SR', role: 'Full Stack', bg: '#2a1a2e', color: '#c678dd' },
  { initials: 'MJ', role: 'Core Eng', bg: '#1a2a1a', color: '#00FF88' },
  { initials: 'TL', role: 'DevOps', bg: '#2a2218', color: '#e5c07b' },
]

const COMMANDS = {
  unix: 'curl -fsSL https://rayucode.com/install | bash',
  windows: 'irm https://rayucode.com/install.ps1 | iex',
  npm: 'npm install -g rayu-cli',
}

type Platform = 'unix' | 'windows' | 'npm'

export default function HeroCTA() {
  const [copied, setCopied] = useState(false)
  const [platform, setPlatform] = useState<Platform>('unix')

  const command = COMMANDS[platform]

  function copy() {
    navigator.clipboard.writeText(command).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2200)
      },
      () => {},
    )
  }

  return (
    <div className="w-full max-w-xl flex flex-col items-start">
      {/* Terminal Box */}
      <div className="w-full rounded-xl border border-white/10 bg-[#080d14]/90 backdrop-blur-md shadow-2xl shadow-black/60 overflow-hidden transition-all hover:border-emerald-500/40">
        {/* OS Platform Tabs */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.08] bg-[#030507]/60 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
            <span className="ml-2 text-slate-500 text-[11px] hidden sm:inline">install.sh</span>
          </div>

          <div className="flex items-center gap-1" role="tablist">
            {(
              [
                ['unix', 'macOS / Linux'],
                ['windows', 'Windows'],
                ['npm', 'npm'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={platform === value}
                onClick={() => {
                  setPlatform(value)
                  setCopied(false)
                }}
                className={`px-2.5 py-1 rounded text-xs transition-all ${
                  platform === value
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Code Snippet & Copy Action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-3.5 gap-3">
          <div className="flex items-center gap-2.5 overflow-x-auto text-sm font-mono text-slate-200">
            <span className="text-emerald-400 select-none font-bold">$</span>
            <code className="whitespace-nowrap tracking-tight select-all">
              {platform === 'unix' && (
                <>
                  <span className="text-sky-400">curl</span>
                  <span className="text-slate-400"> -fsSL </span>
                  <span className="text-emerald-300">https://rayucode.com/install</span>
                  <span className="text-slate-400"> | </span>
                  <span className="text-amber-300">bash</span>
                </>
              )}
              {platform === 'windows' && (
                <>
                  <span className="text-sky-400">irm</span>
                  <span className="text-slate-400"> </span>
                  <span className="text-emerald-300">https://rayucode.com/install.ps1</span>
                  <span className="text-slate-400"> | </span>
                  <span className="text-amber-300">iex</span>
                </>
              )}
              {platform === 'npm' && (
                <>
                  <span className="text-sky-400">npm</span>
                  <span className="text-slate-400"> install -g </span>
                  <span className="text-emerald-300">rayu-cli</span>
                </>
              )}
            </code>
          </div>

          <button
            type="button"
            onClick={copy}
            aria-label="Copy install command"
            className={`shrink-0 flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg font-mono text-xs font-semibold transition-all cursor-pointer ${
              copied
                ? 'bg-emerald-500 text-[#030507] shadow-[0_0_15px_rgba(0,255,136,0.4)]'
                : 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/10 hover:border-emerald-500/40'
            }`}
          >
            {copied ? (
              <>
                <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span>Copied!</span>
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        {/* Sub-footer details */}
        <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#030507]/40 border-t border-white/[0.04] text-[11px] font-mono text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-emerald-400" />
            Standalone binary &middot; Self-updating &middot; ~3s install
          </span>
          <a
            href="/install.sh"
            className="text-slate-400 hover:text-emerald-400 underline underline-offset-2 transition-colors"
          >
            inspect script &rarr;
          </a>
        </div>
      </div>

      {/* Social Proof */}
      <div className="flex items-center gap-3.5 mt-6">
        <div className="flex items-center -space-x-2">
          {AVATARS.map((a, i) => (
            <div
              key={i}
              title={`${a.initials} · ${a.role}`}
              className="w-8 h-8 rounded-full border-2 border-[#030507] flex items-center justify-center text-[10px] font-mono font-bold tracking-tight shadow-md"
              style={{ background: a.bg, color: a.color }}
            >
              {a.initials}
            </div>
          ))}
        </div>
        <div className="text-xs font-mono text-slate-400">
          Trusted by <span className="text-white font-semibold">2,400+ engineers</span> shipping agents daily
        </div>
      </div>
    </div>
  )
}
