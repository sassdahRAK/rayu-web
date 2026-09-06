'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import GithubStars from './GithubStars'
import NavAuth from './NavAuth'

/**
 * Marketing site header + footer, wrapped around every page.
 * Provides responsive navigation for mobile and desktop screens.
 */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [productDropdownOpen, setProductDropdownOpen] = useState(false)
  const [announcementDismissed, setAnnouncementDismissed] = useState(false)
  const [cliCopied, setCliCopied] = useState(false)
  const productDropdownRef = useRef<HTMLDivElement>(null)

  const INSTALL_CMD = 'curl -fsSL https://rayucode.com/install | bash'

  function copyInstallCmd(e: React.MouseEvent) {
    e.stopPropagation()
    navigator.clipboard.writeText(INSTALL_CMD).then(() => {
      setCliCopied(true)
      setTimeout(() => setCliCopied(false), 2200)
    })
  }

  // Close product dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (productDropdownRef.current && !productDropdownRef.current.contains(e.target as Node)) {
        setProductDropdownOpen(false)
      }
    }
    if (productDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [productDropdownOpen])

  return (
    <div className="site min-h-screen flex flex-col">
      {/* Top Announcement Ribbon */}
      {!announcementDismissed && (
        <div className="relative w-full bg-gradient-to-r from-emerald-950/40 via-[#060c16] to-purple-950/40 border-b border-white/[0.06] text-xs font-mono py-2 px-4 sm:px-8 text-center text-slate-300 flex items-center justify-center gap-2.5 transition-all">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            v0.1.0 Released
          </span>
          <span className="hidden sm:inline text-slate-300">
            Multi-Provider Model Routing &amp; 600+ MCP Tools are live!
          </span>
          <Link
            href="/docs"
            className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 transition-colors ml-1 font-medium"
          >
            Explore Docs &rarr;
          </Link>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            className="absolute right-3 sm:right-6 p-1 text-slate-500 hover:text-slate-300 transition-colors"
            aria-label="Dismiss announcement"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Sticky Navbar */}
      <header className="sticky top-0 z-50 h-16 w-full border-b border-white/[0.08] bg-[#030507]/85 backdrop-blur-2xl transition-all shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Brand Logo & Version Indicator */}
          <div className="flex items-center gap-6 shrink-0">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative w-9 h-9 rounded-xl overflow-hidden border border-emerald-500/30 group-hover:border-emerald-400 transition-all shadow-[0_0_12px_rgba(0,255,136,0.15)] group-hover:shadow-[0_0_18px_rgba(0,255,136,0.3)]">
                <Image
                  src="/rayucode-logo.png"
                  alt="RAYU Code"
                  width={36}
                  height={36}
                  className="w-full h-full object-cover"
                  priority
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-xl tracking-wider text-white group-hover:text-emerald-400 transition-colors">
                  RAYU
                </span>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  v0.1.0
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Menu */}
            <nav className="hidden lg:flex items-center gap-1 ml-2">
              {/* Product Dropdown */}
              <div className="relative" ref={productDropdownRef}>
                <button
                  type="button"
                  onClick={() => setProductDropdownOpen(!productDropdownOpen)}
                  onMouseEnter={() => setProductDropdownOpen(true)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    productDropdownOpen
                      ? 'bg-white/[0.06] text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span>Product</span>
                  <svg
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                      productDropdownOpen ? 'rotate-180 text-emerald-400' : ''
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Dropdown Popover */}
                {productDropdownOpen && (
                  <div
                    onMouseLeave={() => setProductDropdownOpen(false)}
                    className="absolute left-0 top-full mt-2 w-80 rounded-2xl bg-[#060b13] border border-white/10 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                  >
                    <Link
                      href="/#features"
                      onClick={() => setProductDropdownOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                        ⚡
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">
                          Capabilities &amp; Features
                        </div>
                        <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                          Multi-file AST diffs, test healing &amp; parallel swarms
                        </div>
                      </div>
                    </Link>

                    <Link
                      href="/#architecture"
                      onClick={() => setProductDropdownOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                        🛠️
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white group-hover:text-purple-400 transition-colors">
                          Engine Architecture
                        </div>
                        <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                          Deterministic sandbox, AST indexing &amp; surgical diffs
                        </div>
                      </div>
                    </Link>

                    <Link
                      href="/#models"
                      onClick={() => setProductDropdownOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                        🌐
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white group-hover:text-sky-400 transition-colors">
                          Supported Runtimes
                        </div>
                        <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                          20+ LLMs: Claude 3.7, DeepSeek R1, GPT-4o &amp; Ollama
                        </div>
                      </div>
                    </Link>

                    <Link
                      href="/#benchmarks"
                      onClick={() => setProductDropdownOpen(false)}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                        📊
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">
                          Head-to-Head Benchmarks
                        </div>
                        <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                          Performance comparison vs Claude Code &amp; Cursor
                        </div>
                      </div>
                    </Link>
                  </div>
                )}
              </div>

              {/* Direct Navigation Links */}
              <Link
                href="/docs"
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                Docs
              </Link>
              <Link
                href="/plans"
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                Plans
              </Link>
              <Link
                href="/changelog"
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors flex items-center gap-1.5"
              >
                <span>Changelog</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              </Link>
            </nav>
          </div>

          {/* Right Desktop Actions */}
          <div className="hidden lg:flex items-center gap-3">
            {/* Quick Install Terminal Snippet */}
            <button
              type="button"
              onClick={copyInstallCmd}
              title="Click to copy install command"
              className="hidden xl:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 bg-[#080d17]/80 hover:border-emerald-500/40 text-slate-300 hover:text-white transition-all text-xs font-mono group cursor-pointer shadow-sm"
            >
              <span className="text-emerald-400 font-bold select-none">$</span>
              <span className="text-slate-300 group-hover:text-white transition-colors">
                {cliCopied ? (
                  <span className="text-emerald-400 font-semibold">Copied command ✓</span>
                ) : (
                  <>
                    <span>curl -fsSL rayucode.com/install</span>
                    <span className="text-slate-500"> | </span>
                    <span className="text-amber-300">bash</span>
                  </>
                )}
              </span>
              <svg
                className={`w-3.5 h-3.5 transition-colors ${
                  cliCopied ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>

            {/* GitHub Stars */}
            <GithubStars />

            {/* User Auth Controls */}
            <NavAuth />
          </div>

          {/* Mobile Actions (< lg) */}
          <div className="flex items-center gap-2 lg:hidden">
            <GithubStars />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors border border-white/10"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-white/10 bg-[#030507]/95 backdrop-blur-2xl px-4 pt-3 pb-6 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="grid grid-cols-2 gap-2 pt-1 pb-3 border-b border-white/[0.08]">
              <Link
                href="/#features"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.06]"
              >
                Features
              </Link>
              <Link
                href="/#architecture"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.06]"
              >
                Architecture
              </Link>
              <Link
                href="/#models"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.06]"
              >
                Models
              </Link>
              <Link
                href="/#benchmarks"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.06]"
              >
                Benchmarks
              </Link>
              <Link
                href="/plans"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.06]"
              >
                Plans
              </Link>
              <Link
                href="/docs"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.06]"
              >
                Docs
              </Link>
              <Link
                href="/changelog"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.06]"
              >
                Changelog
              </Link>
              <a
                href="https://github.com/Choeng-Rayu/rayu-cli"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-md text-sm font-medium text-emerald-400 hover:bg-emerald-500/10"
              >
                GitHub Repo &rarr;
              </a>
            </div>
            <div className="pt-2 flex flex-col gap-2">
              <NavAuth />
            </div>
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <div className="flex-1">
        {children}
      </div>

      {/* Engineering Footer */}
      <footer className="w-full border-t border-white/10 bg-[#04070b] pt-16 pb-12 mt-24 text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/[0.08]">
            {/* Brand & Mission */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-3">
                <Image
                  src="/rayucode-logo.png"
                  alt="RAYU Code"
                  width={36}
                  height={36}
                  className="rounded-lg border border-emerald-500/30"
                />
                <span className="font-mono font-black text-xl tracking-wider text-white">
                  RAYU CODE
                </span>
              </div>
              <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
                The autonomous multi-provider AI coding agent built for software engineering teams.
                Orchestrate 20+ LLMs, 600+ MCP tools, and deterministic shell workflows with zero telemetry retention.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                All Systems Operational &middot; 99.9% Uptime
              </div>
            </div>

            {/* Product Column */}
            <div className="space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-wider text-white font-semibold">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/#features" className="hover:text-white transition-colors">Features</Link></li>
                <li><Link href="/#architecture" className="hover:text-white transition-colors">Architecture</Link></li>
                <li><Link href="/#models" className="hover:text-white transition-colors">Supported Models</Link></li>
                <li><Link href="/#benchmarks" className="hover:text-white transition-colors">Benchmarks</Link></li>
                <li><Link href="/plans" className="hover:text-white transition-colors">Pricing &amp; Plans</Link></li>
              </ul>
            </div>

            {/* Resources Column */}
            <div className="space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-wider text-white font-semibold">Developers</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/docs" className="hover:text-white transition-colors">Documentation</Link></li>
                <li><Link href="/docs/14-api-keys" className="hover:text-white transition-colors">API Keys &amp; SDK</Link></li>
                <li><Link href="/changelog" className="hover:text-white transition-colors">Release Notes</Link></li>
                <li><a href="https://modelcontextprotocol.io" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">MCP Protocol</a></li>
                <li><a href="https://github.com/Choeng-Rayu/rayu-cli" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">GitHub Repository</a></li>
              </ul>
            </div>

            {/* Legal & Trust Column */}
            <div className="space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-wider text-white font-semibold">Trust &amp; Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><span className="text-slate-500">Zero Code Retention</span></li>
                <li><span className="text-slate-500">Air-Gapped Local Mode</span></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
                <li><span className="text-emerald-400/80 font-mono text-xs">MIT Licensed Core</span></li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-slate-500">
            <div>
              &copy; {new Date().getFullYear()} RAYU Inc. Built by software engineers for software engineers.
            </div>
            <div className="flex items-center gap-6">
              <span>Open Source under MIT</span>
              <a
                href="https://github.com/Choeng-Rayu/rayu-cli"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-emerald-400 transition-colors flex items-center gap-1.5"
              >
                <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
                  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
                </svg>
                GitHub
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
