'use client'

import { useState } from 'react'
import { useRelayLang } from './relayLang'

const AVATARS = [
  { initials: 'AK', role: 'Staff SRE', bg: '#1a2744', color: '#61afef' },
  { initials: 'SR', role: 'Full Stack', bg: '#2a1a2e', color: '#c678dd' },
  { initials: 'MJ', role: 'Core Eng', bg: '#231a30', color: '#895ef6' },
  { initials: 'TL', role: 'DevOps', bg: '#2a2218', color: '#e5c07b' },
]

const COMMANDS = {
  unix: 'curl -fsSL https://rayucode.com/install | bash',
  windows: 'irm https://rayucode.com/install.ps1 | iex',
  legacyUnix: 'curl -fsSL https://rayucode.com/install-rayu-legacy.sh | bash',
  legacyWin: 'irm https://rayucode.com/install-rayu-legacy.ps1 | iex',
} as const

type Platform = keyof typeof COMMANDS

const SCRIPT_META: Record<Platform, { filename: string; href: string; summary: string }> = {
  unix: {
    filename: 'install.sh',
    href: '/install.sh',
    summary: 'Standalone Rust binary · Self-updating · ~3s install',
  },
  windows: {
    filename: 'install.ps1',
    href: '/install.ps1',
    summary: 'Standalone Rust binary · Self-updating · ~3s install',
  },
  legacyUnix: {
    filename: 'install-rayu-legacy.sh',
    href: '/install-rayu-legacy.sh',
    summary: 'Legacy Node.js v2 CLI · Upgrade anytime with rayu update',
  },
  legacyWin: {
    filename: 'install-rayu-legacy.ps1',
    href: '/install-rayu-legacy.ps1',
    summary: 'Legacy Node.js v2 CLI · Upgrade anytime with rayu update',
  },
}

