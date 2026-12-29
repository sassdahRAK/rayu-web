'use client'
export const dynamic = 'force-dynamic'

import { signIn, useSession } from 'next-auth/react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { apiUrl } from '@/lib/config'
import { buildLoopbackRedirect, clientDisplayName, exchangePathFor, parseCliLoginParams } from '@/lib/cliLogin'
import { consumeAutoReauthAttempt, exchangeDeviceLoginCode } from '@/lib/loginExchange'
import AuthShell, { AuthLoading, ClientCard, Status, Steps, authStyles as s, type StepState } from '../_auth/AuthShell'
import { useRelayLang, type RelayLang } from '../components/relayLang'
import { SquareTerminal } from 'lucide-react'

type Phase = 'loading' | 'invalid' | 'signin' | 'exchanging' | 'done' | 'error'

interface CliCopy {
  eyebrow: string
  title: (productName: string) => string
  intro: (productName: string) => string
  appOnComputer: string
  appOnComputerPort: (port: number) => string
  terminal: string
  stepGoogle: string
  stepAuthorize: (productName: string) => string
  stepReturn: (appLabel: string) => string
  loading: string
  invalidTitle: string
  invalidBody: (productName: string, appLabel: string) => string
  signinIntro: (productName: string) => string
  signInContinue: string
  authorizing: (productName: string) => string
  doneTitle: (appLabel: string) => string
  doneBody: string
  returnTo: (productName: string) => string
  errorTitle: string
  errorBody: (appLabel: string) => string
  signInAgain: string
  loadingTitle: string
}

const COPY: Record<RelayLang, CliCopy> = {
  en: {
    eyebrow: 'Device sign-in',
    title: (productName) => `Connect ${productName}`,
    intro: (productName) =>
      `${productName} opened this page to sign in. Approving gives that app on this computer access to your account. Your other RayuCode apps keep their own sign-in.`,
    appOnComputer: 'app on this computer',
    appOnComputerPort: (port) => `app on this computer · 127.0.0.1:${port}`,
    terminal: 'your terminal',
    stepGoogle: 'Sign in with Google',
    stepAuthorize: (productName) => `Authorize ${productName}`,
    stepReturn: (appLabel) => `Return to ${appLabel}`,
    loading: 'Loading…',
    invalidTitle: "This link can't be used",
    invalidBody: (productName, appLabel) =>
      `This page must be opened by ${productName}. Missing or invalid login parameters. Start sign-in again from ${appLabel}.`,
    signinIntro: (productName) => `Sign in to connect ${productName}:`,
    signInContinue: 'Sign in to continue',
    authorizing: (productName) => `Authorizing ${productName}…`,
    doneTitle: (appLabel) => `Success! You can return to ${appLabel}.`,
    doneBody: "If it doesn't continue automatically, you may close this tab.",
    returnTo: (productName) => `Return to ${productName}`,
    errorTitle: 'Login failed',
    errorBody: (appLabel) =>
      `The sign-in request could not be completed. Try signing in with Google again, or start a fresh sign-in from ${appLabel}.`,
    signInAgain: 'Sign in with Google again',
    loadingTitle: 'Connect Rayu CLI',
  },
  km: {
    eyebrow: 'ការចូលគណនីពីឧបករណ៍',
    title: (productName) => `ភ្ជាប់ ${productName}`,
    intro: (productName) =>
      `${productName} បានបើកទំព័រនេះដើម្បីចូលគណនី។ ការអនុញ្ញាតនឹងផ្តល់សិទ្ធិឱ្យកម្មវិធីនោះលើកុំព្យូទ័រនេះចូលប្រើគណនីរបស់អ្នក។ កម្មវិធី RayuCode ផ្សេងទៀតរបស់អ្នកនៅតែមានការចូលគណនីរៀងៗខ្លួន។`,
    appOnComputer: 'កម្មវិធីលើកុំព្យូទ័រនេះ',
    appOnComputerPort: (port) => `កម្មវិធីលើកុំព្យូទ័រនេះ · 127.0.0.1:${port}`,
    terminal: 'terminal របស់អ្នក',
    stepGoogle: 'ចូលគណនីដោយ Google',
    stepAuthorize: (productName) => `អនុញ្ញាត ${productName}`,
    stepReturn: (appLabel) => `ត្រឡប់ទៅ ${appLabel}`,
    loading: 'កំពុងផ្ទុក…',
    invalidTitle: 'មិនអាចប្រើតំណនេះបានទេ',
    invalidBody: (productName, appLabel) =>
      `ទំព័រនេះត្រូវតែបើកដោយ ${productName}។ ព័ត៌មានចូលគណនីខ្វះ ឬមិនត្រឹមត្រូវ។ សូមចាប់ផ្តើមការចូលគណនីម្តងទៀតពី ${appLabel}។`,
    signinIntro: (productName) => `ចូលគណនីដើម្បីភ្ជាប់ ${productName}:`,
    signInContinue: 'ចូលគណនីដើម្បីបន្ត',
    authorizing: (productName) => `កំពុងអនុញ្ញាត ${productName}…`,
    doneTitle: (appLabel) => `ជោគជ័យ! អ្នកអាចត្រឡប់ទៅ ${appLabel} វិញបាន។`,
    doneBody: 'ប្រសិនបើវាមិនបន្តដោយស្វ័យប្រវត្តិទេ អ្នកអាចបិទផ្ទាំងនេះបាន។',
    returnTo: (productName) => `ត្រឡប់ទៅ ${productName}`,
    errorTitle: 'ការចូលគណនីបានបរាជ័យ',
    errorBody: (appLabel) =>
      `មិនអាចបញ្ចប់សំណើចូលគណនីបានទេ។ សូមព្យាយាមចូលគណនីដោយ Google ម្តងទៀត ឬចាប់ផ្តើមការចូលគណនីថ្មីពី ${appLabel}។`,
    signInAgain: 'ចូលគណនីដោយ Google ម្តងទៀត',
    loadingTitle: 'ភ្ជាប់ Rayu CLI',
  },
}

