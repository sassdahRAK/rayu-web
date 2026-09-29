'use client'

import { useState } from 'react'

/**
 * /download — the installation page.
 *
 * Two ways to get Rayu, side by side:
 *  - VS Code extension: the `vscode:extension/RayuCode.rayucode` protocol link
 *    opens the user's local VS Code with the extension ready to install in
 *    one click. Marketplace URL + `code --install-extension` as fallbacks.
 *  - CLI: the same platform-tabbed one-liners as the homepage hero
 *    (shell script, PowerShell, npm).
 */

const VSCODE_PROTOCOL_URL = 'vscode:extension/RayuCode.rayucode'
const VSCODE_MARKETPLACE_URL =
  'https://marketplace.visualstudio.com/items?itemName=RayuCode.rayucode'
const VSCODE_CLI_COMMAND = 'code --install-extension RayuCode.rayucode'

const CLI_COMMANDS = {
  unix: 'curl -fsSL https://rayucode.com/install | bash',
  windows: 'irm https://rayucode.com/install.ps1 | iex',
  npm: 'npm install -g @rayu-dev/rayu-cli',
} as const

type CliPlatform = keyof typeof CLI_COMMANDS

const NEXT_STEPS = [
  {
    num: '01',
    title: 'Install',
    desc: 'One-click the VS Code extension above, or paste the CLI one-liner into your terminal. ~3 seconds, no manual PATH setup.',
    code: '✓ rayu-cli installed (v2.0.14)',
  },
  {
    num: '02',
    title: 'Authenticate',
    desc: 'Sign in with your Rayu account to use hosted credits, or bring your own provider keys with /login and /connect.',
    code: '$ rayu\n> /login\n→ opens rayucode.com/cli-login',
  },
  {
    num: '03',
    title: 'Start Building',
    desc: 'Open Rayu in your terminal or the VS Code panel, pick a model with /model, and let the agents ship your next PR.',
    code: '$ rayu\n> build the billing page',
  },
]

