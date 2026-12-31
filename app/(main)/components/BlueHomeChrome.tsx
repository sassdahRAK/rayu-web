'use client'

/**
 * BlueHomeNav is the shared dark site header; BlueHomeFooter is the Blue
 * Aurora footer used on `/`, `/download` and `/product` routes.
 *
 * SiteNav renders BlueHomeNav for every public page, the docs shell, the
 * root 404 and the signed-in console. Pieces that must behave the same
 * everywhere are reused as-is: `useViewer` + `AccountMenu` (session-aware
 * entry and sign out), `LangSwitch` + `useRelayLang` (EN/KM),
 * `useConfirmSignOut` (guarded sign out) and the mandatory `Fox.svg` mark.
 *
 * Desktop (≥1024px): full-bleed #050B1C bar — logo (with the elevated KH/EN
 * language superscript), Dashboard ▾ (signed in only), Product ▾, Plans ▾,
 * Docs, Resources ▾, Sign in/account and Get Start for guests (the account
 * menu replaces Get Start when signed in). The dropdowns are
 * disclosure buttons that never navigate: Arrow keys move through the links,
 * Home/End jump, Escape closes and returns focus to the trigger, Tab and an
 * outside press close them, and only one is open at once.
 *
 * Below 1024px: the nav and account move into a right-side `role="dialog"`
 * drawer with the same menus as accordions, a direct Docs link, account
 * block and Get Start for guests; it traps focus, locks body scroll, closes
 * on Escape/backdrop/route change and restores focus to the menu button. The
 * elevated KH/EN superscript on both lockups keeps language switching one tap
 * away.
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Activity,
  Boxes,
  ChevronDown,
  ChevronRight,
  Code2,
  Coins,
  CreditCard,
  ExternalLink,
  Gift,
  Globe,
  HelpCircle,
  History,
  Info,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Menu as MenuIcon,
  Monitor,
  Network,
  Palette,
  ReceiptText,
  Share2,
  Terminal,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import { HOME_PATH, signOutToLanding } from '@/lib/homeNavigation'
import {
  ACCOUNT_MENU,
  DASHBOARD_MENU,
  PLANS_MENU,
  PLAN_ACCOUNT_MENU,
  PRODUCT_MENU,
  RESOURCES_MENU,
  SITE_NAV,
  STUDIO_URL,
  isCurrent,
  isNavKeyActive,
  type DashboardMenuKey,
  type PlanAccountMenuKey,
  type PlansMenuKey,
  type ProductMenuKey,
  type ResourcesMenuKey,
  type SiteNavKey,
} from '@/lib/siteNav'
import { useViewer } from '@/components/app/useViewer'
import { useConfirmSignOut } from '@/components/app/ConfirmSignOut'
import AccountMenu from './AccountMenu'
import HeaderThemeButton from './HeaderThemeButton'
import LangSwitch from './LangSwitch'
import NavAccountSummaryView from './NavAccountSummary'
import { ACCOUNT_GROUP_TITLE, accountLook } from './accountNav'
import { notifySamePageHash } from './navHash'
import { useNavAccountSummary } from './useNavAccountSummary'
import { CHROME_TEXT, useRelayLang, type ChromeText, type RelayLang } from './relayLang'
import styles from './BlueHomeChrome.module.css'

/** Public social profiles (same destinations as the shared footer). */
const SOCIAL_LINKS: { label: string; href: string; d: string }[] = [
  {
    label: 'Facebook',
    href: 'https://web.facebook.com/profile.php?id=61564054611610',
    d: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  },
  {
    label: 'X',
    href: 'https://x.com/ChoengRayu',
    d: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/rayu-choeng-351243335/',
    d: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  },
  {
    label: 'Telegram',
    href: 'https://t.me/rayu_code',
    d: 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',
  },
]

/** Verified public open-source repository (same URL as GithubStars + paper footer). */
const GITHUB_URL = 'https://github.com/Choeng-Rayu/rayucode-v2'

/** GitHub mark (24×24) used by the blue and regular footer repository links. */
export function GitHubMark({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  )
}

interface MenuItem {
  key: string
  href: string
  label: string
  Icon?: LucideIcon
  /** Set when the label is Khmer copy. */
  lang?: 'km'
  external?: boolean
}

interface MenuSection {
  id: string
  title?: string
  /** Set when the section title is Khmer copy. */
  lang?: 'km'
  items: MenuItem[]
}

type MenuId = 'product' | 'plans' | 'dashboard' | 'resources'

const CLOSED_ACCORDIONS: Record<MenuId, boolean> = {
  product: false,
  plans: false,
  dashboard: false,
  resources: false,
}

