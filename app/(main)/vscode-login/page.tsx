'use client'
export const dynamic = 'force-dynamic'

import { signIn, useSession } from 'next-auth/react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { apiUrl } from '@/lib/config'
import { buildVscodeRedirect, parseVscodeLoginParams } from '@/lib/vscodeLogin'
import { consumeAutoReauthAttempt, exchangeDeviceLoginCode } from '@/lib/loginExchange'
import AuthShell, { AuthLoading, ClientCard, Status, Steps, authStyles as s, type StepState } from '../_auth/AuthShell'
import { useRelayLang, type RelayLang } from '../components/relayLang'
import { CodeXml } from 'lucide-react'

/**
 * The VS Code login bridge — sibling of /cli-login.
 *
 * Same three hops as the CLI: sign in with Google, exchange the ID token for a
 * one-time code, hand the code back to the client. Two differences:
 *
 *   - the exchange goes to `/vscode/exchange`, so the backend binds the code to
 *     the `vscode` client and it cannot be redeemed at `/cli/token`;
 *   - the hand-back is a `vscode://rayu-dev.rayucode/auth` deep link rather than
 *     a `http://127.0.0.1:<port>/callback` redirect, so the extension needs no
 *     loopback server and there is no port in the query.
 *
 * The redirect target is built from a hardcoded extension id in
 * lib/vscodeLogin.ts — never from the query string — so this page cannot be
 * turned into an open redirect carrying a valid one-time code.
 */
type Phase = 'loading' | 'invalid' | 'signin' | 'exchanging' | 'done' | 'error'

const COPY: Record<RelayLang, {
  eyebrow: string
  title: string
  intro: string
  stepGoogle: string
  stepAuthorize: string
  stepOpen: string
  loading: string
  invalidTitle: string
  invalidBody: string
  signinIntro: string
  signInContinue: string
  authorizing: string
  doneTitle: string
  doneBody: string
  open: string
  errorTitle: string
  errorBody: string
  signInAgain: string
  loadingTitle: string
}> = {
  en: {
    eyebrow: 'Device sign-in',
    title: 'Connect Rayucode for VS Code',
    intro:
      'The Rayucode extension opened this page to sign in. Approving gives the extension access to your account.',
    stepGoogle: 'Sign in with Google',
    stepAuthorize: 'Authorize VS Code',
    stepOpen: 'Open VS Code',
    loading: 'Loading…',
    invalidTitle: "This link can't be used",
    invalidBody:
      'This page must be opened by the Rayucode extension. Missing or invalid login parameters. Start sign-in again from VS Code.',
    signinIntro: 'Sign in to connect VS Code:',
    signInContinue: 'Sign in to continue',
    authorizing: 'Authorizing VS Code…',
    doneTitle: 'Success! VS Code should come to the front.',
    doneBody:
      "If it doesn't, use the button below. Some browsers need a click before opening an application link.",
    open: 'Open VS Code',
    errorTitle: 'Login failed',
    errorBody:
      'The sign-in request could not be completed. Try signing in with Google again, or start sign-in again from VS Code.',
    signInAgain: 'Sign in with Google again',
    loadingTitle: 'Connect Rayucode for VS Code',
  },
  km: {
    eyebrow: 'ការចូលគណនីពីឧបករណ៍',
    title: 'ភ្ជាប់ Rayucode សម្រាប់ VS Code',
    intro:
      'ផ្នែកបន្ថែម Rayucode បានបើកទំព័រនេះដើម្បីចូលគណនី។ ការអនុញ្ញាតនឹងផ្តល់សិទ្ធិឱ្យផ្នែកបន្ថែមនេះចូលប្រើគណនីរបស់អ្នក។',
    stepGoogle: 'ចូលគណនីដោយ Google',
    stepAuthorize: 'អនុញ្ញាត VS Code',
    stepOpen: 'បើក VS Code',
    loading: 'កំពុងផ្ទុក…',
    invalidTitle: 'មិនអាចប្រើតំណនេះបានទេ',
    invalidBody:
      'ទំព័រនេះត្រូវតែបើកដោយផ្នែកបន្ថែម Rayucode។ ព័ត៌មានចូលគណនីខ្វះ ឬមិនត្រឹមត្រូវ។ សូមចាប់ផ្តើមការចូលគណនីម្តងទៀតពី VS Code។',
    signinIntro: 'ចូលគណនីដើម្បីភ្ជាប់ VS Code:',
    signInContinue: 'ចូលគណនីដើម្បីបន្ត',
    authorizing: 'កំពុងអនុញ្ញាត VS Code…',
    doneTitle: 'ជោគជ័យ! VS Code គួរតែលេចឡើងខាងមុខ។',
    doneBody:
      'ប្រសិនបើវាមិនលេចឡើងទេ សូមប្រើប៊ូតុងខាងក្រោម។ កម្មវិធីរុករកខ្លះត្រូវការការចុចមុនពេលបើកតំណកម្មវិធី។',
    open: 'បើក VS Code',
    errorTitle: 'ការចូលគណនីបានបរាជ័យ',
    errorBody:
      'មិនអាចបញ្ចប់សំណើចូលគណនីបានទេ។ សូមព្យាយាមចូលគណនីដោយ Google ម្តងទៀត ឬចាប់ផ្តើមការចូលគណនីម្តងទៀតពី VS Code។',
    signInAgain: 'ចូលគណនីដោយ Google ម្តងទៀត',
    loadingTitle: 'ភ្ជាប់ Rayucode សម្រាប់ VS Code',
  },
}