export default function DownloadPage() {
  const [cliPlatform, setCliPlatform] = useState<CliPlatform>('unix')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopiedKey(key)
        setTimeout(() => setCopiedKey(null), 2200)
      },
      () => {},
    )
  }

  const cliCommand = CLI_COMMANDS[cliPlatform]

  return (
    <main className="relative w-full text-slate-100 overflow-hidden">
      {/* Hero */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-16">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[300px] bg-[#00d992]/[0.07] blur-[140px] rounded-full pointer-events-none -z-10" />

        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#1a1a1a] border border-[#3d3a39] text-xs font-mono text-[#00d992] shadow-sm mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00d992] animate-pulse" />
            <span className="tracking-[2px] uppercase font-semibold text-[11px]">INSTALLATION</span>
          </div>

          <h1 className="text-[clamp(2rem,5.5vw,3.5rem)] font-normal tracking-[-0.65px] text-white leading-[1.08] sm:leading-[1.12]">
            Get Rayu Running in{' '}
            <span className="text-gradient">
              Under a Minute.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[#bdbdbd] leading-relaxed mt-5">
            Install the VS Code extension directly into your editor with one click, or grab the
            standalone CLI for your terminal. Same agent, same models, same tools — pick your
            surface.
          </p>
        </div>

        {/* Two install cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-14">
          {/* ─── VS Code Extension Card ─── */}
          <div className="relative rounded-[8px] border border-[#00d992]/50 bg-[#101010] p-6 sm:p-8 shadow-[0_0_30px_rgba(0,217,146,0.10)] flex flex-col">
            {/* Featured marker */}
            <div className="absolute -top-3 left-6 px-3 py-1 rounded-full bg-[#00d992] text-[#101010] text-[11px] font-mono font-bold tracking-[1.5px] uppercase">
              One-Click
            </div>

            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                {/* VS Code glyph */}
                <div className="w-11 h-11 rounded-[8px] bg-[#1a1a1a] border border-[#3d3a39] flex items-center justify-center">
                  <svg className="w-6 h-6 text-[#00d992]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 6.5L3 9v6l5.5 2.5M15.5 5L21 8v8l-5.5 3-5.5-2.5V7.5L15.5 5zM3 9l12.5-4M3 15l12.5 4" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-white tracking-[-0.6px]">
                    VS Code Extension
                  </h2>
                  <p className="text-xs font-mono text-[#8b949e] mt-0.5">
                    RayuCode.rayucode &middot; Marketplace
                  </p>
                </div>
              </div>
              <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#00d992]/10 text-[#00d992] border border-[#00d992]/30 shrink-0">
                ◈ Recommended
              </span>
            </div>

            <p className="text-sm text-[#bdbdbd] leading-relaxed mb-6">
              The full Rayu agent inside your editor — chat panel, inline diffs, multi-model
              routing, and 600+ MCP tools, no terminal required.
            </p>

            {/* Primary: one-click install via vscode: protocol */}
            <a
              href={VSCODE_PROTOCOL_URL}
              className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-[6px] bg-[#00d992] hover:bg-[#2fd6a1] text-[#101010] font-semibold text-sm sm:text-base transition-all shadow-[0_0_20px_rgba(0,217,146,0.3)] hover:shadow-[0_0_30px_rgba(0,217,146,0.5)] cursor-pointer"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0l-4-4m4 4l4-4M4 20h16" />
              </svg>
              <span>Install in VS Code</span>
            </a>

            <p className="text-[11px] font-mono text-[#8b949e] text-center mt-2.5 leading-relaxed">
              Opens VS Code on your machine with the extension ready to install.
            </p>

            {/* Secondary actions */}
            <div className="flex flex-wrap items-center gap-3 mt-5">
              <a
                href={VSCODE_MARKETPLACE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-[6px] bg-[#1a1a1a] hover:bg-[#222222] text-[#f2f2f2] border border-[#3d3a39] hover:border-[#00d992]/40 font-mono font-medium text-xs sm:text-sm transition-all cursor-pointer"
              >
                View on Marketplace &rarr;
              </a>
              <button
                type="button"
                onClick={() => copy(VSCODE_CLI_COMMAND, 'vscode-cli')}
                className={`flex items-center gap-2 min-w-0 max-w-full px-4 py-2.5 rounded-[6px] font-mono text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  copiedKey === 'vscode-cli'
                    ? 'bg-[#00d992] text-[#101010]'
                    : 'bg-[#1a1a1a] hover:bg-[#222222] text-[#f2f2f2] border border-[#3d3a39] hover:border-[#00d992]/40'
                }`}
              >
                {copiedKey === 'vscode-cli' ? (
                  <span>Copied!</span>
                ) : (
                  <span className="text-[#8b949e] flex items-center gap-2 min-w-0">
                    <span className="text-[#00d992] select-none font-bold shrink-0">$ </span>
                    <span className="truncate">{VSCODE_CLI_COMMAND}</span>
                  </span>
                )}
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-[#3d3a39] text-[11px] font-mono text-[#8b949e] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00d992]" />
              Requires VS Code 1.85+ &middot; Auto-updates from the Marketplace
            </div>
          </div>

          {/* ─── CLI Card ─── */}
          <div className="rounded-[8px] border border-[#3d3a39] bg-[#101010] p-6 sm:p-8 flex flex-col hover:border-[#3d3a39]/80 transition-all">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-[8px] bg-[#1a1a1a] border border-[#3d3a39] flex items-center justify-center">
                  <svg className="w-6 h-6 text-[#00d992]" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l6-5-6-5M12 19h8" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-white tracking-[-0.6px]">Rayu CLI</h2>
                  <p className="text-xs font-mono text-[#8b949e] mt-0.5">
                    Standalone binary &middot; Terminal
                  </p>
                </div>
              </div>
              <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#1a1a1a] text-[#bdbdbd] border border-[#3d3a39] shrink-0">
                MIT Licensed
              </span>
            </div>

            <p className="text-sm text-[#bdbdbd] leading-relaxed mb-6">
              The autonomous agent in your terminal — swarms, deterministic diffs, and your entire
              pipeline without leaving the shell.
            </p>

            {/* Terminal box with platform tabs */}
            <div className="rounded-[8px] border border-[#3d3a39] bg-[#101010] shadow-2xl shadow-black/80 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-[#3d3a39] bg-[#1a1a1a] text-xs font-mono">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#00d992]/70" />
                  <span className="ml-2 text-[#8b949e] text-[11px] hidden sm:inline">install.sh</span>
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
                      aria-selected={cliPlatform === value}
                      onClick={() => {
                        setCliPlatform(value)
                        setCopiedKey(null)
                      }}
                      className={`px-2.5 py-1 rounded-[6px] text-xs transition-all cursor-pointer ${
                        cliPlatform === value
                          ? 'bg-[#00d992]/15 text-[#00d992] border border-[#00d992]/30 font-semibold'
                          : 'text-[#8b949e] hover:text-[#f2f2f2] hover:bg-[#101010]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-3.5 gap-3 bg-[#101010]">
                <div className="flex items-center gap-2.5 overflow-x-auto text-sm font-mono text-[#f2f2f2]">
                  <span className="text-[#00d992] select-none font-bold">$</span>
                  <code className="whitespace-nowrap tracking-tight select-all">{cliCommand}</code>
                </div>

                <button
                  type="button"
                  onClick={() => copy(cliCommand, 'cli')}
                  aria-label="Copy install command"
                  className={`shrink-0 flex items-center justify-center gap-2 px-3.5 py-2 rounded-[6px] font-mono text-xs font-semibold transition-all cursor-pointer ${
                    copiedKey === 'cli'
                      ? 'bg-[#00d992] text-[#101010] shadow-[0_0_15px_rgba(0,217,146,0.4)]'
                      : 'bg-[#1a1a1a] hover:bg-[#222222] text-[#f2f2f2] border border-[#3d3a39] hover:border-[#00d992]/40'
                  }`}
                >
                  {copiedKey === 'cli' ? (
                    <>
                      <svg className="w-3.5 h-3.5 text-[#101010]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5 text-[#8b949e]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#1a1a1a] border-t border-[#3d3a39] text-[11px] font-mono text-[#8b949e]">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00d992]" />
                  Self-updating &middot; ~3s install
                </span>
                <a
                  href="/install.sh"
                  className="text-[#bdbdbd] hover:text-[#00d992] underline underline-offset-2 transition-colors"
                >
                  inspect script &rarr;
                </a>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#3d3a39] text-[11px] font-mono text-[#8b949e] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00d992]" />
              macOS, Linux &amp; Windows &middot; Node bundled, zero dependencies
            </div>
          </div>
        </div>
      </section>

      {/* Next steps */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 border-t border-dashed border-[#3d3a39] pt-16">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="text-[11px] font-mono tracking-[2.52px] text-[#00d992] uppercase font-semibold mb-3">
            // WHAT HAPPENS NEXT
          </div>
          <h2 className="text-3xl sm:text-4xl font-normal text-white tracking-[-0.9px]">
            From Zero to First PR in Three Steps
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {NEXT_STEPS.map((step) => (
            <div
              key={step.num}
              className="p-6 rounded-[8px] border border-[#3d3a39] bg-[#101010] hover:border-[#00d992]/40 hover:shadow-[0_0_18px_rgba(0,217,146,0.08)] transition-all flex flex-col justify-between"
            >
              <div>
                <span className="font-mono text-xs text-[#00d992] font-bold">{step.num}</span>
                <h3 className="text-lg font-semibold text-white mt-2 tracking-[-0.6px]">
                  {step.title}
                </h3>
                <p className="text-sm text-[#bdbdbd] mt-2 leading-relaxed">{step.desc}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#3d3a39]">
                <pre className="text-xs font-mono text-[#00d992] whitespace-pre-wrap leading-relaxed">
                  {step.code}
                </pre>
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-xs font-mono text-[#8b949e] mt-10">
          Prefer the browser first? <a href="https://studio.rayucode.com" className="text-[#00d992] hover:underline underline-offset-2">Try Rayu Studio</a> — no install required, then link your CLI or extension with <span className="text-[#bdbdbd]">/web-bridge</span>.
        </p>
      </section>
    </main>
  )
}
