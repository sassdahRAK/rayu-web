'use client'

import { useState, useRef, useEffect } from 'react'
import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { signOutToLanding } from '@/lib/homeNavigation'

/**
 * Navbar auth controls.
 * Logged out: Sign in text button + "Start Free" CTA button.
 * Logged in: Console quick link + User profile avatar dropdown.
 */
export default function NavAuth() {
  const { data: session, status } = useSession()
  const loading = status === 'loading'
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [menuOpen])

  if (loading) {
    return (
      <div className="w-24 h-9 rounded-[6px] bg-[var(--canvas-3)] animate-pulse border border-[var(--hairline)]" />
    )
  }

  if (session?.user) {
    const displayName = session.user.name ?? session.user.email ?? 'Developer'
    const initial = (session.user.name?.[0] ?? session.user.email?.[0] ?? 'D').toUpperCase()

    return (
      <div className="flex items-center gap-2 sm:gap-2.5" ref={menuRef}>
        {/* Quick Console Link */}
        <Link
          href="/dashboard"
          className="hidden sm:inline-flex h-9 items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-mono font-bold text-[var(--primary)] bg-[var(--canvas-3)] border border-[var(--hairline)] hover:border-[rgba(0,217,146,0.6)] hover:bg-[#202020] transition-all cursor-pointer shadow-sm"
        >
          <span>Console</span>
          <span>&rarr;</span>
        </Link>

        {/* User Avatar Menu Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="h-9 flex items-center gap-2 px-2.5 py-1 rounded-[6px] bg-[var(--canvas-3)] border border-[var(--hairline)] hover:border-[rgba(0,217,146,0.5)] transition-all cursor-pointer group"
            aria-expanded={menuOpen}
            aria-label="User account menu"
          >
            {session.user.image ? (
              <img
                src={session.user.image}
                alt={displayName}
                className="w-6 h-6 rounded-full object-cover border border-[rgba(0,217,146,0.4)]"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-[rgba(0,217,146,0.2)] border border-[rgba(0,217,146,0.4)] text-[var(--primary)] font-mono font-bold text-[10px] flex items-center justify-center">
                {initial}
              </div>
            )}
            <span className="hidden md:inline-block max-w-[100px] truncate text-xs font-mono text-[var(--ink)] group-hover:text-white">
              {session.user.name?.split(' ')[0] ?? displayName}
            </span>
            <svg
              className={`w-3.5 h-3.5 text-[var(--mute)] transition-transform ${menuOpen ? 'rotate-180 text-[var(--primary)]' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* User Dropdown Menu */}
          {menuOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 rounded-[8px] bg-[var(--canvas)] border border-[var(--hairline)] shadow-[0_12px_40px_rgba(0,0,0,0.8)] p-2.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              {/* User info card */}
              <div className="px-3 py-2.5 border-b border-[var(--hairline)] mb-1.5 bg-[var(--canvas-soft)] rounded-[6px]">
                <div className="text-sm font-semibold text-white truncate">{displayName}</div>
                <div className="text-xs font-mono text-[var(--mute)] truncate mt-0.5">{session.user.email}</div>
              </div>

              {/* Navigation Items */}
              <div className="space-y-0.5 py-1">
                <Link
                  href="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-soft)] transition-colors"
                >
                  <svg className="w-4 h-4 text-[var(--primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                  <span>Dashboard</span>
                </Link>

                <Link
                  href="/dashboard/api-keys"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-soft)] transition-colors"
                >
                  <svg className="w-4 h-4 text-[var(--primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  <span>API Keys</span>
                </Link>

                <Link
                  href="/dashboard/team"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-soft)] transition-colors"
                >
                  <svg className="w-4 h-4 text-[var(--primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                  <span>Team</span>
                </Link>

                <Link
                  href="/dashboard/referrals"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-soft)] transition-colors"
                >
                  <svg className="w-4 h-4 text-[var(--primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                  <span>Referrals</span>
                </Link>

                <Link
                  href="/dashboard/plan"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-soft)] transition-colors"
                >
                  <svg className="w-4 h-4 text-[var(--primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                  <span>Billing &amp; Usage</span>
                </Link>

                <a
                  href="https://studio.rayucode.com"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-soft)] transition-colors"
                >
                  <svg className="w-4 h-4 text-[var(--primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                  </svg>
                  <span>Web Studio</span>
                </a>
              </div>

              {/* Sign out */}
              <div className="pt-1.5 mt-1 border-t border-[var(--hairline)]">
                <button
                  type="button"
                  onClick={() => {
                    void signOutToLanding()
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => void signIn('google')}
        className="h-9 px-3 py-1.5 text-xs font-medium text-[var(--body)] hover:text-white rounded-[6px] hover:bg-[var(--canvas-soft)] transition-all cursor-pointer flex items-center"
      >
        Sign in
      </button>
      <Link
        href="/plans"
        className="h-9 px-3.5 py-1.5 rounded-[6px] bg-[var(--primary)] hover:bg-[var(--primary-soft)] text-[var(--canvas)] font-mono font-bold text-xs transition-all shadow-[0_0_15px_rgba(0,217,146,0.2)] hover:shadow-[0_0_22px_rgba(0,217,146,0.35)] cursor-pointer flex items-center gap-1.5"
      >
        <span>Get Started</span>
        <span>&rarr;</span>
      </Link>
    </div>
  )
}
