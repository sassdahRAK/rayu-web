'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import GithubStars from './GithubStars'
import NavAuth from './NavAuth'

/**
 * Marketing site header + footer, wrapped around every page.
 * Features an ultra-clean, modern floating capsule header (Linear/Raycast style).
 */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="site min-h-screen flex flex-col bg-[#101010] text-[#f2f2f2]">
      {/* High-tech engineering telemetry strip */}
      <div className="w-full bg-[#141414] border-b border-[#3d3a39] py-2 px-4 sm:px-6 lg:px-8 text-xs font-mono text-[#8b949e]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#00d992] shadow-[0_0_6px_#00d992] animate-pulse" />
            <span className="text-[#f2f2f2] font-semibold">RAYU v0.1.0</span>
            <span className="hidden sm:inline text-[#8b949e]">&mdash; Autonomous Multi-Provider AI Coding Agent</span>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
            <Link href="/changelog" className="text-[#00d992] hover:underline flex items-center gap-1 font-medium">
              <span>Release Notes</span>
              <span>&rarr;</span>
            </Link>
            <span className="text-[#3d3a39] hidden md:inline">|</span>
            <span className="text-[#8b949e] hidden md:inline">Zero Code Retention</span>
            <span className="text-[#3d3a39] hidden md:inline">|</span>
            <a
              href="https://github.com/Choeng-Rayu/rayu-cli"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#bdbdbd] hover:text-white transition-colors flex items-center gap-1.5"
            >
              <span>GitHub OSS</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1a1a1a] border border-[#3d3a39] text-[#00d992]">MIT</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Sticky Navbar */}
      <header className="sticky top-0 z-50 w-full bg-[#101010]/95 backdrop-blur-xl border-b border-[#3d3a39] shadow-[0_4px_30px_rgba(0,0,0,0.6)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Left: Brand */}
          <Link href="/" className="flex items-center gap-3.5 group shrink-0">
            <div className="relative w-10 h-10 rounded-[8px] overflow-hidden border border-[#3d3a39] bg-[#1a1a1a] p-1 group-hover:border-[#00d992]/60 group-hover:shadow-[0_0_15px_rgba(0,217,146,0.25)] transition-all">
              <Image
                src="/rayucode-logo.png"
                alt="RAYU Code"
                width={36}
                height={36}
                className="w-full h-full object-cover rounded-[6px]"
                priority
              />
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono font-bold text-xl tracking-[0.06em] text-white group-hover:text-[#00d992] transition-colors">
                RAYU
              </span>
              <span className="w-2 h-2 rounded-full bg-[#00d992] shadow-[0_0_8px_#00d992] animate-pulse" />
              <span className="hidden sm:inline-block text-xs font-mono font-semibold px-2 py-0.5 rounded-[4px] bg-[#1a1a1a] text-[#00d992] border border-[#3d3a39]">
                v0.1.0
              </span>
            </div>
          </Link>

          {/* Center: Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            <Link
              href="/#features"
              className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-all"
            >
              Features
            </Link>
            <Link
              href="/#architecture"
              className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-all"
            >
              Architecture
            </Link>
            <Link
              href="/#models"
              className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-all"
            >
              Models
            </Link>
            <Link
              href="/#benchmarks"
              className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-all"
            >
              Benchmarks
            </Link>
            <Link
              href="/docs"
              className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-all"
            >
              Docs
            </Link>
            <Link
              href="/plans"
              className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-all"
            >
              Pricing
            </Link>
            <Link
              href="/changelog"
              className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-all flex items-center gap-2"
            >
              <span>Changelog</span>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-[4px] bg-[#00d992]/15 text-[#00d992] border border-[#00d992]/30">
                NEW
              </span>
            </Link>
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center">
              <GithubStars />
            </div>
            <div className="hidden sm:block h-6 w-px bg-[#3d3a39]" />
            <NavAuth />

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="h-10 w-10 flex items-center justify-center rounded-[6px] text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-colors lg:hidden border border-[#3d3a39] cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <svg className="w-5 h-5 text-[#00d992]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Panel */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#3d3a39] bg-[#101010]/98 backdrop-blur-2xl shadow-2xl px-4 py-6 space-y-6 animate-in fade-in slide-in-from-top-2 duration-200 max-h-[calc(100vh-5rem)] overflow-y-auto">
            {/* Navigation groups */}
            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-mono tracking-[2px] uppercase text-[#8b949e] font-semibold mb-2 px-3">
                  Core Platform
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-sm font-medium">
                  <Link
                    href="/#features"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-[6px] text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-colors"
                  >
                    Features
                  </Link>
                  <Link
                    href="/#architecture"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-[6px] text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-colors"
                  >
                    Architecture
                  </Link>
                  <Link
                    href="/#models"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-[6px] text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-colors"
                  >
                    Supported Models
                  </Link>
                  <Link
                    href="/#benchmarks"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-[6px] text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-colors"
                  >
                    Benchmarks
                  </Link>
                </div>
              </div>

              <div className="pt-3 border-t border-[#3d3a39]">
                <div className="text-[11px] font-mono tracking-[2px] uppercase text-[#8b949e] font-semibold mb-2 px-3">
                  Developers &amp; Pricing
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-sm font-medium">
                  <Link
                    href="/docs"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-[6px] text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-colors"
                  >
                    Documentation
                  </Link>
                  <Link
                    href="/plans"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-[6px] text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-colors"
                  >
                    Pricing &amp; Plans
                  </Link>
                  <Link
                    href="/changelog"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3.5 py-2.5 rounded-[6px] text-[#bdbdbd] hover:text-white hover:bg-[#1a1a1a] transition-colors flex items-center justify-between"
                  >
                    <span>Changelog</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#00d992]/15 text-[#00d992] border border-[#00d992]/30">
                      v0.1
                    </span>
                  </Link>
                  <a
                    href="https://github.com/Choeng-Rayu/rayu-cli"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2.5 rounded-[6px] text-[#00d992] hover:bg-[#00d992]/10 transition-colors"
                  >
                    GitHub &rarr;
                  </a>
                </div>
              </div>
            </div>

            {/* Mobile Bottom Bar */}
            <div className="pt-4 border-t border-[#3d3a39] flex flex-col gap-3">
              <div className="w-full flex justify-center sm:hidden">
                <GithubStars />
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <div className="flex-1">
        {children}
      </div>

      {/* Engineering Footer */}
      <footer className="w-full border-t border-[#3d3a39] bg-[#101010] pt-16 pb-12 mt-24 text-[#8b949e]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[#3d3a39]">
            {/* Brand & Mission */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-3">
                <Image
                  src="/rayucode-logo.png"
                  alt="RAYU Code"
                  width={32}
                  height={32}
                  className="rounded-lg border border-[#3d3a39]"
                />
                <span className="font-mono font-bold text-lg tracking-wider text-white">
                  RAYU CODE
                </span>
              </div>
              <p className="text-sm text-[#bdbdbd] max-w-sm leading-relaxed">
                The autonomous multi-provider AI coding agent built for software engineering teams.
                Orchestrate 20+ LLMs, 600+ MCP tools, and deterministic shell workflows with zero telemetry retention.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-[#1a1a1a] border border-[#3d3a39] text-xs font-mono text-[#00d992]">
                <span className="w-2 h-2 rounded-full bg-[#00d992] animate-pulse" />
                All Systems Operational &middot; 99.9% Uptime
              </div>
            </div>

            {/* Product Column */}
            <div className="space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-[2px] text-white font-semibold">Product</h4>
              <ul className="space-y-2 text-sm text-[#bdbdbd]">
                <li><Link href="/#features" className="hover:text-white transition-colors">Features</Link></li>
                <li><Link href="/#architecture" className="hover:text-white transition-colors">Architecture</Link></li>
                <li><Link href="/#models" className="hover:text-white transition-colors">Supported Models</Link></li>
                <li><Link href="/#benchmarks" className="hover:text-white transition-colors">Benchmarks</Link></li>
                <li><Link href="/plans" className="hover:text-white transition-colors">Pricing &amp; Plans</Link></li>
              </ul>
            </div>

            {/* Resources Column */}
            <div className="space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-[2px] text-white font-semibold">Developers</h4>
              <ul className="space-y-2 text-sm text-[#bdbdbd]">
                <li><Link href="/docs" className="hover:text-white transition-colors">Documentation</Link></li>
                <li><Link href="/docs/14-api-keys" className="hover:text-white transition-colors">API Keys &amp; SDK</Link></li>
                <li><Link href="/changelog" className="hover:text-white transition-colors">Release Notes</Link></li>
                <li><a href="https://modelcontextprotocol.io" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">MCP Protocol</a></li>
                <li><a href="https://github.com/Choeng-Rayu/rayu-cli" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">GitHub Repository</a></li>
              </ul>
            </div>

            {/* Legal & Trust Column */}
            <div className="space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-[2px] text-white font-semibold">Trust &amp; Legal</h4>
              <ul className="space-y-2 text-sm text-[#bdbdbd]">
                <li><span className="text-[#8b949e]">Zero Code Retention</span></li>
                <li><span className="text-[#8b949e]">Air-Gapped Local Mode</span></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
                <li><span className="text-[#00d992] font-mono text-xs">MIT Licensed Core</span></li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#8b949e]">
            <div>
              &copy; {new Date().getFullYear()} RAYU Inc. Built by software engineers for software engineers.
            </div>
            <div className="flex items-center gap-6">
              <span>Open Source under MIT</span>
              <a
                href="https://github.com/Choeng-Rayu/rayu-cli"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#bdbdbd] hover:text-[#00d992] transition-colors flex items-center gap-1.5"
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