/** Product ▾ item presentation, keyed by the routes in lib/siteNav. */
function productSections(text: ChromeText, km: boolean): MenuSection[] {
  const look: Record<ProductMenuKey, { label: string; Icon: LucideIcon }> = {
    overview: { label: text.overview, Icon: LayoutGrid },
    cli: { label: 'CLI', Icon: Terminal },
    vscode: { label: 'VS Code', Icon: Code2 },
    desktop: { label: 'Desktop', Icon: Monitor },
    studio: { label: 'Studio', Icon: Globe },
    swarm: { label: 'Swarm', Icon: Network },
  }
  return [
    {
      id: 'product',
      items: PRODUCT_MENU.map((item) => {
        const meta = look[item.key]
        return {
          key: item.key,
          href: item.href,
          label: meta.label,
          Icon: meta.Icon,
          ...(km ? { lang: 'km' as const } : {}),
        }
      }),
    },
  ]
}

/** Plans ▾ presentation: public entries always, account shortcuts when signed in. */
function planSections(text: ChromeText, km: boolean, signedIn: boolean): MenuSection[] {
  const publicLook: Record<PlansMenuKey, { label: string; Icon: LucideIcon }> = {
    plans: { label: text.plans, Icon: CreditCard },
    models: { label: text.modelsAndRates, Icon: Boxes },
    credits: { label: text.creditsAndLimits, Icon: Coins },
  }
  const accountLookMap: Record<PlanAccountMenuKey, { label: string; Icon: LucideIcon }> = {
    subscription: { label: text.mySubscription, Icon: CreditCard },
    credits: { label: text.credits, Icon: Wallet },
    billing: { label: text.billingInvoices, Icon: ReceiptText },
  }
  const sections: MenuSection[] = [
    {
      id: 'plans-public',
      items: PLANS_MENU.map((item) => ({
        key: item.key,
        href: item.href,
        label: publicLook[item.key].label,
        Icon: publicLook[item.key].Icon,
        ...(km ? { lang: 'km' as const } : {}),
      })),
    },
  ]
  if (signedIn) {
    sections.push({
      id: 'plans-account',
      title: text.yourAccount,
      ...(km ? { lang: 'km' as const } : {}),
      items: PLAN_ACCOUNT_MENU.map((item) => ({
        key: item.key,
        href: item.href,
        label: accountLookMap[item.key].label,
        Icon: accountLookMap[item.key].Icon,
        ...(km ? { lang: 'km' as const } : {}),
      })),
    })
  }
  return sections
}

/** Dashboard ▾ presentation (signed in only), keyed by lib/siteNav. */
function dashboardSections(text: ChromeText, km: boolean): MenuSection[] {
  const look: Record<DashboardMenuKey, { label: string; Icon: LucideIcon }> = {
    overview: { label: text.overview, Icon: LayoutDashboard },
    usage: { label: text.usage, Icon: Activity },
    apiKeys: { label: text.apiKeys, Icon: KeyRound },
    models: { label: text.nav.models, Icon: Boxes },
    team: { label: text.team, Icon: Users },
    referrals: { label: text.referrals, Icon: Gift },
  }
  return [
    {
      id: 'dashboard',
      items: DASHBOARD_MENU.map((item) => ({
        key: item.key,
        href: item.href,
        label: look[item.key].label,
        Icon: look[item.key].Icon,
        ...(km ? { lang: 'km' as const } : {}),
      })),
    },
  ]
}

/** Resources ▾ presentation grouped into Learn and Community. */
function resourceSections(text: ChromeText, km: boolean): MenuSection[] {
  const look: Record<ResourcesMenuKey, { label: string; Icon: LucideIcon }> = {
    faq: { label: text.nav.faq, Icon: HelpCircle },
    about: { label: text.nav.about, Icon: Info },
    changelog: { label: text.changelog, Icon: History },
    brand: { label: text.brand, Icon: Palette },
    social: { label: text.social, Icon: Share2 },
    support: { label: text.support, Icon: LifeBuoy },
  }
  const groups: { group: 'learn' | 'connect'; title: string }[] = [
    { group: 'learn', title: text.learn },
    { group: 'connect', title: text.community },
  ]
  return groups.map(({ group, title }) => ({
    id: `resources-${group}`,
    title,
    ...(km ? { lang: 'km' as const } : {}),
    items: RESOURCES_MENU.filter((item) => item.group === group).map((item) => ({
      key: item.key,
      href: item.href,
      label: look[item.key].label,
      Icon: look[item.key].Icon,
      ...('external' in item && item.external ? { external: true } : {}),
      ...(km ? { lang: 'km' as const } : {}),
    })),
  }))
}

