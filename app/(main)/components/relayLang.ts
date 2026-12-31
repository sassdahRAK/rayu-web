'use client'

import { useSyncExternalStore } from 'react'

/**
 * Shared-chrome language — EN / ខ្មែរ.
 *
 * There is no locale routing; this preference drives the shared chrome and
 * every public page that reads it through `useRelayLang` / `LocalText`. The
 * choice is stored in localStorage["rayu-lang"], mirrored to <html data-lang>
 * before paint by the inline script in app/layout.tsx, and kept in sync with
 * `<html lang>` on mount, on toggle and across tabs via the storage event.
 */
export type RelayLang = 'en' | 'km'

export const LANG_STORAGE_KEY = 'rayu-lang'
export const LANG_EVENT = 'rayu:lang'

export interface ChromeText {
  skip: string
  mainNav: string
  homeAria: string
  nav: { models: string; pricing: string; docs: string; faq: string; about: string }
  theme: string
  themeToLight: string
  themeToDark: string
  language: string
  langEn: string
  langKm: string
  openMenu: string
  closeMenu: string
  signIn: string
  dashboard: string
  install: string
  installRayu: string
  getStarted: string
  /** Home-only chrome labels for the Blue Aurora header, drawer and footer. */
  download: string
  product: string
  overview: string
  productOverviewDesc: string
  productCliDesc: string
  productVscodeDesc: string
  productDesktopDesc: string
  productStudioDesc: string
  productSwarmDesc: string
  menu: string
  plansLearn: string
  companyLegal: string
  events: string
  community: string
  opensInNewTab: string
  drawerExplore: string
  installSub: string
  brand: string
  footerBlurb: string
  footerProduct: string
  footerPricing: string
  footerResources: string
  plans: string
  modelsAndRates: string
  creditsAndLimits: string
  resources: string
  usage: string
  referrals: string
  mySubscription: string
  credits: string
  billingInvoices: string
  settings: string
  signedInApps: string
  social: string
  support: string
  yourAccount: string
  learn: string
  subscriptionAndBilling: string
  creditsLeft: string
  extraCredits: string
  questions: string
  changelog: string
  aboutRayu: string
  telegramCommunity: string
  supportTelegram: string
  terms: string
  refundPolicy: string
  privacy: string
  madeIn: string
  vscodeExtension: string
  typefaces: string
  internalReview: string
  apiKeys: string
  team: string
  planAndBilling: string
  signOut: string
  account: string
  rayuAccount: string
  switchToLightTitle: string
  switchToDarkTitle: string
}

const EN: ChromeText = {
  skip: 'Skip to content',
  mainNav: 'Main',
  homeAria: 'RayuCode home',
  nav: { models: 'Models', pricing: 'Pricing', docs: 'Docs', faq: 'Q&A', about: 'About' },
  theme: 'Theme',
  themeToLight: 'Switch to light theme',
  themeToDark: 'Switch to dark theme',
  language: 'Language',
  langEn: 'EN',
  langKm: 'ខ្មែរ',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',
  signIn: 'Sign in',
  dashboard: 'Dashboard',
  install: 'Install',
  installRayu: 'Install RayuCode',
  getStarted: 'Get Started',
  download: 'Download',
  product: 'Product',
  overview: 'Overview',
  productOverviewDesc: 'Every RayuCode surface',
  productCliDesc: 'Terminal agent, one binary',
  productVscodeDesc: 'Editor extension for Rayu Code',
  productDesktopDesc: 'The desktop app',
  productStudioDesc: 'Rayu Studio in the browser',
  productSwarmDesc: 'How orchestration works',
  menu: 'Menu',
  plansLearn: 'Plans & learn',
  companyLegal: 'Company & legal',
  events: 'Events',
  community: 'Community',
  opensInNewTab: 'opens in a new tab',
  drawerExplore: 'RayuCode',
  installSub: 'Desktop, CLI, VS Code and Studio',
  brand: 'Brand',
  footerBlurb:
    'An AI coding agent for your terminal, desktop app, and VS Code. Assign a model to each job on one credit balance.',
  footerProduct: 'Product',
  footerPricing: 'Pricing',
  footerResources: 'Resources',
  plans: 'Plans',
  modelsAndRates: 'Models and rates',
  creditsAndLimits: 'Credits and limits',
  resources: 'Resources',
  usage: 'Usage',
  referrals: 'Referrals',
  mySubscription: 'My subscription',
  credits: 'Credits',
  billingInvoices: 'Billing & invoices',
  settings: 'Settings',
  signedInApps: 'Signed-in apps',
  social: 'Social',
  support: 'Support',
  yourAccount: 'Your account',
  learn: 'Learn',
  subscriptionAndBilling: 'Subscription & billing',
  creditsLeft: 'Credits left',
  extraCredits: 'Extra credits',
  questions: 'Q&A',
  changelog: 'Changelog',
  aboutRayu: 'About RayuCode',
  telegramCommunity: 'Telegram community',
  supportTelegram: 'Support @rayucode',
  terms: 'Terms',
  refundPolicy: 'Refund policy',
  privacy: 'Privacy',
  madeIn: 'Made in Cambodia',
  vscodeExtension: 'VS Code extension',
  typefaces: 'Typefaces:',
  internalReview: 'internal review',
  apiKeys: 'API keys',
  team: 'Team',
  planAndBilling: 'Plan and billing',
  signOut: 'Sign out',
  account: 'Account',
  rayuAccount: 'RayuCode account',
  switchToLightTitle: 'Light theme',
  switchToDarkTitle: 'Dark theme',
}

