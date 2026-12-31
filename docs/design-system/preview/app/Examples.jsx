'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Ban,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  Circle,
  CircleAlert,
  CircleCheck,
  Copy,
  CreditCard,
  FileText,
  Info,
  KeyRound,
  Search,
  ShieldCheck,
  Terminal,
  Wifi,
  X,
} from 'lucide-react'

/* --------------------------------------------------------------------------
   Shared helpers
   -------------------------------------------------------------------------- */

const INSTALL_CMD = 'curl -fsSL https://rayucode.com/install | bash'

const sanitizeId = (value) => value.replace(/[^a-zA-Z0-9_-]/g, '')

function useBaseId() {
  return `ex-${sanitizeId(useId())}`
}

function Ic({ as: Glyph, size = 18, className = '' }) {
  return (
    <Glyph
      aria-hidden="true"
      strokeWidth={1.75}
      className={`ex-i ex-i-${size}${className ? ` ${className}` : ''}`}
    />
  )
}

function legacyCopy(text) {
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '-1000px'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.body.removeChild(area)
  return ok
}

async function writeClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // Fall through to the selection-based path when the API is blocked.
    }
  }
  if (!legacyCopy(text)) throw new Error('copy failed')
}

function scrollToSection(el) {
  if (!el || typeof window === 'undefined') return
  const reduce =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const top = window.scrollY + el.getBoundingClientRect().top - 88
  window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' })
}

const formatNumber = (value) => new Intl.NumberFormat('en-US').format(value)
const formatCompact = (value) =>
  new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value)

/* --------------------------------------------------------------------------
   Copy (English + Khmer). Tool/labels that read as code stay Latin.
   -------------------------------------------------------------------------- */