/** Localized label for each top-level entry (shared chrome dictionary). */
function navLabel(key: SiteNavKey, text: ChromeText): string {
  if (key === 'dashboard') return text.dashboard
  if (key === 'product') return text.product
  if (key === 'plans') return text.plans
  if (key === 'docs') return text.nav.docs
  return text.resources
}

/** Opposite-language code + flag raised as a superscript beside the header/drawer wordmark. */
const LOGO_LANG_SWAP: Record<RelayLang, { code: string; label: string; flag: 'km' | 'en' }> = {
  en: { code: 'KH', label: 'Switch to Khmer language', flag: 'km' },
  km: { code: 'EN', label: 'ប្តូរទៅភាសាអង់គ្លេស', flag: 'en' },
}

/**
 * Shared 14×10 frame for the language-superscript flags. The clip path id is
 * derived from `useId` so the header and drawer lockups (two live copies in
 * the DOM) never collide on a shared id.
 */
function FlagIcon({ children }: { children: ReactNode }) {
  const clipId = `lang-flag-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg
      className={styles.flagIcon}
      viewBox="0 0 14 10"
      width={14}
      height={10}
      aria-hidden="true"
      focusable="false"
    >
      <clipPath id={clipId}>
        <rect width="14" height="10" rx="1.5" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>{children}</g>
      <rect
        x="0.35"
        y="0.35"
        width="13.3"
        height="9.3"
        rx="1.25"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.42"
        strokeWidth="0.7"
      />
    </svg>
  )
}

/** Cambodia — blue/red/blue triband with a white Angkor Wat silhouette. */
function KhFlag() {
  return (
    <FlagIcon>
      <rect width="14" height="10" fill="#032EA1" />
      <rect y="2.5" width="14" height="5" fill="#E00025" />
      <g fill="#FFFFFF">
        <rect x="3.6" y="5.9" width="6.8" height="1.1" />
        <polygon points="6.25,6 6.7,4 7,3.15 7.3,4 7.75,6" />
        <polygon points="4.5,6 4.85,4.7 5,4.15 5.15,4.7 5.5,6" />
        <polygon points="8.5,6 8.85,4.7 9,4.15 9.15,4.7 9.5,6" />
      </g>
    </FlagIcon>
  )
}

/** United Kingdom — simplified Union Jack (blue field, saltire, St George cross). */
function EnFlag() {
  return (
    <FlagIcon>
      <rect width="14" height="10" fill="#012169" />
      <path d="M0 0 14 10M14 0 0 10" stroke="#FFFFFF" strokeWidth="2.4" />
      <path d="M0 0 14 10M14 0 0 10" stroke="#C8102E" strokeWidth="1.05" />
      <path d="M7 0V10M0 5H14" stroke="#FFFFFF" strokeWidth="3.6" />
      <path d="M7 0V10M0 5H14" stroke="#C8102E" strokeWidth="2" />
    </FlagIcon>
  )
}

function BrandLockup({
  href,
  label,
  priority = false,
  className = '',
  onClick,
  lang,
  onToggleLang,
  englishWordmark = false,
}: {
  href: string
  label: string
  priority?: boolean
  className?: string
  onClick?: () => void
  /** Current chrome language; enables the bilingual header/drawer lockup. */
  lang?: RelayLang
  onToggleLang?: () => void
  /** Keep the wordmark in English ("RayuCode") even when the chrome language is Khmer. */
  englishWordmark?: boolean
}) {
  const bilingual = lang !== undefined && onToggleLang !== undefined
  const km = lang === 'km'
  const wordmark = km && !englishWordmark ? 'រាយុកូដ' : 'RayuCode'
  const wordLang = englishWordmark ? 'en' : km ? 'km' : undefined
  const logo = (
    <Link
      className={`${styles.logo}${className ? ` ${className}` : ''}`}
      href={href}
      aria-label={label}
      onClick={onClick}
      {...(km ? { lang: 'km' as const } : {})}
    >
      <Image
        className={styles.fox}
        src="/brand/Fox.svg"
        width={36}
        height={36}
        alt=""
        unoptimized
        {...(priority ? { preload: true } : {})}
      />
      {bilingual ? (
        <span className={styles.wordBox}>
          <span className={styles.word} {...(wordLang ? { lang: wordLang } : {})}>
            {wordmark}
          </span>
          <svg
            className={styles.wordLine}
            viewBox="0 0 84 6"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M1 4.7C15 2.8 31 1.2 47 1.1C61 1 73 2.1 83 4.4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </span>
      ) : (
        <span className={styles.word} {...(wordLang ? { lang: wordLang } : {})}>
          {wordmark}
        </span>
      )}
    </Link>
  )

  if (lang === undefined || onToggleLang === undefined) return logo
  const swap = LOGO_LANG_SWAP[lang]
  return (
    <span className={styles.lockup}>
      {logo}
      <button
        type="button"
        className={styles.langSwap}
        aria-label={swap.label}
        title={swap.label}
        lang={lang}
        onClick={onToggleLang}
      >
        <span className={styles.langBadge} lang="en" aria-hidden="true">
          {swap.flag === 'km' ? <KhFlag /> : <EnFlag />}
          {swap.code}
        </span>
      </button>
    </span>
  )
}

function DesktopMenu({
  id,
  label,
  active,
  open,
  variant,
  sections,
  pathname,
  km,
  opensInNewTab,
  summary,
  onOpen,
  onClose,
}: {
  id: string
  label: string
  active: boolean
  open: boolean
  variant: MenuId
  sections: MenuSection[]
  pathname: string | null
  km: boolean
  opensInNewTab: string
  summary?: ReactNode
  onOpen: () => void
  onClose: () => void
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<'first' | 'last' | null>(null)
  const openTimer = useRef<number | null>(null)
  const closeTimer = useRef<number | null>(null)

  const clearTimers = useCallback(() => {
    if (openTimer.current !== null) window.clearTimeout(openTimer.current)
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current)
    openTimer.current = null
    closeTimer.current = null
  }, [])

  useEffect(() => clearTimers, [clearTimers])

  // Outside press and Escape close the open panel; Escape returns focus.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) onClose()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      onClose()
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  // Focus the first/last link once a keyboard-opened panel has rendered.
  useEffect(() => {
    if (!open) {
      pendingFocus.current = null
      return
    }
    const edge = pendingFocus.current
    pendingFocus.current = null
    if (!edge) return
    const links = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('a[href]') ?? [])
    const target = edge === 'first' ? links[0] : links[links.length - 1]
    target?.focus()
  }, [open])

  // Hover intent: open after 120ms, close after 200ms (mouse/fine pointer only).
  const onPointerEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
    if (open || openTimer.current !== null) return
    openTimer.current = window.setTimeout(() => {
      openTimer.current = null
      onOpen()
    }, 120)
  }

  const onPointerLeave = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current)
      openTimer.current = null
    }
    if (!open || closeTimer.current !== null) return
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null
      onClose()
    }, 200)
  }

  const panelItems = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>('a[href]') ?? [])

  const onTriggerKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const edge = e.key === 'ArrowDown' ? 'first' : 'last'
    if (open) {
      const links = panelItems()
      const target = edge === 'first' ? links[0] : links[links.length - 1]
      target?.focus()
      return
    }
    pendingFocus.current = edge
    onOpen()
  }

  const onPanelKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const links = panelItems()
    if (links.length === 0) return
    const at = links.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      links[(at + 1 + links.length) % links.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      links[at <= 0 ? links.length - 1 : at - 1]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      links[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      links[links.length - 1]?.focus()
    } else if (e.key === 'Tab') {
      onClose()
    }
  }

  return (
    <div ref={wrapRef} className={styles.menuWrap} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      <button
        ref={triggerRef}
        type="button"
        className={`${styles.navBtn}${active ? ` ${styles.navBtnActive}` : ''}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          clearTimers()
          if (open) onClose()
          else onOpen()
        }}
        onKeyDown={onTriggerKeyDown}
        {...(km ? { lang: 'km' as const } : {})}
      >
        {label}
        <ChevronDown
          className={`${styles.chev}${open ? ` ${styles.chevOpen}` : ''}`}
          size={14}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          ref={panelRef}
          id={id}
          className={`${styles.panel}${variant === 'product' || variant === 'plans' ? ` ${styles.panelWide}` : ''}${
            variant === 'resources' ? ` ${styles.panelRight}` : ''
          }`}
          onKeyDown={onPanelKeyDown}
        >
          {summary}
          {sections.map((section) => (
            <div key={section.id} className={styles.panelSection}>
              {section.title && (
                <p className={styles.panelGroup} {...(section.lang ? { lang: section.lang } : {})}>
                  {section.title}
                </p>
              )}
              {section.items.map((item) => {
                const Icon = item.Icon
                const body = (
                  <>
                    {Icon && (
                      <span className={styles.panelIcon} aria-hidden="true">
                        <Icon size={20} strokeWidth={1.5} />
                      </span>
                    )}
                    <span className={styles.panelText}>
                      <span className={styles.panelName}>{item.label}</span>
                    </span>
                    {item.external && (
                      <ExternalLink className={styles.panelExtIcon} size={14} strokeWidth={1.6} aria-hidden="true" />
                    )}
                  </>
                )
                if (item.external) {
                  return (
                    <a
                      key={item.key}
                      className={styles.panelItem}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${item.label} (${opensInNewTab})`}
                      onClick={onClose}
                      {...(item.lang ? { lang: item.lang } : {})}
                    >
                      {body}
                    </a>
                  )
                }
                return (
                  <Link
                    key={item.key}
                    className={styles.panelItem}
                    href={item.href}
                    aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}
                    onClick={(e) => {
                      notifySamePageHash(e, item.href)
                      onClose()
                    }}
                    {...(item.lang ? { lang: item.lang } : {})}
                  >
                    {body}
                  </Link>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function BlueHomeNav() {
  const pathname = usePathname()
  const viewer = useViewer()
  const signedIn = viewer !== null
  const [lang, setLang] = useRelayLang()
  const text = CHROME_TEXT[lang]
  const km = lang === 'km'
  const kmAttr = km ? { lang: 'km' as const } : {}

  const [openMenu, setOpenMenu] = useState<MenuId | null>(null)
  const [drawer, setDrawer] = useState(false)
  const [drawerAccordions, setDrawerAccordions] = useState<Record<MenuId, boolean>>(CLOSED_ACCORDIONS)

  const drawerBtnRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  const { requestSignOut, signOutDialog } = useConfirmSignOut(signOutToLanding)

  // Route change closes every open surface and resets accordion state.
  useEffect(() => {
    setOpenMenu(null)
    setDrawer(false)
    setDrawerAccordions(CLOSED_ACCORDIONS)
  }, [pathname])

  // Guarded so a closing menu never clobbers the one that just opened.
  const closeMenuFor = useCallback(
    (id: MenuId) => setOpenMenu((current) => (current === id ? null : current)),
    [],
  )
  const closeProductMenu = useCallback(() => closeMenuFor('product'), [closeMenuFor])
  const closePlansMenu = useCallback(() => closeMenuFor('plans'), [closeMenuFor])
  const closeDashboardMenu = useCallback(() => closeMenuFor('dashboard'), [closeMenuFor])
  const closeResourcesMenu = useCallback(() => closeMenuFor('resources'), [closeMenuFor])
  const closeForMenu: Record<MenuId, () => void> = {
    product: closeProductMenu,
    plans: closePlansMenu,
    dashboard: closeDashboardMenu,
    resources: closeResourcesMenu,
  }

  const closeDrawer = useCallback((returnFocus: boolean) => {
    setDrawer(false)
    setDrawerAccordions(CLOSED_ACCORDIONS)
    if (returnFocus) drawerBtnRef.current?.focus()
  }, [])

  const toggleLang = useCallback(() => setLang(lang === 'en' ? 'km' : 'en'), [lang, setLang])

  // Drawer: initial focus, scroll lock, focus trap, Escape closes + restores focus.
  useEffect(() => {
    if (!drawer) return
    const root = drawerRef.current
    if (!root) return
    closeBtnRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeDrawer(true)
        return
      }
      if (e.key !== 'Tab') return
      const list = Array.from(root.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')).filter(
        (el) => el.getClientRects().length > 0,
      )
      if (list.length === 0) return
      const first = list[0]
      const last = list[list.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || !root.contains(active))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !root.contains(active))) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [drawer, closeDrawer])

  const navItems = SITE_NAV.filter((item) => item.auth !== 'signed-in' || signedIn)
  const sectionsFor = (id: MenuId): MenuSection[] => {
    if (id === 'product') return productSections(text, km)
    if (id === 'plans') return planSections(text, km, signedIn)
    if (id === 'dashboard') return dashboardSections(text, km)
    return resourceSections(text, km)
  }
  const toggleAccordion = (id: MenuId) => {
    setDrawerAccordions((current) => ({ ...current, [id]: !current[id] }))
  }
  const accountSummary = useNavAccountSummary(signedIn && (openMenu === 'plans' || drawer))
  const accountItems = accountLook(text)
  const accountGroups = (['billing', 'account'] as const).map((group) => ({
    id: group,
    title: ACCOUNT_GROUP_TITLE[group](text),
    items: ACCOUNT_MENU.filter((item) => item.group === group),
  }))

  return (
    <>
      <header className={`bhn-shell ${styles.shell}`}>
        <div className={styles.bar}>
          <div className={styles.brand}>
            <BrandLockup
              href={HOME_PATH}
              label={text.homeAria}
              priority
              lang={lang}
              onToggleLang={toggleLang}
              englishWordmark
            />
          </div>

          <nav className={styles.nav} aria-label={text.mainNav} {...kmAttr}>
            {navItems.map((item) => {
              if (item.menu) {
                const menuId = item.key as MenuId
                return (
                  <DesktopMenu
                    key={item.key}
                    id={`bh-${item.key}-menu`}
                    label={navLabel(item.key, text)}
                    active={isNavKeyActive(pathname, item.key)}
                    open={openMenu === menuId}
                    variant={menuId}
                    sections={sectionsFor(menuId)}
                    pathname={pathname}
                    km={km}
                    opensInNewTab={text.opensInNewTab}
                    summary={
                      menuId === 'plans' && signedIn && accountSummary ? (
                        <NavAccountSummaryView
                          summary={accountSummary}
                          text={text}
                          km={km}
                          className={styles.panelSummary}
                        />
                      ) : undefined
                    }
                    onOpen={() => setOpenMenu(menuId)}
                    onClose={closeForMenu[menuId]}
                  />
                )
              }
              return (
                <Link
                  key={item.key}
                  className={styles.navLink}
                  href={item.href}
                  aria-current={isNavKeyActive(pathname, item.key) ? 'page' : undefined}
                  {...kmAttr}
                >
                  {navLabel(item.key, text)}
                </Link>
              )
            })}
          </nav>

          <div className={styles.right}>
            <HeaderThemeButton />
            <div className={styles.account}>
              {signedIn && viewer ? (
                <AccountMenu user={viewer} />
              ) : (
                <Link className={styles.signIn} href="/sign-in" {...kmAttr}>
                  {text.signIn}
                </Link>
              )}
            </div>
            {!signedIn && (
              <Link className={styles.cta} href="/download" {...kmAttr}>
                <span {...kmAttr}>{text.getStarted}</span>
                <ChevronRight size={19} strokeWidth={3} aria-hidden="true" />
              </Link>
            )}
            <button
              ref={drawerBtnRef}
              type="button"
              className={styles.burger}
              aria-label={drawer ? text.closeMenu : text.openMenu}
              aria-expanded={drawer}
              aria-controls="mobile-menu"
              onClick={() => (drawer ? closeDrawer(false) : setDrawer(true))}
              {...kmAttr}
            >
              {drawer ? (
                <X size={22} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <MenuIcon size={22} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {drawer && (
        <div className={styles.drawerLayer}>
          <div className={styles.backdrop} aria-hidden="true" onClick={() => closeDrawer(true)} />
          <div
            ref={drawerRef}
            id="mobile-menu"
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-label={text.menu}
            {...kmAttr}
          >
            <div className={styles.drawerHead}>
              <BrandLockup
                href={HOME_PATH}
                label={text.homeAria}
                onClick={() => closeDrawer(false)}
                lang={lang}
                onToggleLang={toggleLang}
                englishWordmark
              />
              <button
                ref={closeBtnRef}
                type="button"
                className={styles.iconBtn}
                aria-label={text.closeMenu}
                onClick={() => closeDrawer(true)}
                {...kmAttr}
              >
                <X size={22} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className={styles.drawerBody}>
              {navItems.map((item) => {
                if (!item.menu) {
                  return (
                    <Link
                      key={item.key}
                      className={styles.drawerLink}
                      href={item.href}
                      aria-current={isNavKeyActive(pathname, item.key) ? 'page' : undefined}
                      onClick={(e) => {
                        notifySamePageHash(e, item.href)
                        closeDrawer(false)
                      }}
                      {...kmAttr}
                    >
                      {navLabel(item.key, text)}
                    </Link>
                  )
                }
                const menuId = item.key as MenuId
                const expanded = drawerAccordions[menuId]
                return (
                  <div key={item.key} className={styles.drawerMenuGroup}>
                    <button
                      type="button"
                      className={`${styles.accBtn}${isNavKeyActive(pathname, item.key) ? ` ${styles.accBtnActive}` : ''}`}
                      aria-expanded={expanded}
                      aria-controls={`bh-drawer-${item.key}`}
                      onClick={() => toggleAccordion(menuId)}
                    >
                      <span {...kmAttr}>{navLabel(item.key, text)}</span>
                      <ChevronDown
                        className={`${styles.chev}${expanded ? ` ${styles.chevOpen}` : ''}`}
                        size={18}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                    <div id={`bh-drawer-${item.key}`} className={styles.accPanel} hidden={!expanded}>
                      {sectionsFor(menuId).map((section) => (
                        <div key={section.id} className={styles.drawerSection}>
                          {section.title && (
                            <p
                              className={styles.drawerGroup}
                              {...(section.lang ? { lang: section.lang } : {})}
                            >
                              {section.title}
                            </p>
                          )}
                          {section.items.map((menuItem) => {
                            const Icon = menuItem.Icon
                            if (menuItem.external) {
                              return (
                                <a
                                  key={menuItem.key}
                                  className={styles.drawerItem}
                                  href={menuItem.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`${menuItem.label} (${text.opensInNewTab})`}
                                  onClick={() => closeDrawer(false)}
                                  {...(menuItem.lang ? { lang: menuItem.lang } : {})}
                                >
                                  {Icon && <Icon size={20} strokeWidth={1.5} aria-hidden="true" />}
                                  <span>{menuItem.label}</span>
                                  <ExternalLink
                                    className={styles.extIcon}
                                    size={14}
                                    strokeWidth={1.6}
                                    aria-hidden="true"
                                  />
                                </a>
                              )
                            }
                            return (
                              <Link
                                key={menuItem.key}
                                className={styles.drawerItem}
                                href={menuItem.href}
                                aria-current={isCurrent(pathname, menuItem.href) ? 'page' : undefined}
                                onClick={(e) => {
                                  notifySamePageHash(e, menuItem.href)
                                  closeDrawer(false)
                                }}
                                {...(menuItem.lang ? { lang: menuItem.lang } : {})}
                              >
                                {Icon && <Icon size={20} strokeWidth={1.5} aria-hidden="true" />}
                                <span>{menuItem.label}</span>
                              </Link>
                            )
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}

              <div className={styles.drawerAccount}>
                {signedIn && viewer ? (
                  <>
                    <div className={styles.who}>
                      <b>{viewer.name ?? text.rayuAccount}</b>
                      {viewer.email && <small>{viewer.email}</small>}
                    </div>
                    {accountSummary && (
                      <NavAccountSummaryView
                        summary={accountSummary}
                        text={text}
                        km={km}
                        className={styles.drawerSummary}
                      />
                    )}
                    {accountGroups.map((group) => (
                      <div key={group.id} className={styles.drawerSection}>
                        <p className={styles.drawerGroup} {...kmAttr}>
                          {group.title}
                        </p>
                        {group.items.map((item) => {
                          const { label, Icon } = accountItems[item.key]
                          return (
                            <Link
                              key={item.key}
                              className={styles.drawerAccountLink}
                              href={item.href}
                              onClick={(e) => {
                                notifySamePageHash(e, item.href)
                                closeDrawer(false)
                              }}
                            >
                              <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                              <span {...kmAttr}>{label}</span>
                            </Link>
                          )
                        })}
                      </div>
                    ))}
                    <a
                      className={styles.drawerAccountLink}
                      href={STUDIO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => closeDrawer(false)}
                    >
                      <Globe size={18} strokeWidth={1.6} aria-hidden="true" />
                      <span>Rayu Studio</span>
                      <ExternalLink className={styles.extIcon} size={14} strokeWidth={1.6} aria-hidden="true" />
                      <span className={styles.srOnly} {...kmAttr}>
                        {' '}
                        ({text.opensInNewTab})
                      </span>
                    </a>
                    <button
                      type="button"
                      className={`${styles.drawerAccountLink} ${styles.drawerSignOut}`}
                      onClick={() => {
                        closeDrawer(false)
                        requestSignOut()
                      }}
                    >
                      <LogOut size={18} strokeWidth={1.6} aria-hidden="true" />
                      <span {...kmAttr}>{text.signOut}</span>
                    </button>
                  </>
                ) : (
                  <Link className={styles.drawerSignIn} href="/sign-in" onClick={() => closeDrawer(false)} {...kmAttr}>
                    {text.signIn}
                  </Link>
                )}
              </div>

              {!signedIn && (
                <Link
                  className={`${styles.btn} ${styles.drawerCta}`}
                  href="/download"
                  onClick={() => closeDrawer(false)}
                  {...kmAttr}
                >
                  <span {...kmAttr}>{text.getStarted}</span>
                  <ChevronRight size={19} strokeWidth={3} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {signOutDialog}
    </>
  )
}

interface FooterLink {
  href: string
  label: string
  /** True when the label is Khmer copy with its own `lang="km"`. */
  khmer?: boolean
  external?: boolean
  /** Render the GitHub mark before the label. */
  github?: boolean
  /** Optional localized accessible name for an external link. */
  ariaLabel?: string
}

export function BlueHomeFooter() {
  const [lang] = useRelayLang()
  const text = CHROME_TEXT[lang]
  const km = lang === 'km'
  const kmAttr = km ? { lang: 'km' as const } : {}

  const productLinks: FooterLink[] = [
    { href: '/download', label: text.download, khmer: true },
    { href: '/product', label: text.overview, khmer: true },
    { href: '/product/cli', label: 'CLI' },
    { href: '/product/vscode', label: 'VS Code' },
    { href: '/product/desktop', label: 'Desktop' },
    { href: '/download#studio', label: 'Studio' },
    { href: '/product/swarm', label: 'Swarm' },
    {
      href: GITHUB_URL,
      label: 'GitHub',
      khmer: true,
      external: true,
      github: true,
      ariaLabel: `${km ? 'ឃ្លាំងកូដបើកចំហរបស់ RayuCode នៅលើ' : 'RayuCode open-source repository on'} GitHub (${text.opensInNewTab})`,
    },
  ]
  const learnLinks: FooterLink[] = [
    { href: '/plans', label: text.plans, khmer: true },
    { href: '/models', label: text.modelsAndRates, khmer: true },
    { href: '/docs/19-credits-and-limits', label: text.creditsAndLimits, khmer: true },
    { href: '/docs', label: text.nav.docs, khmer: true },
    { href: '/faq', label: text.questions, khmer: true },
    { href: '/changelog', label: text.changelog, khmer: true },
  ]
  const companyLinks: FooterLink[] = [
    { href: '/about', label: text.aboutRayu, khmer: true },
    { href: '/about#moments', label: text.events, khmer: true },
    { href: '/social', label: text.community, khmer: true },
    { href: '/terms', label: text.terms, khmer: true },
    { href: '/refund-policy', label: text.refundPolicy, khmer: true },
    { href: '/privacy', label: text.privacy, khmer: true },
    { href: 'https://t.me/rayu_code', label: text.telegramCommunity, khmer: true, external: true },
    { href: 'https://t.me/rayucode', label: text.supportTelegram, khmer: true, external: true },
  ]

  const renderLinks = (items: FooterLink[]) =>
    items.map((item) => {
      const langProps = km && item.khmer ? kmAttr : {}
      return (
        <li key={item.href}>
          {item.external ? (
            <a
              className={styles.footLink}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.ariaLabel}
              {...langProps}
            >
              {item.github && <GitHubMark size={18} />}
              {item.label}
              <span className={styles.srOnly}> ({text.opensInNewTab})</span>
            </a>
          ) : (
            <Link
              className={styles.footLink}
              href={item.href}
              onClick={(e) => notifySamePageHash(e, item.href)}
              {...langProps}
            >
              {item.label}
            </Link>
          )}
        </li>
      )
    })

  return (
    <footer className={styles.footer}>
      <div className={styles.footWrap}>
        <div className={styles.footGrid}>
          <div className={styles.footBrand}>
            <BrandLockup href={HOME_PATH} label={text.homeAria} className={styles.logoFooter} lang={lang} />
            <p className={styles.footBlurb} {...kmAttr}>
              {text.footerBlurb}
            </p>
            <ul className={styles.socials}>
              {SOCIAL_LINKS.map((s) => (
                <li key={s.label}>
                  <a
                    className={styles.socialLink}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${km ? 'RayuCode នៅលើ' : 'RayuCode on'} ${s.label} (${text.opensInNewTab})`}
                    title={s.label}
                    {...(km ? { lang: 'km' as const } : {})}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                      <path d={s.d} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav className={styles.footCol} aria-labelledby="bh-foot-product">
            <p className={styles.footHead} id="bh-foot-product" {...kmAttr}>
              {text.footerProduct}
            </p>
            <ul className={styles.footList}>{renderLinks(productLinks)}</ul>
          </nav>

          <nav className={styles.footCol} aria-labelledby="bh-foot-learn">
            <p className={styles.footHead} id="bh-foot-learn" {...kmAttr}>
              {text.plansLearn}
            </p>
            <ul className={styles.footList}>{renderLinks(learnLinks)}</ul>
          </nav>

          <nav className={styles.footCol} aria-labelledby="bh-foot-company">
            <p className={styles.footHead} id="bh-foot-company" {...kmAttr}>
              {text.companyLegal}
            </p>
            <ul className={styles.footList}>{renderLinks(companyLinks)}</ul>
          </nav>
        </div>

        <div className={styles.footBottom}>
          <span className={styles.copy}>
            © {new Date().getFullYear()} <span className={styles.wordSmall}>RayuCode</span>
            <span aria-hidden="true"> · </span>
            <span className={styles.wordKm} lang="km">
              រាយុកូដ
            </span>
          </span>
          <span {...kmAttr}>{text.madeIn}</span>
          <div className={styles.footLang}>
            <span className={styles.footLangLabel} {...kmAttr}>
              {text.language}
            </span>
            <LangSwitch text={text} />
          </div>
        </div>

        <p className={styles.colophon} {...kmAttr}>
          {text.typefaces}{' '}
          <a href="/relay/OFL-KantumruyPro.txt" target="_blank" rel="noopener noreferrer">
            Kantumruy Pro
            <span className={styles.srOnly}> ({text.opensInNewTab})</span>
          </a>{' '}
          ·{' '}
          <a href="/relay/OFL-RayuKhmer.txt" target="_blank" rel="noopener noreferrer">
            Rayu Khmer
            <span className={styles.srOnly}> ({text.opensInNewTab})</span>
          </a>{' '}
          (SIL OFL 1.1) · Rayu Custom ({text.internalReview})
        </p>
      </div>
    </footer>
  )
}
