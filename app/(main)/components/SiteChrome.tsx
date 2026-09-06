'use client'

import { useState } from 'react'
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

  return (
    <div className="site min-h-screen flex flex-col">
      {/* Top Banner / System Status */}
      <div className="w-full bg-[#030507] border-b border-white/[0.06] text-xs font-mono py-1.5 px-4 sm:px-8 text-center text-slate-400 flex items-center justify-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          v0.1.0 Stable
        </span>
        <span className="hidden sm:inline text-slate-600">|</span>
        <span className="hidden sm:inline">600+ MCP Tools &amp; 20+ Providers Supported</span>
        <span className="text-slate-600">|</span>
        <Link href="/docs" className="text-slate-300 hover:text-emerald-400 underline underline-offset-2 transition-colors">
          View Docs &rarr;
        </Link>
      </div>

      {/* Main Sticky Navbar */}
      <header className="sticky top-0 z-50 h-16 w-full border-b border-white/10 bg-[#030507]/85 backdrop-blur-xl transition-all">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Brand Logo */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative w-9 h-9 rounded-xl overflow-hidden border border-emerald-500/30 group-hover:border-emerald-400 transition-colors shadow-[0_0_12px_rgba(0,255,136,0.15)]">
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
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  CLI
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1 lg:gap-2 ml-4">
              <Link
                href="/#features"
                className="px-3 py-1.5 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                Features
              </Link>
              <Link
                href="/#architecture"
                className="px-3 py-1.5 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                Architecture
              </Link>
              <Link
                href="/#models"
                className="px-3 py-1.5 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                Models
              </Link>
              <Link
                href="/#benchmarks"
                className="px-3 py-1.5 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                Benchmarks
              </Link>
              <Link
                href="/plans"
                className="px-3 py-1.5 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                Plans
              </Link>
              <Link
                href="/docs"
                className="px-3 py-1.5 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                Docs
              </Link>
              <Link
                href="/changelog"
                className="px-3 py-1.5 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                Changelog
              </Link>
            </nav>
          </div>

          {/* Right Desktop Actions */}
          <div className="hidden md:flex items-center gap-3">
            <GithubStars />
            <NavAuth />
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 md:hidden">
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
          <div className="md:hidden border-b border-white/10 bg-[#030507]/95 backdrop-blur-2xl px-4 pt-3 pb-6 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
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