const COPY = {
  en: {
    marketing: {
      kicker: 'RayuCode · AI coding agent',
      h1: 'Ship code with an agent that reads the whole repo.',
      lead: 'RayuCode works where you already do: a terminal session, the VS Code editor, or a browser tab through Web Bridge. One agent with your files, your shell, and your rules.',
      installCta: 'Copy install command',
      copiedCta: 'Command copied',
      seePlans: 'See plans',
      commandLabel: 'Install with one line',
      copyOk: 'Paste it into your terminal to install the CLI.',
      copyFail: 'Clipboard is unavailable — select the command and copy it manually.',
      termTitle: 'rayu — ~/apps/ledger',
      termBridge: 'Web Bridge on',
      termAsk: 'add optimistic updates to the invoice list',
      termRead: 'read 4 files',
      termEdit: 'edit 3 files  +128 −46',
      termCheck: 'typecheck passed in 4.2s',
      termReady: 'waiting for your next prompt',
      termCaption: 'Example RayuCode session in a terminal.',
      facts: [
        {
          title: 'CLI and VS Code',
          body: 'One session format in the terminal and in the editor.',
        },
        {
          title: 'Your keys or ours',
          body: '30+ providers with BYOK, or hosted models on a plan.',
        },
        {
          title: 'Remote when you need it',
          body: 'Run /web-bridge, then attach from Rayu Studio.',
        },
      ],
      pricingTitle: 'Plans that grow with your work',
      pricingLead: 'Monthly or yearly billing. Switch plans or cancel at any time.',
      periodLegend: 'Billing period',
      monthly: 'Monthly',
      yearly: 'Yearly · 2 months free',
      planLegend: 'Choose a plan',
      popular: 'Most popular',
      selected: 'Selected',
      choose: 'Select plan',
      perMonth: '/month',
      freeNote: 'Free forever, bring your own keys.',
      monthlyNote: 'Billed monthly. Cancel any time.',
      yearlyNote: (total) => `Billed $${total} yearly — 2 months free.`,
      plans: {
        free: {
          desc: 'Try the full agent with your own API keys.',
          credit: 'Bring your own keys',
          features: [
            'Your own keys for 30+ providers',
            'Full agent: files, shell, MCP',
            'CLI and VS Code',
          ],
        },
        pro: {
          desc: 'Hosted models with no keys to manage.',
          credit: '50,000 credits a month',
          features: ['All hosted models', 'API access and top-ups', 'Everything in Basic'],
        },
        max: {
          desc: 'The largest allowance for running agents all day.',
          credit: '300,000 credits a month',
          features: ['Everything in Pro', 'Highest weekly limit', 'All hosted models'],
        },
      },
      summaryLabel: 'Selected plan',
      continueWith: (name) => `Continue with ${name}`,
      reviewTitle: 'Checkout preview',
      reviewNote: 'This preview does not take payment. Your selection stays on this page.',
      back: 'Back to plans',
    },

    documentation: {
      navLabel: 'Documentation pages',
      onThisPage: 'On this page',
      menu: 'Docs menu',
      groupStart: 'Start here',
      groupRemote: 'Remote',
      copy: 'Copy',
      copied: 'Copied',
      copyFail: 'Copy failed',
      copyStatus: 'Code copied to clipboard.',
      copyFailStatus: 'Could not copy the code.',
      showing: 'Showing',
      goodToKnow: 'Good to know',
      securityNote: 'Security note',
    },

    dashboard: {
      title: 'Usage & billing',
      sub: 'Hosted models, Web Bridge and API activity on the Pro plan.',
      planLine: 'Pro plan · $10/month · renews 12 Jan 2027',
      rangeLegend: 'Time range',
      ranges: {
        '7d': {
          label: '7 days',
          caption: 'Daily totals',
          compare: 'vs previous 7 days',
          summary: (total, peakDate, peakValue) =>
            `Requests over the last 7 days: ${total} total, peaking at ${peakValue} on ${peakDate}.`,
          tableCaption: 'Request totals for the last 7 days',
          labels: { total: 'Total requests', avg: 'Daily average', peak: 'Peak day', quiet: 'Quietest day' },
        },
        '30d': {
          label: '30 days',
          caption: 'Daily totals',
          compare: 'vs previous 30 days',
          summary: (total, peakDate, peakValue) =>
            `Requests over the last 30 days: ${total} total, peaking at ${peakValue} on ${peakDate}.`,
          tableCaption: 'Request totals for the last 30 days',
          labels: { total: 'Total requests', avg: 'Daily average', peak: 'Peak day', quiet: 'Quietest day' },
        },
        '90d': {
          label: '90 days',
          caption: 'Weekly totals',
          compare: 'vs previous 90 days',
          summary: (total, peakDate, peakValue) =>
            `Requests over the last 90 days: ${total} total, with a peak week ending ${peakDate} at ${peakValue}.`,
          tableCaption: 'Request totals for the last 90 days, by week',
          labels: { total: 'Total requests', avg: 'Weekly average', peak: 'Peak week', quiet: 'Quietest week' },
        },
      },
      metrics: {
        requests: 'Requests',
        tokens: 'Tokens processed',
        credits: 'Credits used',
        success: 'Success rate',
      },
      chartTitle: 'Requests',
      legend: 'Requests',
      zero: '0',
      viewTable: 'View as table',
      table: { metric: 'Measure', value: 'Value' },
      billing: {
        title: 'Billing details',
        sub: 'Invoice email and billing address for the Pro plan.',
        formLabel: 'Billing details form',
        mockNotice: 'Mock form with sample data — nothing is sent, saved, or charged.',
        methodLabel: 'Payment method on file',
        methodValue: 'Card ending 4242 · expires 09/28',
        methodBadge: 'Simulated',
        allRequired: 'All fields are required.',
        fields: {
          email: { label: 'Invoice email', placeholder: 'billing@example.com' },
          name: { label: 'Billing name', placeholder: 'Alex Morgan' },
          address: { label: 'Address', placeholder: '12 Riverside Lane' },
          city: { label: 'City', placeholder: 'Phnom Penh' },
          postal: { label: 'Postal code', placeholder: '120101' },
        },
        errors: {
          email: { req: 'Enter an invoice email.', format: 'Use an email like billing@example.com.' },
          name: { req: 'Enter a billing name.', short: 'Use the full name on the invoice.' },
          address: { req: 'Enter a billing address.', short: 'Use a street address.' },
          city: { req: 'Enter a city.' },
          postal: { req: 'Enter a postal code.', format: 'Use 4–10 letters or digits.' },
        },
        summary: (count) => `Check ${count} ${count === 1 ? 'field' : 'fields'} before saving`,
        save: 'Save billing details',
        sample: 'Load sample data',
        saved: 'Billing details saved.',
      },
    },

    admin: {
      title: 'Users',
      sub: 'Manage access for this RayuCode workspace.',
      count: (total, active) => `${total} accounts · ${active} active`,
      searchLabel: 'Search users',
      searchPlaceholder: 'Search name, email or plan',
      clearSearch: 'Clear search',
      filterLegend: 'Filter by status',
      filters: { all: 'All', active: 'Active', suspended: 'Suspended' },
      cols: { account: 'Account', plan: 'Plan', last: 'Last active', status: 'Status', access: 'Access' },
      selectAll: 'Select all visible accounts',
      selectUser: 'Select',
      accessFor: 'Access for',
      statusActive: 'Active',
      statusSuspended: 'Suspended',
      selectedCount: (count) => `${count} selected`,
      suspend: 'Suspend',
      clearSel: 'Clear selection',
      confirmText: (count) =>
        `Suspend ${count} ${count === 1 ? 'account' : 'accounts'}? They lose access immediately.`,
      confirmBtn: (count) => `Suspend ${count} ${count === 1 ? 'account' : 'accounts'}`,
      cancel: 'Cancel',
      suspendedMsg: (count) => `${count} ${count === 1 ? 'account' : 'accounts'} suspended.`,
      rowMsg: (name, active) => `Access ${active ? 'enabled' : 'suspended'} for ${name}.`,
      emptyTitle: 'No accounts match those filters',
      emptyBody: 'Try a different search, or clear the filters to see everyone.',
      clearFilters: 'Clear filters',
      tableCaption: 'Workspace accounts with plan, last activity, status and access',
      bulkRegion: 'Selection actions',
    },
  },

  km: {
    marketing: {
      kicker: 'RayuCode · ភ្នាក់ងារសរសេរកូដ AI',
      h1: 'សរសេរកូដលឿនជាង ជាមួយភ្នាក់ងារដែលអាន repo ទាំងមូល។',
      lead: 'RayuCode ដំណើរការនៅកន្លែងដែលអ្នកធ្វើការស្រាប់៖ ក្នុង terminal ក្នុង VS Code ឬក្នុង browser តាមរយៈ Web Bridge។ ភ្នាក់ងារតែមួយ ជាមួយឯកសារ សែល និងច្បាប់របស់អ្នក។',
      installCta: 'ចម្លងពាក្យបញ្ជាដំឡើង',
      copiedCta: 'បានចម្លងពាក្យបញ្ជា',
      seePlans: 'មើលកញ្ចប់',
      commandLabel: 'ដំឡើងដោយបន្ទាត់តែមួយ',
      copyOk: 'បិទភ្ជាប់ក្នុង terminal ដើម្បីដំឡើង CLI។',
      copyFail: 'មិនអាចប្រើ clipboard — ជ្រើសពាក្យបញ្ជា រួចចម្លងដោយខ្លួនឯង។',
      termTitle: 'rayu — ~/apps/ledger',
      termBridge: 'Web Bridge បើក',
      termAsk: 'បន្ថែម optimistic update ទៅបញ្ជីវិក្កយបត្រ',
      termRead: 'អាន 4 ឯកសារ',
      termEdit: 'កែ 3 ឯកសារ  +128 −46',
      termCheck: 'typecheck ជោគជ័យក្នុង 4.2s',
      termReady: 'រង់ចាំពាក្យបញ្ជាបន្ទាប់របស់អ្នក',
      termCaption: 'ឧទាហរណ៍ session របស់ RayuCode ក្នុង terminal។',
      facts: [
        {
          title: 'CLI និង VS Code',
          body: 'ទម្រង់ session តែមួយ ទាំងក្នុង terminal និង editor។',
        },
        {
          title: 'កូនសោរបស់អ្នក ឬរបស់យើង',
          body: 'អ្នកផ្តល់សេវាជាង 30 ជាមួយ BYOK ឬម៉ូដែល hosted តាមកញ្ចប់។',
        },
        {
          title: 'គ្រប់គ្រងពីចម្ងាយពេលត្រូវការ',
          body: 'ដំណើរការ /web-bridge រួចភ្ជាប់ពី Rayu Studio។',
        },
      ],
      pricingTitle: 'កញ្ចប់ដែលកើនតាមការងារ',
      pricingLead: 'ចេញវិក្កយបត្រប្រចាំខែ ឬប្រចាំឆ្នាំ។ ប្តូរកញ្ចប់ ឬបោះបង់បានគ្រប់ពេល។',
      periodLegend: 'កាលវេលាចេញវិក្កយបត្រ',
      monthly: 'ប្រចាំខែ',
      yearly: 'ប្រចាំឆ្នាំ · ឥតគិតថ្លៃ 2 ខែ',
      planLegend: 'ជ្រើសរើសកញ្ចប់',
      popular: 'ពេញនិយមបំផុត',
      selected: 'បានជ្រើស',
      choose: 'ជ្រើសកញ្ចប់',
      perMonth: '/ខែ',
      freeNote: 'ឥតគិតថ្លៃជារៀងរហូត ជាមួយកូនសោផ្ទាល់ខ្លួន។',
      monthlyNote: 'គិតថ្លៃប្រចាំខែ។ បោះបង់បានគ្រប់ពេល។',
      yearlyNote: (total) => `គិតថ្លៃ $${total} ប្រចាំឆ្នាំ — ឥតគិតថ្លៃ 2 ខែ។`,
      plans: {
        free: {
          desc: 'សាកល្បងភ្នាក់ងារពេញលេញជាមួយ API key ផ្ទាល់ខ្លួន។',
          credit: 'ប្រើកូនសោផ្ទាល់ខ្លួន',
          features: [
            'កូនសោផ្ទាល់ខ្លួនសម្រាប់អ្នកផ្តល់សេវាជាង 30',
            'ភ្នាក់ងារពេញលេញ៖ ឯកសារ សែល MCP',
            'CLI និង VS Code',
          ],
        },
        pro: {
          desc: 'ម៉ូដែល hosted ដោយមិនចាំបាច់គ្រប់គ្រងកូនសោ។',
          credit: 'ឥណទាន 50,000 ក្នុងមួយខែ',
          features: [
            'ម៉ូដែល hosted ទាំងអស់',
            'ការចូលប្រើ API និងការបន្ថែមឥណទាន',
            'អ្វីៗទាំងអស់ក្នុង Basic',
          ],
        },
        max: {
          desc: 'ឥណទានច្រើនបំផុត សម្រាប់ដំណើរការភ្នាក់ងារពេញមួយថ្ងៃ។',
          credit: 'ឥណទាន 300,000 ក្នុងមួយខែ',
          features: [
            'អ្វីៗទាំងអស់ក្នុង Pro',
            'ដែនកំណត់ប្រចាំសប្តាហ៍ខ្ពស់បំផុត',
            'ម៉ូដែល hosted ទាំងអស់',
          ],
        },
      },
      summaryLabel: 'កញ្ចប់ដែលបានជ្រើស',
      continueWith: (name) => `បន្តជាមួយ ${name}`,
      reviewTitle: 'មើលការទូទាត់ជាមុន',
      reviewNote: 'ការមើលជាមុននេះមិនទាត់ប្រាក់ទេ។ ជម្រើសរបស់អ្នកនៅលើទំព័រនេះតែប៉ុណ្ណោះ។',
      back: 'ត្រឡប់ទៅកញ្ចប់',
    },

    documentation: {
      navLabel: 'ទំព័រឯកសារ',
      onThisPage: 'នៅលើទំព័រនេះ',
      menu: 'ម៉ឺនុយឯកសារ',
      groupStart: 'ចាប់ផ្តើម',
      groupRemote: 'ពីចម្ងាយ',
      copy: 'ចម្លង',
      copied: 'បានចម្លង',
      copyFail: 'ចម្លងមិនបាន',
      copyStatus: 'បានចម្លងកូដទៅ clipboard។',
      copyFailStatus: 'មិនអាចចម្លងកូដបានទេ។',
      showing: 'កំពុងបង្ហាញ',
      goodToKnow: 'គួរដឹង',
      securityNote: 'កំណត់សម្គាល់សុវត្ថិភាព',
    },

    dashboard: {
      title: 'ការប្រើប្រាស់ និងវិក្កយបត្រ',
      sub: 'សកម្មភាពម៉ូដែល hosted, Web Bridge និង API លើកញ្ចប់ Pro។',
      planLine: 'កញ្ចប់ Pro · $10/ខែ · បន្ត 12 មករា 2027',
      rangeLegend: 'រយៈពេល',
      ranges: {
        '7d': {
          label: '7 ថ្ងៃ',
          caption: 'សរុបប្រចាំថ្ងៃ',
          compare: 'ធៀបនឹង 7 ថ្ងៃមុន',
          summary: (total, peakDate, peakValue) =>
            `សំណើក្នុង 7 ថ្ងៃចុងក្រោយ៖ សរុប ${total} កំពូល ${peakValue} នៅ ${peakDate}។`,
          tableCaption: 'សរុបសំណើសម្រាប់ 7 ថ្ងៃចុងក្រោយ',
          labels: { total: 'សំណើសរុប', avg: 'មធ្យមប្រចាំថ្ងៃ', peak: 'ថ្ងៃកំពូល', quiet: 'ថ្ងៃតិចបំផុត' },
        },
        '30d': {
          label: '30 ថ្ងៃ',
          caption: 'សរុបប្រចាំថ្ងៃ',
          compare: 'ធៀបនឹង 30 ថ្ងៃមុន',
          summary: (total, peakDate, peakValue) =>
            `សំណើក្នុង 30 ថ្ងៃចុងក្រោយ៖ សរុប ${total} កំពូល ${peakValue} នៅ ${peakDate}។`,
          tableCaption: 'សរុបសំណើសម្រាប់ 30 ថ្ងៃចុងក្រោយ',
          labels: { total: 'សំណើសរុប', avg: 'មធ្យមប្រចាំថ្ងៃ', peak: 'ថ្ងៃកំពូល', quiet: 'ថ្ងៃតិចបំផុត' },
        },
        '90d': {
          label: '90 ថ្ងៃ',
          caption: 'សរុបប្រចាំសប្តាហ៍',
          compare: 'ធៀបនឹង 90 ថ្ងៃមុន',
          summary: (total, peakDate, peakValue) =>
            `សំណើក្នុង 90 ថ្ងៃចុងក្រោយ៖ សរុប ${total} សប្តាហ៍កំពូលបញ្ចប់ ${peakDate} ចំនួន ${peakValue}។`,
          tableCaption: 'សរុបសំណើសម្រាប់ 90 ថ្ងៃចុងក្រោយ តាមសប្តាហ៍',
          labels: { total: 'សំណើសរុប', avg: 'មធ្យមប្រចាំសប្តាហ៍', peak: 'សប្តាហ៍កំពូល', quiet: 'សប្តាហ៍តិចបំផុត' },
        },
      },
      metrics: {
        requests: 'សំណើ',
        tokens: 'Token បានដំណើរការ',
        credits: 'ឥណទានបានប្រើ',
        success: 'អត្រាជោគជ័យ',
      },
      chartTitle: 'សំណើ',
      legend: 'សំណើ',
      zero: '0',
      viewTable: 'មើលជាតារាង',
      table: { metric: 'រង្វាស់', value: 'តម្លៃ' },
      billing: {
        title: 'ព័ត៌មានវិក្កយបត្រ',
        sub: 'អ៊ីមែលវិក្កយបត្រ និងអាសយដ្ឋានវិក្កយបត្រសម្រាប់កញ្ចប់ Pro។',
        formLabel: 'ទម្រង់ព័ត៌មានវិក្កយបត្រ',
        mockNotice: 'ទម្រង់គំរូជាមួយទិន្នន័យគំរូ — គ្មានអ្វីត្រូវបានផ្ញើ រក្សាទុក ឬគិតថ្លៃទេ។',
        methodLabel: 'វិធីសាស្ត្រទូទាត់ដែលមាន',
        methodValue: 'កាតចុងក្រោយ 4242 · ផុតកំណត់ 09/28',
        methodBadge: 'គំរូ',
        allRequired: 'វាលទាំងអស់ត្រូវបំពេញ។',
        fields: {
          email: { label: 'អ៊ីមែលវិក្កយបត្រ', placeholder: 'billing@example.com' },
          name: { label: 'ឈ្មោះលើវិក្កយបត្រ', placeholder: 'Alex Morgan' },
          address: { label: 'អាសយដ្ឋាន', placeholder: '12 Riverside Lane' },
          city: { label: 'ទីក្រុង', placeholder: 'ភ្នំពេញ' },
          postal: { label: 'លេខកូដប្រៃសណីយ៍', placeholder: '120101' },
        },
        errors: {
          email: { req: 'បញ្ចូលអ៊ីមែលវិក្កយបត្រ។', format: 'ប្រើអ៊ីមែលដូចជា billing@example.com។' },
          name: { req: 'បញ្ចូលឈ្មោះលើវិក្កយបត្រ។', short: 'ប្រើឈ្មោះពេញលើវិក្កយបត្រ។' },
          address: { req: 'បញ្ចូលអាសយដ្ឋានវិក្កយបត្រ។', short: 'ប្រើអាសយដ្ឋានតាមផ្លូវ។' },
          city: { req: 'បញ្ចូលទីក្រុង។' },
          postal: { req: 'បញ្ចូលលេខកូដប្រៃសណីយ៍។', format: 'ប្រើអក្សរ ឬលេខ 4–10។' },
        },
        summary: (count) => `សូមពិនិត្យ ${count} វាលមុននឹងរក្សាទុក`,
        save: 'រក្សាទុកព័ត៌មានវិក្កយបត្រ',
        sample: 'បញ្ចូលទិន្នន័យគំរូ',
        saved: 'បានរក្សាទុកព័ត៌មានវិក្កយបត្រ។',
      },
    },

    admin: {
      title: 'អ្នកប្រើប្រាស់',
      sub: 'គ្រប់គ្រងការចូលប្រើសម្រាប់ក្រុមការងារ RayuCode។',
      count: (total, active) => `គណនី ${total} · សកម្ម ${active}`,
      searchLabel: 'ស្វែងរកអ្នកប្រើប្រាស់',
      searchPlaceholder: 'ស្វែងរកឈ្មោះ អ៊ីមែល ឬកញ្ចប់',
      clearSearch: 'សម្អាតការស្វែងរក',
      filterLegend: 'ចម្រាញ់តាមស្ថានភាព',
      filters: { all: 'ទាំងអស់', active: 'សកម្ម', suspended: 'ផ្អាក' },
      cols: { account: 'គណនី', plan: 'កញ្ចប់', last: 'សកម្មភាពចុងក្រោយ', status: 'ស្ថានភាព', access: 'ការចូលប្រើ' },
      selectAll: 'ជ្រើសរើសគណនីដែលឃើញទាំងអស់',
      selectUser: 'ជ្រើសរើស',
      accessFor: 'ការចូលប្រើសម្រាប់',
      statusActive: 'សកម្ម',
      statusSuspended: 'ផ្អាក',
      selectedCount: (count) => `${count} បានជ្រើស`,
      suspend: 'ផ្អាក',
      clearSel: 'សម្អាតជម្រើស',
      confirmText: (count) => `ផ្អាកគណនី ${count}? ពួកគេនឹងបាត់សិទ្ធិចូលភ្លាមៗ។`,
      confirmBtn: (count) => `ផ្អាកគណនី ${count}`,
      cancel: 'បោះបង់',
      suspendedMsg: (count) => `បានផ្អាកគណនី ${count}។`,
      rowMsg: (name, active) => `បាន${active ? 'បើក' : 'ផ្អាក'}ការចូលប្រើសម្រាប់ ${name}។`,
      emptyTitle: 'គ្មានគណនីត្រូវនឹងតម្រងទេ',
      emptyBody: 'សាកពាក្យស្វែងរកផ្សេង ឬសម្អាតតម្រងដើម្បីមើលទាំងអស់។',
      clearFilters: 'សម្អាតតម្រង',
      tableCaption: 'គណនីក្នុងក្រុមការងារ ជាមួយកញ្ចប់ សកម្មភាពចុងក្រោយ ស្ថានភាព និងការចូលប្រើ',
      bulkRegion: 'សកម្មភាពសម្រាប់ជម្រើស',
    },
  },
}