function CliLoginInner() {
  const search = useSearchParams()
  const { data: session, status } = useSession()
  const [phase, setPhase] = useState<Phase>('loading')
  const [message, setMessage] = useState<string>('')
  const [redirectUrl, setRedirectUrl] = useState<string>('')
  const started = useRef(false)
  const reauthDispatched = useRef(false)
  const [lang] = useRelayLang()
  const t = COPY[lang]

  const params = useMemo(() => parseCliLoginParams(search), [search])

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
        url: apiUrl(exchangePathFor(params.client)),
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
      const redirect = buildLoopbackRedirect(params.port, result.code, params.state)
      setRedirectUrl(redirect)
      setPhase('done')
      // Hand the code back to the waiting app on 127.0.0.1.
      window.location.href = redirect
    })()
  }, [status, session, params])

  // Presentation only: map the existing phase to the progress list.
  const productName = clientDisplayName(params?.client ?? 'cli')
  const appLabel =
    params?.client === 'desktop'
      ? 'RayuCode Desktop'
      : params?.client === 'vscode'
        ? 'VS Code'
        : t.terminal

  const steps = (p: Phase): { label: string; state: StepState }[] => {
    const at = p === 'signin' ? 0 : p === 'exchanging' ? 1 : p === 'done' ? 3 : -1
    return [
      { label: t.stepGoogle, state: at > 0 ? 'done' : at === 0 ? 'current' : 'todo' },
      { label: t.stepAuthorize(productName), state: at > 1 ? 'done' : at === 1 ? 'current' : 'todo' },
      { label: t.stepReturn(appLabel), state: at > 2 ? 'done' : 'todo' },
    ]
  }

  return (
    <AuthShell
      eyebrow={t.eyebrow}
      title={t.title(productName)}
      intro={t.intro(productName)}
    >
      <ClientCard
        icon={TERM_ICON}
        name={productName}
        meta={params ? t.appOnComputerPort(params.port) : t.appOnComputer}
      />

      {phase !== 'invalid' && phase !== 'error' && <Steps items={steps(phase)} />}

      {phase === 'loading' && <Status tone="loading" title={t.loading} />}
      {phase === 'invalid' && (
        <Status tone="error" title={t.invalidTitle}>
          {t.invalidBody(productName, appLabel)}
        </Status>
      )}
      {phase === 'signin' && (
        <>
          <p className={s.intro}>{t.signinIntro(productName)}</p>
          <button
            type="button"
            className={s.primary}
            onClick={() => void signIn('google', { callbackUrl: window.location.href })}
          >
            {t.signInContinue}
          </button>
        </>
      )}
      {phase === 'exchanging' && <Status tone="loading" title={t.authorizing(productName)} />}
      {phase === 'done' && (
        <>
          <Status tone="ok" title={t.doneTitle(appLabel)}>
            {t.doneBody}
          </Status>
          {redirectUrl !== '' && (
            <a className={s.action} href={redirectUrl}>
              {t.returnTo(productName)}
            </a>
          )}
        </>
      )}
      {phase === 'error' && (
        <>
          <Status tone="error" title={t.errorTitle} detail={message}>
            {t.errorBody(appLabel)}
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

const TERM_ICON = <SquareTerminal size={20} strokeWidth={1.6} aria-hidden="true" />

export default function CliLoginPage() {
  const [lang] = useRelayLang()
  return (
    <Suspense fallback={<AuthLoading title={COPY[lang].loadingTitle} />}>
      <CliLoginInner />
    </Suspense>
  )
}
