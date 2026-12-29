'use client'
export const dynamic = 'force-dynamic'

import { signIn, useSession } from 'next-auth/react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import AuthShell, { AuthLoading, ClientCard, Status, Steps, authStyles as s, type StepState } from '../_auth/AuthShell'
import { useRelayLang, type RelayLang } from '../components/relayLang'
import { AppWindow } from 'lucide-react'

type Phase = 'loading' | 'invalid' | 'signin' | 'authorizing' | 'done' | 'error'

interface StudioCopy {
  eyebrow: string
  title: string
  intro: string
  stepGoogle: string
  stepAuthorize: string
  stepReturn: string
  checking: string
  invalidTitle: string
  invalidBody: string
  signInGoogle: string
  authorizing: string
  returning: string
  open: string
  errorTitle: string
  errorBody: string
  loadingTitle: string
}

const COPY: Record<RelayLang, StudioCopy> = {
  en: {
    eyebrow: 'Studio sign-in',
    title: 'Connect Rayu Studio',
    intro: 'Sign in to RayuCode to continue to Studio. Your Google credentials stay on rayucode.com.',
    stepGoogle: 'Sign in with Google',
    stepAuthorize: 'Authorize Rayu Studio',
    stepReturn: 'You return to Rayu Studio',
    checking: 'Checking your Rayu account…',
    invalidTitle: 'This sign-in link is invalid or expired',
    invalidBody: 'Start again from Rayu Studio.',
    signInGoogle: 'Sign in with Google',
    authorizing: 'Authorizing Rayu Studio…',
    returning: 'Returning to Rayu Studio…',
    open: 'Open Rayu Studio',
    errorTitle: 'Sign-in failed',
    errorBody: 'Start again from Rayu Studio.',
    loadingTitle: 'Connect Rayu Studio',
  },
  km: {
    eyebrow: 'ការចូលគណនី Studio',
    title: 'ភ្ជាប់ Rayu Studio',
    intro:
      'ចូលគណនី RayuCode ដើម្បីបន្តទៅ Studio។ ព័ត៌មានចូលគណនី Google របស់អ្នកនៅតែស្ថិតនៅលើ rayucode.com។',
    stepGoogle: 'ចូលគណនីដោយ Google',
    stepAuthorize: 'អនុញ្ញាត Rayu Studio',
    stepReturn: 'អ្នកត្រឡប់ទៅ Rayu Studio',
    checking: 'កំពុងពិនិត្យគណនី Rayu របស់អ្នក…',
    invalidTitle: 'តំណចូលគណនីនេះមិនត្រឹមត្រូវ ឬបានផុតកំណត់',
    invalidBody: 'សូមចាប់ផ្តើមម្តងទៀតពី Rayu Studio។',
    signInGoogle: 'ចូលគណនីដោយ Google',
    authorizing: 'កំពុងអនុញ្ញាត Rayu Studio…',
    returning: 'កំពុងត្រឡប់ទៅ Rayu Studio…',
    open: 'បើក Rayu Studio',
    errorTitle: 'ការចូលគណនីបានបរាជ័យ',
    errorBody: 'សូមចាប់ផ្តើមម្តងទៀតពី Rayu Studio។',
    loadingTitle: 'ភ្ជាប់ Rayu Studio',
  },
}

function StudioLoginInner() {
  const search = useSearchParams()
  const { status } = useSession()
  const [phase, setPhase] = useState<Phase>('loading')
  const [error, setError] = useState('')
  const [redirectUrl, setRedirectUrl] = useState('')
  const started = useRef(false)
  const [lang] = useRelayLang()
  const t = COPY[lang]
  const state = search.get('state') ?? ''
  const redirectUri = search.get('redirect_uri') ?? ''
  const valid = useMemo(
    () => /^[A-Za-z0-9_-]{32,128}$/.test(state) && !!redirectUri,
    [state, redirectUri],
  )

  useEffect(() => {
    if (status === 'loading') return
    if (!valid) {
      setPhase('invalid')
      return
    }
    if (status !== 'authenticated') {
      setPhase('signin')
      return
    }
    if (started.current) return
    started.current = true
    setPhase('authorizing')
    void (async () => {
      try {
        const response = await fetch('/api/studio-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state, redirectUri }),
          cache: 'no-store',
        })
        const result = (await response.json()) as { redirectUrl?: string; error?: string }
        if (!response.ok || !result.redirectUrl) throw new Error(result.error || 'Studio sign-in failed.')
        setRedirectUrl(result.redirectUrl)
        setPhase('done')
        window.location.assign(result.redirectUrl)
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause))
        setPhase('error')
      }
    })()
  }, [status, valid, state, redirectUri])

  // Presentation only: map the existing phase to the progress list.
  const steps = (p: Phase): { label: string; state: StepState }[] => {
    const at = p === 'signin' ? 0 : p === 'authorizing' ? 1 : p === 'done' ? 2 : -1
    return [
      { label: t.stepGoogle, state: at > 0 ? 'done' : at === 0 ? 'current' : 'todo' },
      { label: t.stepAuthorize, state: at > 1 ? 'done' : at === 1 ? 'current' : 'todo' },
      { label: t.stepReturn, state: at === 2 ? 'current' : 'todo' },
    ]
  }

  return (
    <AuthShell
      eyebrow={t.eyebrow}
      title={t.title}
      intro={t.intro}
    >
      <ClientCard icon={STUDIO_ICON} name="Rayu Studio" meta="studio.rayucode.com" />

      {phase !== 'invalid' && phase !== 'error' && <Steps items={steps(phase)} />}

      {phase === 'loading' && <Status tone="loading" title={t.checking} />}
      {phase === 'invalid' && (
        <Status tone="error" title={t.invalidTitle}>
          {t.invalidBody}
        </Status>
      )}
      {phase === 'signin' && (
        <button
          type="button"
          className={s.primary}
          onClick={() => void signIn('google', { callbackUrl: window.location.href })}
        >
          {t.signInGoogle}
        </button>
      )}
      {phase === 'authorizing' && <Status tone="loading" title={t.authorizing} />}
      {phase === 'done' && (
        <>
          <Status tone="ok" title={t.returning} />
          {redirectUrl && <a className={s.action} href={redirectUrl}>{t.open}</a>}
        </>
      )}
      {phase === 'error' && (
        <Status tone="error" title={t.errorTitle} detail={error}>
          {t.errorBody}
        </Status>
      )}
    </AuthShell>
  )
}

const STUDIO_ICON = <AppWindow size={20} strokeWidth={1.6} aria-hidden="true" />

export default function StudioLoginPage() {
  const [lang] = useRelayLang()
  return <Suspense fallback={<AuthLoading title={COPY[lang].loadingTitle} />}><StudioLoginInner /></Suspense>
}