/* --------------------------------------------------------------------------
   Documentation articles
   -------------------------------------------------------------------------- */

const DOC_ARTICLES = {
  en: [
    {
      id: 'install',
      group: 'start',
      nav: 'Install RayuCode',
      title: 'Install RayuCode',
      meta: 'Updated 18 Dec 2026 · 4 min read',
      lead: 'Install the CLI, sign in, and open your first project session — all from the terminal you already use.',
      sections: [
        {
          id: 'cli',
          title: 'Install the CLI',
          blocks: [
            {
              p: [
                'Run the installer. It detects your platform, downloads the ',
                { code: 'rayu' },
                ' binary, and adds it to your PATH.',
              ],
            },
            { code: { label: 'Terminal', text: INSTALL_CMD } },
          ],
        },
        {
          id: 'sign-in',
          title: 'Sign in',
          blocks: [
            {
              p: [
                'Start ',
                { code: 'rayu' },
                ' in any project folder and run ',
                { code: '/login' },
                '. Approve the device in the browser tab that opens, and the session is tied to your RayuCode account.',
              ],
            },
            { p: ['Next, follow the ', { go: 'quickstart', label: 'Quick start guide' }, '.'] },
          ],
        },
        {
          id: 'verify',
          title: 'Verify the install',
          blocks: [
            {
              p: [
                'Run ',
                { code: 'rayu --version' },
                ' to confirm the binary is on your PATH, then start a session from any project folder.',
              ],
            },
            {
              note: {
                tone: 'info',
                title: 'Good to know',
                text: [
                  'Web Bridge stays off until you run ',
                  { code: '/web-bridge' },
                  ' inside a session. It opens an outbound connection, so nothing starts listening on your machine.',
                ],
              },
            },
          ],
        },
      ],
    },
    {
      id: 'quickstart',
      group: 'start',
      nav: 'Quick start',
      title: 'Quick start',
      meta: 'Updated 18 Dec 2026 · 2 min read',
      lead: 'Go from a fresh session to a reviewed change in three steps.',
      sections: [
        {
          id: 'start',
          title: 'Start a session',
          blocks: [
            {
              steps: [
                ['Open the project you want to work in and start the CLI.'],
                ['Describe the change in plain language and press Enter.'],
                ['Review each proposed edit, then accept or reject it.'],
              ],
            },
            { code: { label: 'Terminal', text: 'cd ~/apps/ledger && rayu' } },
          ],
        },
        {
          id: 'ask',
          title: 'Ask for a change',
          blocks: [
            {
              p: [
                'The agent reads the files it needs, proposes edits, and asks before it runs commands that change your machine.',
              ],
            },
          ],
        },
        {
          id: 'review',
          title: 'Review the diff',
          blocks: [
            {
              p: [
                'Every edit shows up as a diff you can accept or reject. Nothing is committed until you run ',
                { code: 'git commit' },
                ' yourself.',
              ],
            },
            {
              note: {
                tone: 'info',
                title: 'Good to know',
                text: ['Changes stay on your machine until you commit them.'],
              },
            },
          ],
        },
      ],
    },
    {
      id: 'webbridge',
      group: 'remote',
      nav: 'Web Bridge',
      title: 'Web Bridge',
      meta: 'Updated 18 Dec 2026 · 3 min read',
      lead: 'Drive a running CLI or VS Code session from Rayu Studio in the browser.',
      sections: [
        {
          id: 'connect',
          title: 'Connect a session',
          blocks: [
            {
              p: [
                'Run ',
                { code: '/web-bridge' },
                ' inside an active session. The CLI signs in if needed, then dials out to Rayu and waits for a browser.',
              ],
            },
            {
              code: {
                label: 'Commands',
                text: '/web-bridge          connect this session\n/web-bridge status   show connection state\n/web-bridge off      disconnect',
              },
            },
          ],
        },
        {
          id: 'attach',
          title: 'Attach from Studio',
          blocks: [
            {
              p: [
                'Open ',
                { code: '/remote' },
                ' in Rayu Studio, choose this machine, and attach. Prompts, tool decisions, and streamed replies pass through the relay in real time.',
              ],
            },
          ],
        },
        {
          id: 'disconnect',
          title: 'Disconnect',
          blocks: [
            {
              p: [
                'Run ',
                { code: '/web-bridge off' },
                ', or close the session. The connection lives only as long as the session that opened it.',
              ],
            },
            {
              note: {
                tone: 'shield',
                title: 'Security note',
                text: [
                  'A browser tab that can attach can run tools on this machine. Keep your Rayu account secure and disconnect when you are done.',
                ],
              },
            },
          ],
        },
      ],
    },
  ],

  km: [
    {
      id: 'install',
      group: 'start',
      nav: 'ដំឡើង RayuCode',
      title: 'ដំឡើង RayuCode',
      meta: 'បានធ្វើបច្ចុប្បន្នភាព 18 ធ្នូ 2026 · អាន 4 នាទី',
      lead: 'ដំឡើង CLI ចូលគណនី រួចបើក session ដំបូងក្នុងគម្រោងរបស់អ្នក — ទាំងអស់ពី terminal ដែលអ្នកប្រើស្រាប់។',
      sections: [
        {
          id: 'cli',
          title: 'ដំឡើង CLI',
          blocks: [
            {
              p: [
                'ដំណើរការ installer។ វារកឃើញ platform របស់អ្នក ទាញយក binary ឈ្មោះ ',
                { code: 'rayu' },
                ' រួចបន្ថែមវាទៅ PATH។',
              ],
            },
            { code: { label: 'Terminal', text: INSTALL_CMD } },
          ],
        },
        {
          id: 'sign-in',
          title: 'ចូលគណនី',
          blocks: [
            {
              p: [
                'បើក ',
                { code: 'rayu' },
                ' ក្នុងថតគម្រោងណាមួយ រួចវាយ ',
                { code: '/login' },
                '។ អនុម័តឧបករណ៍ក្នុង browser ហើយ session នឹងភ្ជាប់ទៅគណនី RayuCode របស់អ្នក។',
              ],
            },
            { p: ['បន្ទាប់មក អនុវត្តតាម ', { go: 'quickstart', label: 'មគ្គុទ្ទេសក៍ចាប់ផ្តើមរហ័ស' }, '។'] },
          ],
        },
        {
          id: 'verify',
          title: 'ផ្ទៀងផ្ទាត់ការដំឡើង',
          blocks: [
            {
              p: [
                'ដំណើរការ ',
                { code: 'rayu --version' },
                ' ដើម្បីបញ្ជាក់ថា binary ស្ថិតនៅលើ PATH រួចចាប់ផ្តើម session ពីគម្រោងណាមួយ។',
              ],
            },
            {
              note: {
                tone: 'info',
                title: 'គួរដឹង',
                text: [
                  'Web Bridge បិទជាធម្មតា រហូតដល់អ្នកដំណើរការ ',
                  { code: '/web-bridge' },
                  ' ក្នុង session។ វាបើកការតភ្ជាប់ចេញ ដូច្នេះគ្មាន port ណាមួយបើករង់ចាំនៅលើម៉ាស៊ីនរបស់អ្នកទេ។',
                ],
              },
            },
          ],
        },
      ],
    },
    {
      id: 'quickstart',
      group: 'start',
      nav: 'ចាប់ផ្តើមរហ័ស',
      title: 'ចាប់ផ្តើមរហ័ស',
      meta: 'បានធ្វើបច្ចុប្បន្នភាព 18 ធ្នូ 2026 · អាន 2 នាទី',
      lead: 'ចាប់ពី session ថ្មី ដល់ការពិនិត្យការផ្លាស់ប្តូរក្នុងបីជំហាន។',
      sections: [
        {
          id: 'start',
          title: 'ចាប់ផ្តើម session',
          blocks: [
            {
              steps: [
                ['បើកគម្រោងដែលអ្នកចង់ធ្វើការ រួចចាប់ផ្តើម CLI។'],
                ['ពណ៌នាការផ្លាស់ប្តូរជាភាសាធម្មតា រួចចុច Enter។'],
                ['ពិនិត្យការកែសម្រួលនីមួយៗ រួចទទួលយក ឬបដិសេធ។'],
              ],
            },
            { code: { label: 'Terminal', text: 'cd ~/apps/ledger && rayu' } },
          ],
        },
        {
          id: 'ask',
          title: 'ប្រាប់ការផ្លាស់ប្តូរដែលចង់បាន',
          blocks: [
            {
              p: [
                'ភ្នាក់ងារអានឯកសារចាំបាច់ ស្នើការកែសម្រួល ហើយសួរមុននឹងដំណើរការពាក្យបញ្ជាដែលផ្លាស់ប្តូរម៉ាស៊ីនរបស់អ្នក។',
              ],
            },
          ],
        },
        {
          id: 'review',
          title: 'ពិនិត្យ diff',
          blocks: [
            {
              p: [
                'ការកែសម្រួលនីមួយៗបង្ហាញជា diff ដែលអ្នកអាចទទួលយក ឬបដិសេធ។ គ្មានអ្វីត្រូវបាន commit ទេ រហូតដល់អ្នកដំណើរការ ',
                { code: 'git commit' },
                ' ដោយខ្លួនឯង។',
              ],
            },
            {
              note: {
                tone: 'info',
                title: 'គួរដឹង',
                text: ['ការផ្លាស់ប្តូរនៅតែលើម៉ាស៊ីនរបស់អ្នក រហូតដល់អ្នក commit។'],
              },
            },
          ],
        },
      ],
    },
    {
      id: 'webbridge',
      group: 'remote',
      nav: 'Web Bridge',
      title: 'Web Bridge',
      meta: 'បានធ្វើបច្ចុប្បន្នភាព 18 ធ្នូ 2026 · អាន 3 នាទី',
      lead: 'បញ្ជា session ដែលកំពុងដំណើរការក្នុង CLI ឬ VS Code ពី Rayu Studio ក្នុង browser។',
      sections: [
        {
          id: 'connect',
          title: 'ភ្ជាប់ session',
          blocks: [
            {
              p: [
                'ដំណើរការ ',
                { code: '/web-bridge' },
                ' ក្នុង session សកម្ម។ CLI នឹងចូលគណនីបើចាំបាច់ រួចភ្ជាប់ទៅ Rayu ហើយរង់ចាំ browser។',
              ],
            },
            {
              code: {
                label: 'Commands',
                text: '/web-bridge          connect this session\n/web-bridge status   show connection state\n/web-bridge off      disconnect',
              },
            },
          ],
        },
        {
          id: 'attach',
          title: 'ភ្ជាប់ពី Studio',
          blocks: [
            {
              p: [
                'បើក ',
                { code: '/remote' },
                ' ក្នុង Rayu Studio ជ្រើសម៉ាស៊ីននេះ រួចភ្ជាប់។ ពាក្យបញ្ជា ការសម្រេចចិត្តលើឧបករណ៍ និងការឆ្លើយតបបន្តផ្ទាល់ ឆ្លងកាត់ relay ក្នុងពេលជាក់ស្តែង។',
              ],
            },
          ],
        },
        {
          id: 'disconnect',
          title: 'ផ្តាច់ការតភ្ជាប់',
          blocks: [
            {
              p: [
                'ដំណើរការ ',
                { code: '/web-bridge off' },
                ' ឬបិទ session។ ការតភ្ជាប់មានរយៈពេលស្មើនឹង session ដែលបើកវា។',
              ],
            },
            {
              note: {
                tone: 'shield',
                title: 'កំណត់សម្គាល់សុវត្ថិភាព',
                text: [
                  'browser tab ដែលអាចភ្ជាប់បាន អាចដំណើរការឧបករណ៍នៅលើម៉ាស៊ីននេះ។ រក្សាគណនី Rayu របស់អ្នកឱ្យមានសុវត្ថិភាព ហើយផ្តាច់នៅពេលធ្វើការរួច។',
                ],
              },
            },
          ],
        },
      ],
    },
  ],
}