const KM: ChromeText = {
  skip: 'រំលងទៅមាតិកា',
  mainNav: 'ម៉ឺនុយមេ',
  homeAria: 'ទំព័រដើម RayuCode',
  nav: { models: 'ម៉ូដែល', pricing: 'តម្លៃ', docs: 'ឯកសារ', faq: 'សំណួរ និងចម្លើយ', about: 'អំពី' },
  theme: 'ពណ៌',
  themeToLight: 'ប្តូរទៅរបៀបភ្លឺ',
  themeToDark: 'ប្តូរទៅរបៀបងងឹត',
  language: 'ភាសា',
  langEn: 'EN',
  langKm: 'ខ្មែរ',
  openMenu: 'បើកម៉ឺនុយ',
  closeMenu: 'បិទម៉ឺនុយ',
  signIn: 'ចូលគណនី',
  dashboard: 'ផ្ទាំងគ្រប់គ្រង',
  install: 'ដំឡើង',
  installRayu: 'ដំឡើង RayuCode',
  getStarted: 'ចាប់ផ្តើម',
  download: 'ទាញយក',
  product: 'ផលិតផល',
  overview: 'ទិដ្ឋភាពទូទៅ',
  productOverviewDesc: 'គ្រប់មុខងាររបស់ RayuCode',
  productCliDesc: 'ភ្នាក់ងារក្នុងផ្ទាំងបញ្ជា ដែលប្រើឯកសារដំណើរការតែមួយ',
  productVscodeDesc: 'ផ្នែកបន្ថែមកម្មវិធីនិពន្ធសម្រាប់ Rayu Code',
  productDesktopDesc: 'កម្មវិធីលើកុំព្យូទ័រ',
  productStudioDesc: 'Rayu Studio ក្នុងកម្មវិធីរុករក',
  productSwarmDesc: 'របៀបរៀបចំសម្របសម្រួលការងារ',
  menu: 'ម៉ឺនុយ',
  plansLearn: 'កញ្ចប់តម្លៃ និងការសិក្សា',
  companyLegal: 'ក្រុមហ៊ុន និងច្បាប់',
  events: 'ព្រឹត្តិការណ៍',
  community: 'សហគមន៍',
  opensInNewTab: 'បើកក្នុងផ្ទាំងថ្មី',
  drawerExplore: 'RayuCode',
  installSub: 'កម្មវិធីលើកុំព្យូទ័រ CLI VS Code និង Studio',
  brand: 'យីហោ',
  footerBlurb:
    'ភ្នាក់ងារសរសេរកូដ AI សម្រាប់ផ្ទាំងបញ្ជា (terminal) កម្មវិធីលើកុំព្យូទ័រ និង VS Code។ ចាត់តាំងម៉ូដែលមួយសម្រាប់ការងារនីមួយៗ ដោយប្រើសមតុល្យឥណទានតែមួយ។',
  footerProduct: 'ផលិតផល',
  footerPricing: 'តម្លៃ',
  footerResources: 'ធនធាន',
  plans: 'កញ្ចប់តម្លៃ',
  modelsAndRates: 'ម៉ូដែល និងអត្រា',
  creditsAndLimits: 'ឥណទាន និងដែនកំណត់',
  resources: 'ធនធាន',
  usage: 'ការប្រើប្រាស់',
  referrals: 'ការណែនាំ',
  mySubscription: 'ការជាវរបស់ខ្ញុំ',
  credits: 'ឥណទាន',
  billingInvoices: 'វិក្កយបត្រ និងការទូទាត់',
  settings: 'ការកំណត់',
  signedInApps: 'កម្មវិធីដែលបានចូល',
  social: 'បណ្តាញសង្គម',
  support: 'ជំនួយ',
  yourAccount: 'គណនីរបស់អ្នក',
  learn: 'សិក្សា',
  subscriptionAndBilling: 'ការជាវ និងវិក្កយបត្រ',
  creditsLeft: 'ឥណទាននៅសល់',
  extraCredits: 'ឥណទានបន្ថែម',
  questions: 'សំណួរ និងចម្លើយ',
  changelog: 'បញ្ជីផ្លាស់ប្តូរ',
  aboutRayu: 'អំពី RayuCode',
  telegramCommunity: 'សហគមន៍ Telegram',
  supportTelegram: 'ជំនួយ @rayucode',
  terms: 'លក្ខខណ្ឌ',
  refundPolicy: 'គោលការណ៍សងប្រាក់វិញ',
  privacy: 'ឯកជនភាព',
  madeIn: 'ផលិតនៅកម្ពុជា',
  vscodeExtension: 'ផ្នែកបន្ថែម VS Code',
  typefaces: 'ពុម្ពអក្សរ៖',
  internalReview: 'ការពិនិត្យផ្ទៃក្នុង',
  apiKeys: 'កូនសោ API',
  team: 'ក្រុម',
  planAndBilling: 'កញ្ចប់ និងវិក្កយបត្រ',
  signOut: 'ចាកចេញ',
  account: 'គណនី',
  rayuAccount: 'គណនី RayuCode',
  switchToLightTitle: 'របៀបភ្លឺ',
  switchToDarkTitle: 'របៀបងងឹត',
}