export default function HeroCTA() {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [copied, setCopied] = useState(false)
  const [platform, setPlatform] = useState<Platform>('unix')

  const command = COMMANDS[platform]
  const meta = SCRIPT_META[platform]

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
      <div className="w-full rounded-[8px] border border-[#3d3a39] bg-[#101010] shadow-2xl shadow-black/80 overflow-hidden transition-all hover:border-[#895ef6]/40">
        {/* OS Platform Tabs */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-[#3d3a39] bg-[#1a1a1a] text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-[#895ef6]/70" />
            <span className="ml-2 text-[#8b949e] text-[11px] hidden sm:inline">{meta.filename}</span>
          </div>

          <div className="flex items-center gap-1" role="tablist" aria-label={km ? 'វេទិកាដំឡើង CLI' : 'CLI install platform'}>
            {(
              [
                ['unix', km ? 'macOS / Linux' : 'macOS / Linux'],
                ['windows', km ? 'Windows' : 'Windows'],
                ['legacyUnix', km ? 'Legacy (Unix)' : 'Legacy (Unix)'],
                ['legacyWin', km ? 'Legacy (Win)' : 'Legacy (Win)'],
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
                className={`px-2.5 py-1 rounded-[6px] text-xs transition-all ${
                  platform === value
                    ? 'bg-[#895ef6]/15 text-[#895ef6] border border-[#895ef6]/30 font-semibold'
                    : 'text-[#8b949e] hover:text-[#f2f2f2] hover:bg-[#101010]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Code Snippet & Copy Action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-3.5 gap-3 bg-[#101010]">
          <div className="flex items-center gap-2.5 overflow-x-auto text-sm font-mono text-[#f2f2f2]">
            <span className="text-[#895ef6] select-none font-bold">$</span>
            <code className="whitespace-nowrap tracking-tight select-all">
              {platform === 'unix' && (
                <>
                  <span className="text-[#ae8eff]">curl</span>
                  <span className="text-[#8b949e]"> -fsSL </span>
                  <span className="text-[#895ef6]">https://rayucode.com/install</span>
                  <span className="text-[#8b949e]"> | </span>
                  <span className="text-white">bash</span>
                </>
              )}
              {platform === 'windows' && (
                <>
                  <span className="text-[#ae8eff]">irm</span>
                  <span className="text-[#8b949e]"> </span>
                  <span className="text-[#895ef6]">https://rayucode.com/install.ps1</span>
                  <span className="text-[#8b949e]"> | </span>
                  <span className="text-white">iex</span>
                </>
              )}
              {platform === 'legacyUnix' && (
                <>
                  <span className="text-[#ae8eff]">curl</span>
                  <span className="text-[#8b949e]"> -fsSL </span>
                  <span className="text-[#895ef6]">https://rayucode.com/install-rayu-legacy.sh</span>
                  <span className="text-[#8b949e]"> | </span>
                  <span className="text-white">bash</span>
                </>
              )}
              {platform === 'legacyWin' && (
                <>
                  <span className="text-[#ae8eff]">irm</span>
                  <span className="text-[#8b949e]"> </span>
                  <span className="text-[#895ef6]">https://rayucode.com/install-rayu-legacy.ps1</span>
                  <span className="text-[#8b949e]"> | </span>
                  <span className="text-white">iex</span>
                </>
              )}
            </code>
          </div>

          <button
            type="button"
            onClick={copy}
            aria-label={km ? 'ចម្លងពាក្យបញ្ជាដំឡើង' : 'Copy install command'}
            className={`shrink-0 flex items-center justify-center gap-2 px-3.5 py-2 rounded-[6px] font-mono text-xs font-semibold transition-all cursor-pointer ${
              copied
                ? 'bg-[#895ef6] text-white shadow-[0_0_15px_rgba(137,94,246,0.4)]'
                : 'bg-[#1a1a1a] hover:bg-[#222222] text-[#f2f2f2] border border-[#3d3a39] hover:border-[#895ef6]/40'
            }`}
          >
            {copied ? (
              <>
                <svg className="w-3.5 h-3.5 text-[#101010]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                <span>{km ? 'បានចម្លង!' : 'Copied!'}</span>
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5 text-[#8b949e]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span>{km ? 'ចម្លង' : 'Copy'}</span>
              </>
            )}
          </button>
        </div>

        {/* Sub-footer details */}
        <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#1a1a1a] border-t border-[#3d3a39] text-[11px] font-mono text-[#8b949e]">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#895ef6]" />
            {km
              ? platform === 'unix' || platform === 'windows'
                ? 'binary Rust ឯករាជ្យ · ធ្វើបច្ចុប្បន្នភាពដោយខ្លួនឯង · ដំឡើង ~3s'
                : 'CLI Node.js v2 ចាស់ · ធ្វើបច្ចុប្បន្នភាពពេលណាក៏បានដោយ rayu update'
              : meta.summary}
          </span>
          <a
            href={meta.href}
            className="text-[#bdbdbd] hover:text-[#895ef6] underline underline-offset-2 transition-colors"
          >
            {km ? 'មើលឯកសារ →' : 'inspect script →'}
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
              className="w-8 h-8 rounded-full border-2 border-[#101010] flex items-center justify-center text-[10px] font-mono font-bold tracking-tight shadow-md"
              style={{ background: a.bg, color: a.color }}
            >
              {a.initials}
            </div>
          ))}
        </div>
        <div className="text-xs font-mono text-[#8b949e]">
          {km ? (
            <>
              ទទួលបានទំនុកចិត្តពី <span className="text-white font-semibold">វិស្វករ 2,400+ នាក់</span>{' '}
              ដែលប្រើ agent ជារៀងរាល់ថ្ងៃ
            </>
          ) : (
            <>
              Trusted by <span className="text-white font-semibold">2,400+ engineers</span> shipping
              agents daily
            </>
          )}
        </div>
      </div>
    </div>
  )
}