/* --------------------------------------------------------------------------
   Usage data (simulated, deterministic)
   -------------------------------------------------------------------------- */

const RANGE_IDS = ['7d', '30d', '90d']

const USAGE = {
  '7d': {
    values: [2420, 2680, 2310, 2940, 3180, 2760, 3480],
    tokens: '24.6M',
    credits: '1,284',
    success: '99.4%',
    deltas: { requests: 8.2, tokens: 5.1, credits: 4.6, success: 0.2 },
  },
  '30d': {
    values: [
      2610, 2840, 2520, 2760, 3090, 3210, 2740, 2890, 3120, 3040, 3410, 3480, 2870, 2630, 2950,
      3180, 3270, 2990, 3310, 3460, 3020, 2660, 2810, 3150, 3230, 3080, 3520, 3390, 2960, 2870,
    ],
    tokens: '112.8M',
    credits: '5,920',
    success: '99.1%',
    deltas: { requests: 12.6, tokens: 9.8, credits: 7.4, success: 0.1 },
  },
  '90d': {
    values: [14200, 15600, 16800, 15900, 17400, 18100, 17200, 18900, 19600, 18300, 20400, 19800, 21400],
    tokens: '328.4M',
    credits: '16,740',
    success: '98.8%',
    deltas: { requests: 31.4, tokens: 27.9, credits: 22.5, success: -0.2 },
  },
}

const DAY_MS = 86400000
const CHART_END = Date.UTC(2026, 11, 31)
const MONTH_NAMES = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  km: ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'],
}

function pointDate(range, index, count) {
  const stepDays = range === '90d' ? 7 : 1
  return new Date(CHART_END - (count - 1 - index) * stepDays * DAY_MS)
}