function VscodeLoginInner() {
  const search = useSearchParams()
  const { data: session, status } = useSession()
  const [phase, setPhase] = useState<Phase>('loading')
  const [message, setMessage] = useState<string>('')
  const [redirect, setRedirect] = useState<string>('')
  const started = useRef(false)
  const reauthDispatched = useRef(false)
  const [lang] = useRelayLang()
  const t = COPY[lang]

  const params = useMemo(() => parseVscodeLoginParams(search), [search])

  useEffect(() => {
    if (status === 'loading') return
    if (reauthDispatched.current) return
    if (!params) {
      setPhase('invalid')
      return
    }
    if (status !== 'authenticated') {
      setPhase('signin')
      return
    }
    if (!session?.idToken || session?.tokenError) {
      if (consumeAutoReauthAttempt(params.state)) {
        reauthDispatched.current = true
        setPhase('loading')
        void signIn('google', { callbackUrl: window.location.href })
      } else {
        setPhase('signin')
      }
      return
    }
    if (started.current) return
    started.current = true
    setPhase('exchanging')
    void (async () => {
      const result = await exchangeDeviceLoginCode({
        url: apiUrl('/vscode/exchange'),
        idToken: session.idToken,
        state: params.state,
      })
      if (!result.ok) {
        if (result.reauthRequired) {
          if (consumeAutoReauthAttempt(params.state)) {
            reauthDispatched.current = true
            setPhase('loading')
            void signIn('google', { callbackUrl: window.location.href })
          } else {
            started.current = false
            setPhase('signin')
          }
          return
        }
        setMessage(result.message)
        setPhase('error')
        return
      }
      const target = buildVscodeRedirect(result.code, params.state)
      setRedirect(target)
      setPhase('done')
      // Hand the code back to the waiting extension. Some browsers require a
      // user gesture before following a custom scheme, which is why the manual
      // link below is rendered rather than relying on this alone.
      window.location.href = target
    })()
  }, [status, session, params])

  // Presentation only: map the existing phase to the progress list.
  const steps = (p: Phase): { label: string; state: StepState }[] => {
    const at = p === 'signin' ? 0 : p === 'exchanging' ? 1 : p === 'done' ? 2 : -1
    return [
      { label: t.stepGoogle, state: at > 0 ? 'done' : at === 0 ? 'current' : 'todo' },
      { label: t.stepAuthorize, state: at > 1 ? 'done' : at === 1 ? 'current' : 'todo' },
      { label: t.stepOpen, state: at === 2 ? 'current' : 'todo' },
    ]
  }

  return (
    <AuthShell
      eyebrow={t.eyebrow}
      title={t.title}
      intro={t.intro}
    >
      <ClientCard icon={VSCODE_ICON} name="Rayucode for VS Code" meta="VS Code extension · rayucode.rayucode" />

      {phase !== 'invalid' && phase !== 'error' && <Steps items={steps(phase)} />}

      {phase === 'loading' && <Status tone="loading" title={t.loading} />}
      {phase === 'invalid' && (
        <Status tone="error" title={t.invalidTitle}>
          {t.invalidBody}
        </Status>
      )}
      {phase === 'signin' && (
        <>
          <p className={s.intro}>{t.signinIntro}</p>
          <button
            type="button"
            className={s.primary}
            onClick={() => void signIn('google', { callbackUrl: window.location.href })}
          >
            {t.signInContinue}
          </button>
        </>
      )}
      {phase === 'exchanging' && <Status tone="loading" title={t.authorizing} />}
      {phase === 'done' && (
        <>
          <Status tone="ok" title={t.doneTitle}>
            {t.doneBody}
          </Status>
          {redirect !== '' && (
            <a className={s.action} href={redirect}>
              {t.open}
            </a>
          )}
        </>
      )}
      {phase === 'error' && (
        <>
          <Status tone="error" title={t.errorTitle} detail={message}>
            {t.errorBody}
          </Status>
          <button
            type="button"
            className={s.primary}
            onClick={() => void signIn('google', { callbackUrl: window.location.href })}
          >
            {t.signInAgain}
          </button>
        </>
      )}
    </AuthShell>
  )
}

const VSCODE_ICON = <CodeXml size={20} strokeWidth={1.6} aria-hidden="true" />

export default function VscodeLoginPage() {
  const [lang] = useRelayLang()
  return (
    <Suspense fallback={<AuthLoading title={COPY[lang].loadingTitle} />}>
      <VscodeLoginInner />
    </Suspense>
  )
}