export const CHROME_TEXT: Record<RelayLang, ChromeText> = { en: EN, km: KM }

/** Mirror the choice onto <html> so CSS :lang(km) and assistive tech agree. */
function applyRelayLangToDocument(lang: RelayLang): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (root.lang !== lang) root.lang = lang
  if (root.dataset.lang !== lang) root.dataset.lang = lang
}

export function readRelayLang(): RelayLang {
  if (typeof window === 'undefined') return 'en'
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === 'km' ? 'km' : 'en'
  } catch {
    return 'en'
  }
}

/** Persist the choice, mirror it to <html lang/data-lang> and tell every switch. */
export function writeRelayLang(next: RelayLang): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, next)
  } catch {
    /* storage unavailable — the in-page switch still works for this visit */
  }
  applyRelayLangToDocument(next)
  window.dispatchEvent(new CustomEvent<RelayLang>(LANG_EVENT, { detail: next }))
}

/**
 * One shared store for every LocalText span and chrome control. A single pair
 * of window listeners (`rayu:lang` + `storage`) feeds all subscribers, and
 * localStorage is read once at the first subscription and once per cross-tab
 * change — never per span. The server snapshot is 'en', so hydration matches.
 */
let currentLang: RelayLang = 'en'
const listeners = new Set<() => void>()
let windowListenersReady = false

function updateLanguage(next: RelayLang): void {
  applyRelayLangToDocument(next)
  if (next === currentLang) return
  currentLang = next
  listeners.forEach((listener) => listener())
}

function syncFromStorage(): void {
  updateLanguage(readRelayLang())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (!windowListenersReady) {
    windowListenersReady = true
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<RelayLang>).detail
      updateLanguage(detail === 'km' ? 'km' : 'en')
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_STORAGE_KEY) syncFromStorage()
    }
    window.addEventListener(LANG_EVENT, onChange)
    window.addEventListener('storage', onStorage)
    syncFromStorage()
  }
  return () => listeners.delete(listener)
}

function getSnapshot(): RelayLang {
  return currentLang
}

function getServerSnapshot(): RelayLang {
  return 'en'
}

export function useRelayLang(): [RelayLang, (next: RelayLang) => void] {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return [lang, writeRelayLang]
}