function fmtDay(date, lang) {
  const months = MONTH_NAMES[lang] || MONTH_NAMES.en
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]}`
}

function summarize(values) {
  let total = 0
  let peak = 0
  let quiet = 0
  values.forEach((value, index) => {
    total += value
    if (value > values[peak]) peak = index
    if (value < values[quiet]) quiet = index
  })
  return { total, avg: total / values.length, peak, quiet }
}

function niceCeil(value) {
  if (!value || value <= 0) return 1
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)))
  const scaled = value / magnitude
  const nice = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 2.5 ? 2.5 : scaled <= 5 ? 5 : 10
  return nice * magnitude
}

function chartGeometry(values) {
  const W = 600
  const H = 180
  const PAD = 8
  const top = niceCeil(Math.max(...values))
  const n = values.length
  const x = (i) => PAD + (i / (n - 1)) * (W - PAD * 2)
  const y = (v) => H - PAD - (v / top) * (H - PAD * 2)
  const points = values.map((value, index) => `${x(index).toFixed(1)} ${y(value).toFixed(1)}`)
  const line = `M${points.join(' L')}`
  const area = `${line} L${x(n - 1).toFixed(1)} ${H - PAD} L${PAD} ${H - PAD} Z`
  const peakIndex = values.reduce((best, value, index) => (value > values[best] ? index : best), 0)
  return { W, H, PAD, top, line, area, peakX: x(peakIndex), peakY: y(values[peakIndex]) }
}

/* --------------------------------------------------------------------------
   Billing form validation
   -------------------------------------------------------------------------- */

const BILL_FIELDS = ['email', 'name', 'address', 'city', 'postal']

const SAMPLE_BILLING = {
  email: 'billing@example.com',
  name: 'Alex Morgan',
  address: '12 Riverside Lane',
  city: 'Phnom Penh',
  postal: '120101',
}

function validateField(key, value) {
  const text = (value || '').trim()
  if (key === 'email') {
    if (!text) return 'req'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'format'
    return null
  }
  if (key === 'name') {
    if (!text) return 'req'
    if (text.length < 2) return 'short'
    return null
  }
  if (key === 'address') {
    if (!text) return 'req'
    if (text.length < 4) return 'short'
    return null
  }
  if (key === 'city') {
    if (!text) return 'req'
    return null
  }
  if (key === 'postal') {
    if (!text) return 'req'
    if (!/^[A-Za-z0-9 -]{4,10}$/.test(text)) return 'format'
    return null
  }
  return null
}

/* --------------------------------------------------------------------------
   Admin data (fictional sample directory)
   -------------------------------------------------------------------------- */

const ADMIN_USERS = [
  { id: 'u1', name: 'Dara Sok', email: 'dara.sok@example.com', plan: 'Pro', m: 2, active: true, last: { en: '2 min ago', km: '2 នាទីមុន' } },
  { id: 'u2', name: 'Mealea Touch', email: 'mealea.touch@example.com', plan: 'Max', m: 18, active: true, last: { en: '18 min ago', km: '18 នាទីមុន' } },
  { id: 'u3', name: 'Sokha Lim', email: 'sokha.lim@example.com', plan: 'Free', m: 1560, active: true, last: { en: 'Yesterday', km: 'ម្សិលមិញ' } },
  { id: 'u4', name: 'Alex Rivera', email: 'alex.rivera@example.com', plan: 'Pro', m: 4400, active: false, last: { en: '3 days ago', km: '3 ថ្ងៃមុន' } },
  { id: 'u5', name: 'Nadia Haddad', email: 'nadia.haddad@example.com', plan: 'Team', m: 65, active: true, last: { en: '1 hour ago', km: '1 ម៉ោងមុន' } },
  { id: 'u6', name: 'Vibol Chan', email: 'vibol.chan@example.com', plan: 'Free', m: 7300, active: false, last: { en: '5 days ago', km: '5 ថ្ងៃមុន' } },
  { id: 'u7', name: 'Sreyneang Meas', email: 'sreyneang.meas@example.com', plan: 'Pro', m: 190, active: true, last: { en: '3 hours ago', km: '3 ម៉ោងមុន' } },
]

const PLAN_RANK = { Free: 0, Pro: 1, Team: 2, Max: 3 }

const PLANS = [
  { code: 'free', name: 'Free', monthly: 0 },
  { code: 'pro', name: 'Pro', monthly: 10, featured: true },
  { code: 'max', name: 'Max', monthly: 50 },
]

function priceFor(plan, billing, t) {
  if (plan.monthly === 0) return { amount: '$0', note: t.freeNote }
  if (billing === 'monthly') return { amount: `$${plan.monthly}`, note: t.monthlyNote }
  return {
    amount: `$${((plan.monthly * 10) / 12).toFixed(2)}`,
    note: t.yearlyNote(plan.monthly * 10),
  }
}

function initialsOf(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

/* --------------------------------------------------------------------------
   Marketing specimen
   -------------------------------------------------------------------------- */

const FACT_ICONS = [Terminal, KeyRound, Wifi]

function Marketing({ lang, viewport }) {
  const L = lang === 'km' ? 'km' : 'en'
  const t = COPY[L].marketing
  const base = useBaseId()
  const [billing, setBilling] = useState('monthly')
  const [plan, setPlan] = useState('pro')
  const [copied, setCopied] = useState(null)
  const [review, setReview] = useState(false)
  const pricingRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const copyInstall = async () => {
    try {
      await writeClipboard(INSTALL_CMD)
      setCopied('ok')
    } catch {
      setCopied('fail')
    }
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(null), 2800)
  }

  const selectedPlan = PLANS.find((p) => p.code === plan) || PLANS[1]
  const selectedPrice = priceFor(selectedPlan, billing, t)

  return (
    <div className="ex-root ex-mkt" lang={L} data-viewport={viewport}>
      <div className="ex-mkt-hero">
        <div className="ex-mkt-copy">
          <p className="ex-kicker">
            <span className="ex-kicker-dot" aria-hidden="true" />
            {t.kicker}
          </p>
          <h2 className="ex-h-display ex-mkt-title">{t.h1}</h2>
          <p className="ex-lead ex-mkt-lead">{t.lead}</p>
          <div className="ex-mkt-actions">
            <button type="button" className="ds-btn" onClick={copyInstall}>
              <Ic as={copied === 'ok' ? Check : Terminal} size={18} />
              <span>{copied === 'ok' ? t.copiedCta : t.installCta}</span>
            </button>
            <button
              type="button"
              className="ds-btn secondary"
              onClick={() => scrollToSection(pricingRef.current)}
            >
              <span>{t.seePlans}</span>
              <Ic as={ArrowRight} size={18} />
            </button>
          </div>
          <div className="ex-mkt-cmd">
            <span className="ex-cap ex-mkt-cmdlabel">{t.commandLabel}</span>
            <code className="ex-mkt-cmdtext">{INSTALL_CMD}</code>
          </div>
          <p className="ex-cap ex-live" role="status">
            {copied === 'ok' ? t.copyOk : copied === 'fail' ? t.copyFail : ''}
          </p>
        </div>

        <figure className="ds-panel ex-term">
          <div className="ex-term-bar">
            <Image
              src="/rayu-fox.png"
              alt=""
              width={28}
              height={28}
              className="ex-term-fox"
              unoptimized
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
            <span className="ex-term-path">{t.termTitle}</span>
            <span className="ex-term-live">
              <span className="ex-term-dot" aria-hidden="true" />
              {t.termBridge}
            </span>
          </div>
          <div className="ex-term-body">
            <p className="ex-term-prompt">
              <span className="ex-term-sign" aria-hidden="true">
                ›
              </span>
              {t.termAsk}
            </p>
            <ul className="ex-term-log">
              <li>
                <Ic as={Search} size={14} />
                <span>{t.termRead}</span>
              </li>
              <li>
                <Ic as={FileText} size={14} />
                <span>{t.termEdit}</span>
              </li>
              <li className="ex-term-ok">
                <Ic as={CircleCheck} size={14} />
                <span>{t.termCheck}</span>
              </li>
            </ul>
            <p className="ex-term-wait">
              <span className="ex-term-caret" aria-hidden="true" />
              {t.termReady}
            </p>
          </div>
          <figcaption className="ex-sr">{t.termCaption}</figcaption>
        </figure>
      </div>

      <dl className="ex-facts">
        {t.facts.map((fact, index) => (
          <div className="ex-fact" key={fact.title}>
            <dt className="ex-fact-title">
              <Ic as={FACT_ICONS[index]} size={18} />
              <span>{fact.title}</span>
            </dt>
            <dd className="ex-fact-body">{fact.body}</dd>
          </div>
        ))}
      </dl>

      <section
        className="ex-mkt-pricing"
        id={`${base}-pricing`}
        ref={pricingRef}
        aria-labelledby={`${base}-pricing-title`}
      >
        <div className="ex-mkt-phead">
          <div className="ex-mkt-pintro">
            <h3 id={`${base}-pricing-title`} className="ex-h-section">
              {t.pricingTitle}
            </h3>
            <p className="ex-lead ex-mkt-plead">{t.pricingLead}</p>
          </div>
          <fieldset className="ex-seg ex-mkt-seg" aria-label={t.periodLegend}>
            <label className="ex-seg-opt">
              <input
                className="ex-radio"
                type="radio"
                name={`${base}-billing`}
                value="monthly"
                checked={billing === 'monthly'}
                onChange={() => {
                  setBilling('monthly')
                  setReview(false)
                }}
              />
              <span>{t.monthly}</span>
            </label>
            <label className="ex-seg-opt">
              <input
                className="ex-radio"
                type="radio"
                name={`${base}-billing`}
                value="yearly"
                checked={billing === 'yearly'}
                onChange={() => {
                  setBilling('yearly')
                  setReview(false)
                }}
              />
              <span>{t.yearly}</span>
            </label>
          </fieldset>
        </div>

        <fieldset className="ex-plans" aria-label={t.planLegend}>
          {PLANS.map((item) => {
            const copy = t.plans[item.code]
            const price = priceFor(item, billing, t)
            const isSelected = plan === item.code
            return (
              <div className={`ex-plan${isSelected ? ' is-selected' : ''}`} key={item.code}>
                <input
                  id={`${base}-plan-${item.code}`}
                  className="ex-radio"
                  type="radio"
                  name={`${base}-plan`}
                  value={item.code}
                  checked={isSelected}
                  aria-label={item.name}
                  onChange={() => {
                    setPlan(item.code)
                    setReview(false)
                  }}
                />
                <label className="ex-plan-hit" htmlFor={`${base}-plan-${item.code}`}>
                  <span className="ex-sr">{item.name}</span>
                </label>
                <div className="ex-plan-card ds-panel">
                  <div className="ex-plan-top">
                    <span className="ex-h-card ex-plan-name">{item.name}</span>
                    {item.featured ? <span className="ex-badge ex-plan-flag">{t.popular}</span> : null}
                  </div>
                  <p className="ex-body-sm ex-plan-desc">{copy.desc}</p>
                  <p className="ex-plan-price">
                    <span className="ex-plan-amount">{price.amount}</span>
                    <span className="ex-plan-per">{t.perMonth}</span>
                  </p>
                  <p className="ex-cap ex-plan-note">{price.note}</p>
                  <span className="ex-plan-rule" aria-hidden="true" />
                  <p className="ex-cap ex-plan-credit">{copy.credit}</p>
                  <ul className="ex-plan-feats">
                    {copy.features.map((feature) => (
                      <li key={feature}>
                        <Ic as={Check} size={16} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <p className={`ex-plan-pick${isSelected ? ' is-on' : ''}`}>
                    <Ic as={isSelected ? CircleCheck : Circle} size={16} />
                    <span>{isSelected ? t.selected : t.choose}</span>
                  </p>
                </div>
              </div>
            )
          })}
        </fieldset>

        <div className="ds-panel ex-planbar">
          {review ? (
            <div className="ex-planbar-row">
              <div className="ex-planbar-copy">
                <p className="ex-label">{t.reviewTitle}</p>
                <p className="ex-body-sm ex-planbar-strong">
                  {selectedPlan.name} · {selectedPrice.amount}
                  {t.perMonth} — {selectedPrice.note}
                </p>
                <p className="ex-cap">{t.reviewNote}</p>
              </div>
              <button type="button" className="ds-btn secondary ex-btn-sm" onClick={() => setReview(false)}>
                <Ic as={ChevronLeft} size={16} />
                <span>{t.back}</span>
              </button>
            </div>
          ) : (
            <div className="ex-planbar-row">
              <div className="ex-planbar-copy">
                <p className="ex-cap">{t.summaryLabel}</p>
                <p className="ex-body-sm ex-planbar-strong" role="status">
                  {selectedPlan.name} · {selectedPrice.amount}
                  {t.perMonth} — {selectedPrice.note}
                </p>
              </div>
              <button type="button" className="ds-btn ex-btn-sm" onClick={() => setReview(true)}>
                <span>{t.continueWith(selectedPlan.name)}</span>
                <Ic as={ArrowRight} size={16} />
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

/* --------------------------------------------------------------------------
   Documentation specimen
   -------------------------------------------------------------------------- */

function renderParts(parts, ctx) {
  return parts.map((part, index) => {
    if (typeof part === 'string') return <span key={index}>{part}</span>
    if (part && typeof part === 'object') {
      if ('code' in part) {
        return (
          <code className="ex-code" key={index}>
            {part.code}
          </code>
        )
      }
      if ('go' in part) {
        return (
          <button
            type="button"
            className="ex-linkbtn"
            key={index}
            onClick={() => ctx.go(part.go)}
          >
            {part.label}
          </button>
        )
      }
    }
    return null
  })
}

function CopyBlock({ block, t }) {
  const [state, setState] = useState('idle')
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    try {
      await writeClipboard(block.text)
      setState('copied')
    } catch {
      setState('failed')
    }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), 2400)
  }

  const label = state === 'copied' ? t.copied : state === 'failed' ? t.copyFail : t.copy

  return (
    <figure className="ds-panel ex-codeblock">
      <figcaption className="ex-code-head">
        <span className="ex-code-lang">
          <Ic as={Terminal} size={14} />
          <span>{block.label}</span>
        </span>
        <button type="button" className="ds-btn ghost ex-btn-sm ex-code-btn" onClick={copy}>
          <Ic as={state === 'copied' ? Check : Copy} size={16} />
          <span>{label}</span>
        </button>
      </figcaption>
      <pre className="ex-pre">
        <code>{block.text}</code>
      </pre>
      <span className="ex-sr" role="status" aria-live="polite">
        {state === 'copied' ? t.copyStatus : state === 'failed' ? t.copyFailStatus : ''}
      </span>
    </figure>
  )
}

function renderBlock(block, index, ctx) {
  if (block.p) {
    return (
      <p className="ex-body ex-prose" key={index}>
        {renderParts(block.p, ctx)}
      </p>
    )
  }
  if (block.code) {
    return <CopyBlock key={index} block={block.code} t={ctx.t} />
  }
  if (block.steps) {
    return (
      <ol className="ex-steps" key={index}>
        {block.steps.map((step, stepIndex) => (
          <li className="ex-body ex-step" key={stepIndex}>
            {renderParts(step, ctx)}
          </li>
        ))}
      </ol>
    )
  }
  if (block.note) {
    return (
      <aside className="ex-note" key={index} aria-label={block.note.title}>
        <Ic
          as={block.note.tone === 'shield' ? ShieldCheck : Info}
          size={18}
          className="ex-note-icon"
        />
        <div className="ex-note-body">
          <p className="ex-label ex-note-title">{block.note.title}</p>
          <p className="ex-body-sm ex-note-text">{renderParts(block.note.text, ctx)}</p>
        </div>
      </aside>
    )
  }
  return null
}

function DocNav({ t, articles, activeId, onPick, mobile = false }) {
  const groups = [
    { id: 'start', label: t.groupStart },
    { id: 'remote', label: t.groupRemote },
  ]
  return (
    <nav className="ex-docnav" aria-label={t.navLabel}>
      {groups.map((group) => {
        const items = articles.filter((article) => article.group === group.id)
        if (!items.length) return null
        return (
          <div className="ex-docnav-group" key={group.id}>
            <p className="ex-overline ex-docnav-label">{group.label}</p>
            <ul className="ex-docnav-list">
              {items.map((article) => {
                const on = article.id === activeId
                return (
                  <li key={article.id}>
                    <button
                      type="button"
                      className="ex-docnav-link"
                      aria-current={on ? 'page' : undefined}
                      onClick={() => onPick(article.id, mobile)}
                    >
                      <Ic as={FileText} size={16} />
                      <span>{article.nav}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

function Documentation({ lang, viewport }) {
  const L = lang === 'km' ? 'km' : 'en'
  const t = COPY[L].documentation
  const base = useBaseId()
  const articles = DOC_ARTICLES[L] || DOC_ARTICLES.en
  const [activeId, setActiveId] = useState('install')
  const article = articles.find((item) => item.id === activeId) || articles[0]
  const detailsRef = useRef(null)
  const titleRef = useRef(null)

  const choose = (id, fromMobile) => {
    setActiveId(id)
    if (fromMobile) {
      if (detailsRef.current) detailsRef.current.open = false
      requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }))
    }
  }

  const ctx = { t, go: (id) => choose(id, false) }
  const secId = (section) => `${base}-${article.id}-${section.id}`

  const jump = (id) => (event) => {
    event.preventDefault()
    const el = document.getElementById(id)
    if (!el) return
    scrollToSection(el)
    el.focus({ preventScroll: true })
  }

  return (
    <div className="ex-root ex-docs" lang={L} data-viewport={viewport}>
      <div className="ex-docs-grid">
        <aside className="ex-docs-side">
          <DocNav t={t} articles={articles} activeId={article.id} onPick={choose} />
        </aside>

        <div className="ex-docs-main">
          <details className="ex-docs-mnav" ref={detailsRef}>
            <summary className="ex-docs-mnav-sum">
              <Ic as={BookOpen} size={16} />
              <span>{article.nav}</span>
              <Ic as={ChevronDown} size={16} className="ex-docs-chev" />
            </summary>
            <div className="ex-docs-mnav-body">
              <DocNav t={t} articles={articles} activeId={article.id} onPick={choose} mobile />
            </div>
          </details>

          <article className="ex-docs-article" aria-labelledby={`${base}-${article.id}-title`}>
            <p className="ex-cap ex-docs-meta">{article.meta}</p>
            <h2
              id={`${base}-${article.id}-title`}
              className="ex-h-title ex-docs-title"
              ref={titleRef}
              tabIndex={-1}
            >
              {article.title}
            </h2>
            <p className="ex-lead ex-docs-lead">{article.lead}</p>

            {article.sections.map((section) => (
              <section className="ex-docs-sec" key={section.id} aria-labelledby={secId(section)}>
                <h3 id={secId(section)} className="ex-h-sub ex-docs-h" tabIndex={-1}>
                  {section.title}
                </h3>
                {section.blocks.map((block, index) => renderBlock(block, index, ctx))}
              </section>
            ))}
          </article>

          <p className="ex-sr" role="status" aria-live="polite">
            {t.showing} {article.title}
          </p>
        </div>

        <aside className="ex-docs-toc" aria-label={t.onThisPage}>
          <p className="ex-overline ex-docs-toclabel">{t.onThisPage}</p>
          <ul className="ex-docs-toclist">
            {article.sections.map((section) => (
              <li key={section.id}>
                <a
                  className="ex-docs-toclink"
                  href={`#${secId(section)}`}
                  onClick={jump(secId(section))}
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
   Billing form (dashboard)
   -------------------------------------------------------------------------- */

function BillingForm({ t, base }) {
  const [values, setValues] = useState({ ...SAMPLE_BILLING })
  const [errors, setErrors] = useState({})
  const [saved, setSaved] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const summaryRef = useRef(null)
  const inputs = {
    email: useRef(null),
    name: useRef(null),
    address: useRef(null),
    city: useRef(null),
    postal: useRef(null),
  }
  const ids = {
    email: `${base}-bill-email`,
    name: `${base}-bill-name`,
    address: `${base}-bill-address`,
    city: `${base}-bill-city`,
    postal: `${base}-bill-postal`,
  }
  const errorKeys = BILL_FIELDS.filter((key) => errors[key])

  const setField = (key) => (event) => {
    const value = event.target.value
    setValues((prev) => ({ ...prev, [key]: value }))
    setSaved(false)
    setErrors((prev) => {
      if (!prev[key]) return prev
      return { ...prev, [key]: validateField(key, value) }
    })
  }

  const blurField = (key) => () => {
    setErrors((prev) => {
      const next = validateField(key, values[key])
      if (!next && !prev[key]) return prev
      return { ...prev, [key]: next }
    })
  }

  const submit = (event) => {
    event.preventDefault()
    const next = {}
    BILL_FIELDS.forEach((key) => {
      const code = validateField(key, values[key])
      if (code) next[key] = code
    })
    setErrors(next)
    setAttempted(true)
    if (Object.keys(next).length > 0) {
      setSaved(false)
      requestAnimationFrame(() => summaryRef.current?.focus())
      return
    }
    setSaved(true)
  }

  const loadSample = () => {
    setValues({ ...SAMPLE_BILLING })
    setErrors({})
    setAttempted(false)
    setSaved(false)
  }

  const renderField = (key, extra = {}) => (
    <div className="ex-field">
      <label className="ex-field-label" htmlFor={ids[key]}>
        {t.fields[key].label}
      </label>
      <input
        ref={inputs[key]}
        id={ids[key]}
        className="ds-input"
        type={key === 'email' ? 'email' : 'text'}
        name={`billing-${key}`}
        autoComplete="off"
        spellCheck={false}
        placeholder={t.fields[key].placeholder}
        value={values[key]}
        onChange={setField(key)}
        onBlur={blurField(key)}
        required
        aria-invalid={errors[key] ? 'true' : undefined}
        aria-describedby={errors[key] ? `${ids[key]}-err` : undefined}
        {...extra}
      />
      {errors[key] ? (
        <p className="ex-field-err" id={`${ids[key]}-err`}>
          <Ic as={CircleAlert} size={14} />
          <span>{t.errors[key][errors[key]]}</span>
        </p>
      ) : null}
    </div>
  )

  return (
    <form className="ex-bill" noValidate onSubmit={submit} aria-label={t.formLabel}>
      <p className="ex-mocknotice">
        <Ic as={Info} size={16} />
        <span>{t.mockNotice}</span>
      </p>

      {attempted && errorKeys.length > 0 ? (
        <div
          className="ex-errsum"
          role="alert"
          tabIndex={-1}
          ref={summaryRef}
          aria-labelledby={`${base}-errsum-title`}
        >
          <p className="ex-label ex-errsum-title" id={`${base}-errsum-title`}>
            <Ic as={CircleAlert} size={16} />
            <span>{t.summary(errorKeys.length)}</span>
          </p>
          <ul className="ex-errsum-list">
            {errorKeys.map((key) => (
              <li key={key}>
                <button
                  type="button"
                  className="ex-linkbtn"
                  onClick={() => inputs[key].current?.focus()}
                >
                  {t.fields[key].label}: {t.errors[key][errors[key]]}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="ex-cap ex-bill-req">{t.allRequired}</p>
      <div className="ex-bill-fields">
        {renderField('email', { inputMode: 'email', autoCapitalize: 'off' })}
        {renderField('name', { autoCapitalize: 'words' })}
        {renderField('address', { autoCapitalize: 'words' })}
        <div className="ex-field-row">
          {renderField('city', { autoCapitalize: 'words' })}
          {renderField('postal', { autoCapitalize: 'characters' })}
        </div>
      </div>

      <div className="ex-bill-actions">
        <button type="submit" className="ds-btn ex-bill-submit">
          <Ic as={CreditCard} size={18} />
          <span>{t.save}</span>
        </button>
        <button type="button" className="ds-btn ghost ex-btn-sm" onClick={loadSample}>
          {t.sample}
        </button>
      </div>
      <p className="ex-bill-status" role="status">
        {saved ? (
          <span className="ex-bill-ok">
            <Ic as={CircleCheck} size={16} />
            <span>{t.saved}</span>
          </span>
        ) : null}
      </p>
    </form>
  )
}

/* --------------------------------------------------------------------------
   Dashboard specimen
   -------------------------------------------------------------------------- */

function Dashboard({ lang, viewport }) {
  const L = lang === 'km' ? 'km' : 'en'
  const t = COPY[L].dashboard
  const base = useBaseId()
  const [range, setRange] = useState('30d')

  const rangeCopy = t.ranges[range]
  const usage = USAGE[range]
  const values = usage.values
  const stats = summarize(values)
  const geometry = chartGeometry(values)
  const tableRows = [
    [rangeCopy.labels.total, formatNumber(stats.total)],
    [rangeCopy.labels.avg, formatNumber(Math.round(stats.avg))],
    [
      rangeCopy.labels.peak,
      `${fmtDay(pointDate(range, stats.peak, values.length), L)} · ${formatNumber(values[stats.peak])}`,
    ],
    [
      rangeCopy.labels.quiet,
      `${fmtDay(pointDate(range, stats.quiet, values.length), L)} · ${formatNumber(values[stats.quiet])}`,
    ],
  ]
  const metrics = [
    {
      key: 'requests',
      label: t.metrics.requests,
      value: formatNumber(stats.total),
      delta: usage.deltas.requests,
      unit: '%',
    },
    {
      key: 'tokens',
      label: t.metrics.tokens,
      value: usage.tokens,
      delta: usage.deltas.tokens,
      unit: '%',
    },
    {
      key: 'credits',
      label: t.metrics.credits,
      value: usage.credits,
      delta: usage.deltas.credits,
      unit: '%',
    },
    {
      key: 'success',
      label: t.metrics.success,
      value: usage.success,
      delta: usage.deltas.success,
      unit: 'pp',
    },
  ]

  return (
    <div className="ex-root ex-dash" lang={L} data-viewport={viewport}>
      <div className="ex-dash-head">
        <div className="ex-dash-heading">
          <p className="ex-cap ex-dash-plan">
            <Ic as={CreditCard} size={14} />
            <span>{t.planLine}</span>
          </p>
          <h2 className="ex-h-ws">{t.title}</h2>
          <p className="ex-lead ex-dash-sub">{t.sub}</p>
        </div>
        <fieldset className="ex-seg" aria-label={t.rangeLegend}>
          {RANGE_IDS.map((id) => (
            <label className="ex-seg-opt" key={id}>
              <input
                className="ex-radio"
                type="radio"
                name={`${base}-range`}
                value={id}
                checked={range === id}
                onChange={() => setRange(id)}
              />
              <span>{t.ranges[id].label}</span>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="ds-panel ex-metrics">
        {metrics.map((metric) => {
          const up = metric.delta >= 0
          return (
            <div className="ex-metric" key={metric.key}>
              <p className="ex-metric-label">{metric.label}</p>
              <p className="ex-metric-value">{metric.value}</p>
              <p className="ex-metric-delta">
                <Ic as={up ? ArrowUp : ArrowDown} size={14} />
                <span className="ex-metric-delta-num">
                  {Math.abs(metric.delta).toFixed(1)}
                  {metric.unit}
                </span>
                <span className="ex-metric-cmp">{rangeCopy.compare}</span>
              </p>
            </div>
          )
        })}
      </div>

      <div className="ex-dash-grid">
        <section
          className="ds-panel ex-chart"
          aria-labelledby={`${base}-chart-title`}
          aria-describedby={`${base}-chart-desc`}
        >
          <div className="ex-chart-head">
            <div>
              <h3 id={`${base}-chart-title`} className="ex-h-card">
                {t.chartTitle}
              </h3>
              <p id={`${base}-chart-desc`} className="ex-cap">
                {rangeCopy.label} · {rangeCopy.caption}
              </p>
            </div>
            <span className="ex-legend">
              <span className="ex-legend-swatch" aria-hidden="true" />
              {t.legend}
            </span>
          </div>

          <div className="ex-chart-body">
            <div className="ex-yaxis" aria-hidden="true">
              <span>{formatCompact(geometry.top)}</span>
              <span>{formatCompact(geometry.top / 2)}</span>
              <span>{t.zero}</span>
            </div>
            <div className="ex-chart-col">
              <svg
                className="ex-chart-svg"
                viewBox={`0 0 ${geometry.W} ${geometry.H}`}
                role="img"
                aria-label={rangeCopy.summary(
                  formatNumber(stats.total),
                  fmtDay(pointDate(range, stats.peak, values.length), L),
                  formatNumber(values[stats.peak]),
                )}
              >
                <defs>
                  <linearGradient id={`${base}-area`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" style={{ stopColor: 'var(--link)', stopOpacity: 0.26 }} />
                    <stop offset="100%" style={{ stopColor: 'var(--link)', stopOpacity: 0.02 }} />
                  </linearGradient>
                </defs>
                {[geometry.PAD, geometry.H / 2, geometry.H - geometry.PAD].map((y) => (
                  <line
                    key={y}
                    x1={geometry.PAD}
                    x2={geometry.W - geometry.PAD}
                    y1={y}
                    y2={y}
                    stroke="var(--line)"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                <path d={geometry.area} fill={`url(#${base}-area)`} />
                <path
                  d={geometry.line}
                  fill="none"
                  stroke="var(--link)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
                <circle
                  cx={geometry.peakX}
                  cy={geometry.peakY}
                  r="4"
                  fill="var(--bg)"
                  stroke="var(--link)"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div className="ex-xaxis" aria-hidden="true">
                <span>{fmtDay(pointDate(range, 0, values.length), L)}</span>
                <span>
                  {fmtDay(pointDate(range, Math.floor((values.length - 1) / 2), values.length), L)}
                </span>
                <span>{fmtDay(pointDate(range, values.length - 1, values.length), L)}</span>
              </div>
            </div>
          </div>

          <details className="ex-details">
            <summary className="ex-details-sum">
              <span>{t.viewTable}</span>
              <Ic as={ChevronDown} size={16} className="ex-details-chev" />
            </summary>
            <div className="ex-details-body">
              <table className="ex-datatable">
                <caption className="ex-sr">{rangeCopy.tableCaption}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t.table.metric}</th>
                    <th scope="col">{t.table.value}</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map(([label, value]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      <td>{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        <section className="ds-panel ex-billing" aria-labelledby={`${base}-billing-title`}>
          <div className="ex-billing-head">
            <h3 id={`${base}-billing-title`} className="ex-h-card">
              {t.billing.title}
            </h3>
            <p className="ex-cap">{t.billing.sub}</p>
          </div>
          <div className="ex-billing-method">
            <span className="ex-billing-method-icon" aria-hidden="true">
              <Ic as={CreditCard} size={18} />
            </span>
            <span className="ex-billing-method-copy">
              <span className="ex-label">{t.billing.methodLabel}</span>
              <span className="ex-body-sm">{t.billing.methodValue}</span>
            </span>
            <span className="ex-badge ex-billing-method-badge">{t.billing.methodBadge}</span>
          </div>
          <BillingForm t={t.billing} base={base} />
        </section>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
   Admin specimen
   -------------------------------------------------------------------------- */

function StatusPill({ active, label }) {
  return (
    <span className={`ex-pill ${active ? 'ex-pill-on' : 'ex-pill-off'}`}>
      <Ic as={active ? CircleCheck : Ban} size={14} />
      <span>{label}</span>
    </span>
  )
}

function Admin({ lang, viewport }) {
  const L = lang === 'km' ? 'km' : 'en'
  const t = COPY[L].admin
  const base = useBaseId()
  const [rows, setRows] = useState(ADMIN_USERS)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState({ key: 'account', dir: 'asc' })
  const [selected, setSelected] = useState(() => new Set())
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState(null)
  const selectAllRef = useRef(null)
  const searchRef = useRef(null)
  const cancelRef = useRef(null)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = rows.filter((user) => {
      const matchesFilter =
        filter === 'all' ? true : filter === 'active' ? user.active : !user.active
      if (!matchesFilter) return false
      if (!needle) return true
      return `${user.name} ${user.email} ${user.plan}`.toLowerCase().includes(needle)
    })
    const direction = sort.dir === 'asc' ? 1 : -1
    const compare = {
      account: (a, b) => a.name.localeCompare(b.name),
      plan: (a, b) => PLAN_RANK[a.plan] - PLAN_RANK[b.plan] || a.name.localeCompare(b.name),
      last: (a, b) => a.m - b.m || a.name.localeCompare(b.name),
      status: (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name),
    }[sort.key]
    return [...list].sort((a, b) => compare(a, b) * direction)
  }, [rows, query, filter, sort])

  const activeCount = rows.filter((user) => user.active).length
  const allOn = visible.length > 0 && visible.every((user) => selected.has(user.id))
  const someOn = visible.some((user) => selected.has(user.id))

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someOn && !allOn
  }, [someOn, allOn])

  useEffect(() => {
    if (confirming) cancelRef.current?.focus()
  }, [confirming])

  const changeSort = (key) => {
    setSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    )
  }

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    setConfirming(false)
  }

  const toggleSelectAll = () => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allOn) visible.forEach((user) => next.delete(user.id))
      else visible.forEach((user) => next.add(user.id))
      return next
    })
    setConfirming(false)
  }

  const toggleActive = (id) => {
    const target = rows.find((user) => user.id === id)
    if (!target) return
    const nextActive = !target.active
    setRows((prev) => prev.map((user) => (user.id === id ? { ...user, active: nextActive } : user)))
    setMessage({ type: 'row', name: target.name, active: nextActive })
  }

  const confirmSuspend = () => {
    const count = selected.size
    if (!count) return
    setRows((prev) =>
      prev.map((user) => (selected.has(user.id) ? { ...user, active: false } : user)),
    )
    setSelected(new Set())
    setConfirming(false)
    setMessage({ type: 'suspended', count })
    requestAnimationFrame(() => searchRef.current?.focus())
  }

  const clearFilters = () => {
    setQuery('')
    setFilter('all')
  }

  const messageText = message
    ? message.type === 'suspended'
      ? t.suspendedMsg(message.count)
      : t.rowMsg(message.name, message.active)
    : ''

  const sortIcon = (key) => {
    if (sort.key !== key) return <Ic as={ArrowUpDown} size={14} className="ex-sort-idle" />
    return <Ic as={sort.dir === 'asc' ? ArrowUp : ArrowDown} size={14} />
  }

  const ariaSort = (key) =>
    sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined

  return (
    <div className="ex-root ex-admin" lang={L} data-viewport={viewport}>
      <div className="ex-admin-head">
        <div>
          <h2 className="ex-h-admin">{t.title}</h2>
          <p className="ex-body-sm ex-admin-sub">{t.sub}</p>
        </div>
        <p className="ex-cap ex-admin-count">{t.count(rows.length, activeCount)}</p>
      </div>

      <div className="ds-panel ex-admin-panel">
        <div className="ex-admin-toolbar">
          <div className="ex-search">
            <Ic as={Search} size={18} className="ex-search-icon" />
            <input
              ref={searchRef}
              type="text"
              className="ds-input ex-search-input"
              value={query}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchLabel}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                setQuery(event.target.value)
                setConfirming(false)
              }}
            />
            {query ? (
              <button
                type="button"
                className="ex-search-clear"
                aria-label={t.clearSearch}
                onClick={() => {
                  setQuery('')
                  searchRef.current?.focus()
                }}
              >
                <Ic as={X} size={16} />
              </button>
            ) : null}
          </div>
          <fieldset className="ex-seg" aria-label={t.filterLegend}>
            {['all', 'active', 'suspended'].map((value) => (
              <label className="ex-seg-opt" key={value}>
                <input
                  className="ex-radio"
                  type="radio"
                  name={`${base}-filter`}
                  value={value}
                  checked={filter === value}
                  onChange={() => {
                    setFilter(value)
                    setConfirming(false)
                  }}
                />
                <span>{t.filters[value]}</span>
              </label>
            ))}
          </fieldset>
        </div>

        {selected.size > 0 ? (
          <div className="ex-bulk" role="region" aria-label={t.bulkRegion}>
            {confirming ? (
              <>
                <p className="ex-body-sm ex-bulk-text">{t.confirmText(selected.size)}</p>
                <div className="ex-bulk-actions">
                  <button
                    type="button"
                    ref={cancelRef}
                    className="ds-btn secondary ex-btn-sm"
                    onClick={() => setConfirming(false)}
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    className="ds-btn danger ex-btn-sm"
                    onClick={confirmSuspend}
                  >
                    {t.confirmBtn(selected.size)}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="ex-body-sm ex-bulk-text">{t.selectedCount(selected.size)}</p>
                <div className="ex-bulk-actions">
                  <button
                    type="button"
                    className="ds-btn danger ex-btn-sm"
                    onClick={() => setConfirming(true)}
                  >
                    {t.suspend}
                  </button>
                  <button
                    type="button"
                    className="ds-btn ghost ex-btn-sm"
                    onClick={() => {
                      setSelected(new Set())
                      setConfirming(false)
                    }}
                  >
                    {t.clearSel}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : null}

        <p className="ex-statusline" role="status">
          {messageText ? (
            <>
              <Ic as={CircleCheck} size={16} />
              <span>{messageText}</span>
            </>
          ) : null}
        </p>

        {visible.length === 0 ? (
          <div className="ex-empty">
            <Ic as={Search} size={24} className="ex-empty-icon" />
            <p className="ex-h-card ex-empty-title">{t.emptyTitle}</p>
            <p className="ex-body-sm ex-empty-body">{t.emptyBody}</p>
            <button type="button" className="ds-btn secondary ex-btn-sm" onClick={clearFilters}>
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <div className="ex-tablewrap">
            <table className="ex-table">
              <caption className="ex-sr">{t.tableCaption}</caption>
              <thead>
                <tr>
                  <th scope="col" className="ex-th ex-th-check">
                    <label className="ex-checkhit">
                      <input
                        ref={selectAllRef}
                        type="checkbox"
                        className="ex-check"
                        checked={allOn}
                        onChange={toggleSelectAll}
                        aria-label={t.selectAll}
                      />
                    </label>
                  </th>
                  <th scope="col" aria-sort={ariaSort('account')} className="ex-th">
                    <button type="button" className="ex-sortbtn" onClick={() => changeSort('account')}>
                      <span>{t.cols.account}</span>
                      {sortIcon('account')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={ariaSort('plan')} className="ex-th ex-col-plan">
                    <button type="button" className="ex-sortbtn" onClick={() => changeSort('plan')}>
                      <span>{t.cols.plan}</span>
                      {sortIcon('plan')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={ariaSort('last')} className="ex-th ex-col-last">
                    <button type="button" className="ex-sortbtn" onClick={() => changeSort('last')}>
                      <span>{t.cols.last}</span>
                      {sortIcon('last')}
                    </button>
                  </th>
                  <th scope="col" aria-sort={ariaSort('status')} className="ex-th ex-col-status">
                    <button type="button" className="ex-sortbtn" onClick={() => changeSort('status')}>
                      <span>{t.cols.status}</span>
                      {sortIcon('status')}
                    </button>
                  </th>
                  <th scope="col" className="ex-th ex-th-switch">
                    <span className="ex-th-switch-label">{t.cols.access}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((user) => {
                  const isSelected = selected.has(user.id)
                  return (
                    <tr key={user.id} className={`ex-tr${isSelected ? ' ex-tr-sel' : ''}`}>
                      <td className="ex-td ex-td-check">
                        <label className="ex-checkhit">
                          <input
                            type="checkbox"
                            className="ex-check"
                            checked={isSelected}
                            onChange={() => toggleSelect(user.id)}
                            aria-label={`${t.selectUser} ${user.name}`}
                          />
                        </label>
                      </td>
                      <td className="ex-td ex-td-account">
                        <div className="ex-acct-cell">
                          <span className="ex-avatar" aria-hidden="true">
                            {initialsOf(user.name)}
                          </span>
                          <span className="ex-acct">
                            <span className="ex-acct-name">{user.name}</span>
                            <span className="ex-acct-mail">{user.email}</span>
                            <span className="ex-acct-status">
                              <StatusPill
                                active={user.active}
                                label={user.active ? t.statusActive : t.statusSuspended}
                              />
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="ex-td ex-col-plan">
                        <span className="ex-plan-tag">{user.plan}</span>
                      </td>
                      <td className="ex-td ex-col-last">{user.last[L]}</td>
                      <td className="ex-td ex-col-status">
                        <StatusPill
                          active={user.active}
                          label={user.active ? t.statusActive : t.statusSuspended}
                        />
                      </td>
                      <td className="ex-td ex-td-switch">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={user.active}
                          aria-label={`${t.accessFor} ${user.name}`}
                          className="ex-switch"
                          onClick={() => toggleActive(user.id)}
                        >
                          <span className="ex-switch-thumb" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
   Default export
   -------------------------------------------------------------------------- */

export default function Examples({ section, lang, viewport }) {
  const language = lang === 'km' ? 'km' : 'en'
  const props = { lang: language, viewport }
  const id = String(section || '').toLowerCase()

  if (id === 'marketing') return <Marketing {...props} />
  if (id === 'documentation' || id === 'docs') return <Documentation {...props} />
  if (id === 'dashboard') return <Dashboard {...props} />
  if (id === 'admin') return <Admin {...props} />
  return null
}
