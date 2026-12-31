'use client'

import { useRef, useState } from 'react'
import './credits.css'

const NUMBER = new Intl.NumberFormat('en-US')

function fmt(value) {
  return NUMBER.format(value)
}

function fill(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(vars[key]))
}

function sum(list, pick) {
  return list.reduce((total, item) => total + pick(item), 0)
}

function formatUsd(cents) {
  return `$${(cents / 100).toFixed(2)}`
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

const PLAN = { allocated: 50_000, dayOfCycle: 19, cycleDays: 30 }

// Sample cycle: Nov 18 – Dec 17, 2026. Days 1–19 are populated; the rest of the
// cycle has not happened yet in this snapshot.
const DAILY = [
  { date: '2026-11-18', value: 1_640 },
  { date: '2026-11-19', value: 2_320 },
  { date: '2026-11-20', value: 2_410 },
  { date: '2026-11-21', value: 1_480 },
  { date: '2026-11-22', value: 1_550 },
  { date: '2026-11-23', value: 2_260 },
  { date: '2026-11-24', value: 1_940 },
  { date: '2026-11-25', value: 1_150 },
  { date: '2026-11-26', value: 1_450 },
  { date: '2026-11-27', value: 2_780 },
  { date: '2026-11-28', value: 1_520 },
  { date: '2026-11-29', value: 0 },
  { date: '2026-11-30', value: 1_360 },
  { date: '2026-12-01', value: 1_240 },
  { date: '2026-12-02', value: 2_380 },
  { date: '2026-12-03', value: 1_960 },
  { date: '2026-12-04', value: 880 },
  { date: '2026-12-05', value: 1_760 },
  { date: '2026-12-06', value: 2_400 },
]

// Pay-as-you-go history: 25,000 purchased − 18,750 consumed = 6,250 balance.
const PAYG_EVENTS = [
  {
    id: 'purchase',
    date: '2026-10-30',
    time: '10:05',
    type: 'purchased',
    credits: 25_000,
    amountCents: 500,
    method: 'KHQR',
  },
  { id: 'use-1', date: '2026-11-03', time: '14:32', type: 'used', credits: -16_900 },
  { id: 'use-2', date: '2026-11-12', time: '09:14', type: 'used', credits: -1_850 },
]

// Product pacing defaults: 25% of the cycle allowance per week and 5% of the
// weekly cap per rolling 5-hour session.
const WEEKLY_CAP = Math.round(PLAN.allocated * 0.25)
const SESSION_CAP = Math.round(WEEKLY_CAP * 0.05)

// The snapshot ends on Sunday Dec 6, 2026, so the trailing seven days are the
// current weekly window (which resets Monday 00:00 UTC).
const WEEKLY_USED = sum(DAILY.slice(-7), (day) => day.value)

const PACING = {
  weekly: { used: WEEKLY_USED, cap: WEEKLY_CAP },
  session: { used: 470, cap: SESSION_CAP },
}

const TOPUP_RATE = 5_000
const TOPUP_PRESETS = [5, 10, 25, 50]
const LEDGER_PAGE = 8

const PERIODS = [
  { key: 'd7', count: 7 },
  { key: 'd14', count: 14 },
  { key: 'cycle', count: DAILY.length },
]

function peakOf(days) {
  return days.reduce((best, day) => (day.value > best.value ? day : best), days[0])
}

function buildLedger() {
  const planRows = []
  let planBalance = 0
  const planEvents = [
    { date: '2026-11-18', time: '00:05', type: 'renewed', credits: PLAN.allocated },
    ...DAILY.filter((day) => day.value > 0).map((day) => ({
      date: day.date,
      time: '18:00',
      type: 'used',
      credits: -day.value,
    })),
  ]
  for (const event of planEvents) {
    planBalance += event.credits
    planRows.push({
      key: `plan-${event.date}-${event.type}`,
      pool: 'plan',
      ...event,
      balanceAfter: planBalance,
    })
  }

  const paygRows = []
  let paygBalance = 0
  for (const event of PAYG_EVENTS) {
    paygBalance += event.credits
    paygRows.push({
      key: `payg-${event.id}`,
      pool: 'payg',
      ...event,
      balanceAfter: paygBalance,
    })
  }

  const allRows = [...planRows, ...paygRows].sort((a, b) =>
    `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`),
  )

  return {
    allRows,
    planBalance,
    paygBalance,
    planUsed: -sum(planRows, (row) => (row.credits < 0 ? row.credits : 0)),
    paygPurchased: sum(paygRows, (row) => (row.credits > 0 ? row.credits : 0)),
    paygConsumed: -sum(paygRows, (row) => (row.credits < 0 ? row.credits : 0)),
  }
}

const LEDGER = buildLedger()
const PLAN_USED = LEDGER.planUsed
const PLAN_REMAINING = LEDGER.planBalance
const PAYG_BALANCE = LEDGER.paygBalance
const TOTAL_AVAILABLE = PLAN_REMAINING + PAYG_BALANCE
const CYCLE_PEAK = peakOf(DAILY)

const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  km: [
    'មករា',
    'កុម្ភៈ',
    'មីនា',
    'មេសា',
    'ឧសភា',
    'មិថុនា',
    'កក្កដា',
    'សីហា',
    'កញ្ញា',
    'តុលា',
    'វិច្ឆិកា',
    'ធ្នូ',
  ],
}

function formatDate(iso, lang, withYear = false) {
  const [year, month, day] = iso.split('-').map(Number)
  const monthName = MONTHS[lang === 'km' ? 'km' : 'en'][month - 1]
  if (lang === 'km') return `${day} ${monthName}${withYear ? ` ${year}` : ''}`
  return `${monthName} ${day}${withYear ? `, ${year}` : ''}`
}

function axisTickIndices(count) {
  if (count <= 1) return [0]
  if (count === 2) return [0, 1]
  const picks = [
    0,
    Math.round((count - 1) / 3),
    Math.round(((count - 1) * 2) / 3),
    count - 1,
  ]
  return Array.from(new Set(picks))
}

const COPY = {
  en: {
    kicker: 'Illustrative preview · Sample Pro account',
    title: 'Credits',
    lead:
      'See what is left to spend, how plan credits and pay-as-you-go credit work together, and where this cycle’s credits went.',
    viewPlans: 'View plans',
    previewTopUp: 'Preview a top-up',

    balanceTitle: 'Balance',
    available: 'Available now',
    creditsUnit: 'credits',
    totalNote:
      'Total available is display only — plan credits and pay-as-you-go stay in separate pools.',
    planCredits: 'Plan credits',
    planRemainingLabel: 'remaining of {allocated} this cycle',
    planUsed: 'used',
    planRemaining: 'remaining',
    planMeterAria:
      'Plan credits: {used} of {allocated} used this cycle ({pct}%), {remaining} remaining ({remainingPct}%).',
    planResetNote:
      'Resets Dec 17, 2026. Unused plan credits do not carry over to the next cycle.',
    payg: 'Pay as you go',
    paygBalanceLabel: 'available balance',
    paygUsedLifetime: 'used lifetime',
    paygLeftLifetime: 'left',
    paygMeterAria:
      'Pay-as-you-go lifetime: {used} of {purchased} purchased credits used ({pct}%), {balance} left ({leftPct}%).',
    paygNote:
      '{purchased} purchased · {used} used lifetime. Never expires; spent only after plan credits run out.',

    cycleLabel: 'Cycle',
    cycleValue: 'Day {day} of {total} · ends Dec 17, 2026',
    planLabel: 'Plan',
    planValue: 'Pro · {credits} credits per 30-day cycle',
    changePlanLink: 'Compare plans',
    orderTitle: 'Spending order',
    order: ['Plan credits', 'Pay as you go', 'No coverage — request declined'],
    orderNote:
      'No postpaid overage. If neither pool can cover a request, it is declined and no balance goes negative.',

    pacingLabel: 'Pacing',
    pacingValue: 'On · weekly and 5-hour windows',
    weeklyWindowLabel: 'Weekly window · Nov 30 – Dec 6',
    sessionWindowLabel: '5-hour rolling window',
    pacingLeft: '{left} of {cap} left',
    pacingUsedWeekly: '{used} used this week · resets Monday 00:00 UTC',
    pacingUsedSession: '{used} used in this window · frees up as usage ages out',
    pacingMeterAria: '{label}: {used} of {cap} used, {left} left.',
    pacingNote:
      'Pacing delays when credits are released; it never changes the cycle total.',
    pacingReadOnly:
      'The live dashboard can turn pacing off for the cycle. Read-only in this preview.',
    pacingDetailsSummary: 'How pacing works',
    pacingDetailsText:
      'Your 50,000-credit cycle allowance is released through a weekly cap of 12,500 and a rolling 5-hour session window of 625. These windows only delay spending — the cycle total is identical either way. Weekly usage resets Monday 00:00 UTC; the session window frees up as older usage ages out.',

    spendingTitle: 'Spending',
    spendingLead: 'Plan credits consumed this cycle. Pay as you go was not touched.',
    periodGroupLabel: 'Spending period',
    periods: { d7: 'Last 7 days', d14: 'Last 14 days', cycle: 'Cycle so far' },
    chartCaption:
      'Daily credits spent from {start} to {end}. Period total {total}; highest day {peakDate} with {peak} credits.',
    chartGroupLabel:
      'Daily spending. Use the left and right arrow keys to move between days.',
    barAria: '{date}: {credits} credits spent',
    summaryTotal: 'Total spent',
    summaryAverage: 'Daily average',
    summaryPeak: 'Highest day',
    readingLabel: 'Selected day',
    readingShare: 'Share of period',
    readingSource: 'Funded from',
    readingSourceValue: 'Plan credits',
    readingZero: 'No credits were spent on this day.',
    readingPeakNote: 'Highest-spend day in this period.',
    readingAvgNote: 'The daily average for this period is {avg} credits.',
    prevDay: 'Previous day',
    nextDay: 'Next day',
    tableCaption: 'Daily spending from {start} to {end}',
    thDate: 'Date',
    thCredits: 'Credits',
    thShare: 'Share',
    thSource: 'Funded from',
    none: '—',

    activityTitle: 'Activity',
    activityLead: 'Every credit change in this sample, newest first.',
    filterGroupLabel: 'Filter activity by pool',
    filterAll: 'All',
    filterPlan: 'Plan',
    filterPayg: 'Pay as you go',
    thActivity: 'Activity',
    thPool: 'Pool',
    thChange: 'Change',
    thBalance: 'Balance after',
    actRenewed: 'Plan credits renewed',
    actRenewedSub: 'Pro · 30-day cycle',
    actUsed: 'Used on AI requests',
    actPurchased: 'Credits purchased',
    actPurchasedSub: 'Paid {amount} · {method}',
    showing: 'Showing {shown} of {total} entries',
    showOlder: 'Show older activity ({more})',
    showFewer: 'Show fewer',

    topupTitle: 'Preview a top-up',
    topupLead: 'See how a top-up would change your pay-as-you-go balance.',
    topupNotice: 'Illustrative only — nothing is charged, saved, or sent.',
    amountGroupLabel: 'Top-up amount',
    amountAria: '${dollars} · {credits} credits',
    choosePrompt: 'Choose an amount to preview the new balance.',
    addedCredits: 'Credits added',
    paygAfter: 'Pay as you go after',
    totalAfter: 'Total available after',
    was: 'was',
    rateNote:
      'Preview rate: {rate} credits per $1 (illustrative). Live quote: not requested — RayuCode confirms the real rate at checkout.',
    cancelPreview: 'Clear preview',
    topupReadOnlyNote:
      'The live minimum top-up is $1. Checkout is not part of this preview.',

    footnoteOrder:
      'Requests are declined when neither pool can cover them — balances never go negative.',
    footnotePlan:
      'Plan credits reset each cycle, and unused plan credits do not roll over.',
    footnotePayg:
      'Pay-as-you-go credits never expire and are unaffected by renewals or plan changes.',
    footerNote:
      'Illustrative preview only. Figures, dates and amounts are synthetic and are not connected to a RayuCode account, payment rail, or billing system.',
  },
  km: {
    kicker: 'ការបង្ហាញជាគំរូ · គណនី Pro គំរូ',
    title: 'ឥណទាន',
    lead:
      'មើលឥណទានដែលនៅសល់ របៀបដែលឥណទានកញ្ចប់តម្លៃ និងឥណទានបង់តាមប្រើប្រាស់ដំណើរការជាមួយគ្នា និងកន្លែងដែលឥណទានក្នុងវដ្តនេះត្រូវបានចំណាយ។',
    viewPlans: 'មើលកញ្ចប់តម្លៃ',
    previewTopUp: 'មើលការបញ្ចូលប្រាក់បន្ថែមជាមុន',

    balanceTitle: 'សមតុល្យ',
    available: 'អាចប្រើបានឥឡូវនេះ',
    creditsUnit: 'ឥណទាន',
    totalNote:
      'សមតុល្យសរុបសម្រាប់ការបង្ហាញតែប៉ុណ្ណោះ — ឥណទានកញ្ចប់តម្លៃ និងបង់តាមប្រើប្រាស់ស្ថិតក្នុងសមតុល្យដាច់ដោយឡែកពីគ្នា។',
    planCredits: 'ឥណទានកញ្ចប់តម្លៃ',
    planRemainingLabel: 'នៅសល់ក្នុងចំណោម {allocated} សម្រាប់វដ្តនេះ',
    planUsed: 'បានប្រើ',
    planRemaining: 'នៅសល់',
    planMeterAria:
      'ឥណទានកញ្ចប់តម្លៃ៖ បានប្រើ {used} ក្នុងចំណោម {allocated} ក្នុងវដ្តនេះ ({pct}%) នៅសល់ {remaining} ({remainingPct}%)។',
    planResetNote:
      'ចាប់ផ្តើមឡើងវិញនៅថ្ងៃទី 17 ធ្នូ 2026។ ឥណទានកញ្ចប់តម្លៃដែលមិនបានប្រើមិនត្រូវបានរមៀលទៅវដ្តបន្ទាប់ទេ។',
    payg: 'បង់តាមប្រើប្រាស់',
    paygBalanceLabel: 'សមតុល្យដែលអាចប្រើបាន',
    paygUsedLifetime: 'បានប្រើសរុប',
    paygLeftLifetime: 'នៅសល់',
    paygMeterAria:
      'បង់តាមប្រើប្រាស់សរុប៖ បានប្រើ {used} ក្នុងចំណោម {purchased} ដែលបានទិញ ({pct}%) នៅសល់ {balance} ({leftPct}%)។',
    paygNote:
      'បានទិញ {purchased} · បានប្រើ {used} ជាសរុប។ មិនដែលផុតកំណត់ទេ ហើយប្រើបានតែក្រោយពេលឥណទានកញ្ចប់តម្លៃអស់ប៉ុណ្ណោះ។',

    cycleLabel: 'វដ្ត',
    cycleValue: 'ថ្ងៃទី {day} ក្នុងចំណោម {total} · បញ្ចប់ថ្ងៃទី 17 ធ្នូ 2026',
    planLabel: 'កញ្ចប់តម្លៃ',
    planValue: 'Pro · {credits} ឥណទានក្នុងមួយវដ្ត 30 ថ្ងៃ',
    changePlanLink: 'ប្រៀបធៀបកញ្ចប់តម្លៃ',
    orderTitle: 'លំដាប់នៃការចំណាយ',
    order: [
      'ឥណទានកញ្ចប់តម្លៃ',
      'បង់តាមប្រើប្រាស់',
      'គ្មានសមតុល្យគ្រប់គ្រាន់ — សំណើត្រូវបានបដិសេធ',
    ],
    orderNote:
      'គ្មានការជំពាក់លើសពីសមតុល្យទេ។ ប្រសិនបើសមតុល្យទាំងពីរមិនអាចគ្រប់គ្រាន់សម្រាប់សំណើ សំណើនោះត្រូវបានបដិសេធ ហើយសមតុល្យមិនដែលធ្លាក់ក្រោមសូន្យទេ។',

    pacingLabel: 'ចង្វាក់ចំណាយ',
    pacingValue: 'បើក · បង្អួចប្រចាំសប្តាហ៍ និង 5 ម៉ោង',
    weeklyWindowLabel: 'បង្អួចប្រចាំសប្តាហ៍ · 30 វិច្ឆិកា – 6 ធ្នូ',
    sessionWindowLabel: 'បង្អួចវគ្គ 5 ម៉ោងរំកិល',
    pacingLeft: 'នៅសល់ {left} ក្នុងចំណោម {cap}',
    pacingUsedWeekly: 'បានប្រើ {used} សប្តាហ៍នេះ · ចាប់ផ្តើមឡើងវិញថ្ងៃច័ន្ទ 00:00 UTC',
    pacingUsedSession:
      'បានប្រើ {used} ក្នុងបង្អួចនេះ · ទំនេរឡើងវិញនៅពេលការប្រើប្រាស់ចាស់ៗហួសកំណត់',
    pacingMeterAria: '{label}៖ បានប្រើ {used} ក្នុងចំណោម {cap} នៅសល់ {left}។',
    pacingNote:
      'ចង្វាក់ចំណាយគ្រាន់តែពន្យារពេលដែលឥណទានត្រូវបានបញ្ចេញ — វាមិនដែលផ្លាស់ប្តូរចំនួនសរុបក្នុងវដ្តនេះទេ។',
    pacingReadOnly:
      'ផ្ទាំងគ្រប់គ្រងពិតអាចបិទចង្វាក់ចំណាយសម្រាប់វដ្តនេះបាន។ នៅទីនេះបង្ហាញសម្រាប់អានតែប៉ុណ្ណោះ។',
    pacingDetailsSummary: 'របៀបដែលចង្វាក់ចំណាយដំណើរការ',
    pacingDetailsText:
      'ឥណទានប្រចាំវដ្តចំនួន 50,000 ត្រូវបានបញ្ចេញតាមដែនកំណត់ប្រចាំសប្តាហ៍ 12,500 និងបង្អួចវគ្គ 5 ម៉ោងរំកិលចំនួន 625។ បង្អួចទាំងនេះគ្រាន់តែពន្យារពេលការចំណាយ — ចំនួនសរុបប្រចាំវដ្តគឺដូចគ្នាទាំងពីរយ៉ាង។ ការប្រើប្រាស់ប្រចាំសប្តាហ៍ចាប់ផ្តើមឡើងវិញនៅថ្ងៃច័ន្ទ ម៉ោង 00:00 UTC ហើយបង្អួចវគ្គនឹងទំនេរឡើងវិញនៅពេលការប្រើប្រាស់ចាស់ៗហួសកំណត់។',

    spendingTitle: 'ការចំណាយ',
    spendingLead:
      'ឥណទានកញ្ចប់តម្លៃដែលបានប្រើក្នុងវដ្តនេះ។ សមតុល្យបង់តាមប្រើប្រាស់មិនត្រូវបានប្រើទេ។',
    periodGroupLabel: 'រយៈពេលនៃការចំណាយ',
    periods: {
      d7: '7 ថ្ងៃចុងក្រោយ',
      d14: '14 ថ្ងៃចុងក្រោយ',
      cycle: 'វដ្តរហូតមកដល់ឥឡូវ',
    },
    chartCaption:
      'ឥណទានដែលបានចំណាយប្រចាំថ្ងៃពី {start} ដល់ {end}។ សរុប {total}។ ថ្ងៃខ្ពស់បំផុត {peakDate} ចំនួន {peak} ឥណទាន។',
    chartGroupLabel:
      'ការចំណាយប្រចាំថ្ងៃ។ ប្រើគ្រាប់ចុចព្រួញឆ្វេង និងស្តាំដើម្បីផ្លាស់ទីរវាងថ្ងៃ។',
    barAria: '{date}៖ ចំណាយ {credits} ឥណទាន',
    summaryTotal: 'ចំណាយសរុប',
    summaryAverage: 'មធ្យមក្នុងមួយថ្ងៃ',
    summaryPeak: 'ថ្ងៃខ្ពស់បំផុត',
    readingLabel: 'ថ្ងៃដែលបានជ្រើស',
    readingShare: 'ចំណែកក្នុងរយៈពេល',
    readingSource: 'ប្រភពឥណទាន',
    readingSourceValue: 'ឥណទានកញ្ចប់តម្លៃ',
    readingZero: 'គ្មានឥណទានត្រូវបានចំណាយនៅថ្ងៃនេះទេ។',
    readingPeakNote: 'ជាថ្ងៃដែលចំណាយខ្ពស់បំផុតក្នុងរយៈពេលនេះ។',
    readingAvgNote: 'មធ្យមប្រចាំថ្ងៃក្នុងរយៈពេលនេះគឺ {avg} ឥណទាន។',
    prevDay: 'ថ្ងៃមុន',
    nextDay: 'ថ្ងៃបន្ទាប់',
    tableCaption: 'ការចំណាយប្រចាំថ្ងៃ ពី {start} ដល់ {end}',
    thDate: 'ថ្ងៃ',
    thCredits: 'ឥណទាន',
    thShare: 'ចំណែក',
    thSource: 'ប្រភព',
    none: '—',

    activityTitle: 'សកម្មភាព',
    activityLead: 'រាល់ការផ្លាស់ប្តូរឥណទានក្នុងគំរូនេះ បង្ហាញថ្មីបំផុតមុនគេ។',
    filterGroupLabel: 'ច្រោះសកម្មភាពតាមប្រភេទសមតុល្យ',
    filterAll: 'ទាំងអស់',
    filterPlan: 'កញ្ចប់តម្លៃ',
    filterPayg: 'បង់តាមប្រើប្រាស់',
    thActivity: 'សកម្មភាព',
    thPool: 'ប្រភេទ',
    thChange: 'ការផ្លាស់ប្តូរ',
    thBalance: 'នៅសល់ក្រោយ',
    actRenewed: 'ឥណទានកញ្ចប់តម្លៃបានបន្ត',
    actRenewedSub: 'Pro · វដ្ត 30 ថ្ងៃ',
    actUsed: 'ប្រើលើសំណើ AI',
    actPurchased: 'បានទិញឥណទាន',
    actPurchasedSub: 'បង់ {amount} · {method}',
    showing: 'បង្ហាញ {shown} ក្នុងចំណោម {total} ធាតុ',
    showOlder: 'បង្ហាញសកម្មភាពចាស់ៗ ({more})',
    showFewer: 'បង្ហាញតិចជាង',

    topupTitle: 'មើលការបញ្ចូលប្រាក់បន្ថែមជាមុន',
    topupLead:
      'មើលថាតើការបញ្ចូលប្រាក់បន្ថែមនឹងផ្លាស់ប្តូរសមតុល្យបង់តាមប្រើប្រាស់របស់អ្នកយ៉ាងណា។',
    topupNotice: 'សម្រាប់ការបង្ហាញតែប៉ុណ្ណោះ — គ្មានការគិតថ្លៃ រក្សាទុក ឬបញ្ជូនអ្វីទេ។',
    amountGroupLabel: 'ចំនួនទឹកប្រាក់បញ្ចូលបន្ថែម',
    amountAria: '{dollars} ដុល្លារ · {credits} ឥណទាន',
    choosePrompt: 'ជ្រើសរើសចំនួនទឹកប្រាក់ដើម្បីមើលសមតុល្យថ្មីជាមុន។',
    addedCredits: 'ឥណទានបន្ថែម',
    paygAfter: 'បង់តាមប្រើប្រាស់ ក្រោយការមើលជាមុន',
    totalAfter: 'សមតុល្យសរុប ក្រោយការមើលជាមុន',
    was: 'ពីមុន',
    rateNote:
      'អត្រាមើលជាមុន៖ {rate} ឥណទានក្នុងមួយ $1 (គំរូ)។ តម្លៃផ្លូវការ៖ មិនបានស្នើនៅទីនេះទេ — RayuCode បញ្ជាក់អត្រាពិតនៅពេលទូទាត់។',
    cancelPreview: 'សម្អាតការមើលជាមុន',
    topupReadOnlyNote:
      'ការបញ្ចូលប្រាក់បន្ថែមអប្បបរមាក្នុងផលិតផលពិតគឺ $1។ ការទូទាត់មិនមែនជាផ្នែកនៃការមើលជាមុននេះទេ។',

    footnoteOrder:
      'សំណើត្រូវបានបដិសេធនៅពេលសមតុល្យទាំងពីរមិនអាចគ្រប់គ្រាន់ — សមតុល្យមិនដែលធ្លាក់ក្រោមសូន្យទេ។',
    footnotePlan:
      'ឥណទានកញ្ចប់តម្លៃចាប់ផ្តើមឡើងវិញរាល់វដ្ត ហើយឥណទានដែលមិនបានប្រើមិនត្រូវបានរមៀលទៅមុខទេ។',
    footnotePayg:
      'ឥណទានបង់តាមប្រើប្រាស់មិនដែលផុតកំណត់ទេ ហើយមិនរងផលប៉ះពាល់ដោយការបន្ត ឬការផ្លាស់ប្តូរកញ្ចប់តម្លៃឡើយ។',
    footerNote:
      'ការបង្ហាញជាគំរូតែប៉ុណ្ណោះ។ លេខ កាលបរិច្ឆេទ និងចំនួនទឹកប្រាក់ទាំងអស់គឺសាកល្បង ហើយមិនភ្ជាប់ទៅគណនី RayuCode ការទូទាត់ ឬប្រព័ន្ធវិក្កយបត្រពិតប្រាកដទេ។',
  },
}

export default function Credits({ lang = 'en', theme = 'dark', onView } = {}) {
  const isKm = lang === 'km'
  const t = COPY[isKm ? 'km' : 'en']

  const [period, setPeriod] = useState('cycle')
  const [selectedDate, setSelectedDate] = useState(CYCLE_PEAK.date)
  const [poolFilter, setPoolFilter] = useState('all')
  const [ledgerExpanded, setLedgerExpanded] = useState(false)
  const [topupDollars, setTopupDollars] = useState(null)

  const topupRef = useRef(null)
  const firstAmountRef = useRef(null)
  const barRefs = useRef(new Map())
  const chartScrollRef = useRef(null)

  const periodInfo =
    PERIODS.find((item) => item.key === period) || PERIODS[PERIODS.length - 1]
  const visibleDays = DAILY.slice(-periodInfo.count)
  const periodTotal = sum(visibleDays, (day) => day.value)
  const periodPeak = peakOf(visibleDays)
  const dailyAverage = Math.round(periodTotal / visibleDays.length)
  const periodMax = Math.max(...visibleDays.map((day) => day.value))
  const axisMax = Math.max(2_000, Math.ceil(periodMax / 2_000) * 2_000)
  const ticks = axisTickIndices(visibleDays.length)

  const selectedDay =
    visibleDays.find((day) => day.date === selectedDate) || periodPeak
  const selectedIndex = visibleDays.findIndex((day) => day.date === selectedDay.date)
  const sharePct =
    periodTotal > 0 ? Math.round((selectedDay.value / periodTotal) * 100) : 0

  const periodStart = formatDate(visibleDays[0].date, lang, true)
  const periodEnd = formatDate(visibleDays[visibleDays.length - 1].date, lang, true)
  const peakDateShort = formatDate(periodPeak.date, lang)

  let readingNote = fill(t.readingAvgNote, { avg: fmt(dailyAverage) })
  if (selectedDay.value === 0) readingNote = t.readingZero
  else if (selectedDay.date === periodPeak.date) readingNote = t.readingPeakNote

  const planUsedPct = Math.round((PLAN_USED / PLAN.allocated) * 100)
  const planLeftPct = 100 - planUsedPct
  const planFill = Math.min(100, (PLAN_USED / PLAN.allocated) * 100)
  const paygUsedPct = Math.round((LEDGER.paygConsumed / LEDGER.paygPurchased) * 100)
  const paygLeftPct = 100 - paygUsedPct
  const paygFill = Math.min(100, (LEDGER.paygConsumed / LEDGER.paygPurchased) * 100)

  const pacedWindows = [
    {
      key: 'weekly',
      label: t.weeklyWindowLabel,
      used: PACING.weekly.used,
      cap: PACING.weekly.cap,
      usedNote: fill(t.pacingUsedWeekly, { used: fmt(PACING.weekly.used) }),
    },
    {
      key: 'session',
      label: t.sessionWindowLabel,
      used: PACING.session.used,
      cap: PACING.session.cap,
      usedNote: fill(t.pacingUsedSession, { used: fmt(PACING.session.used) }),
    },
  ]

  const filteredRows =
    poolFilter === 'all'
      ? LEDGER.allRows
      : LEDGER.allRows.filter((row) => row.pool === poolFilter)
  const visibleRows = ledgerExpanded ? filteredRows : filteredRows.slice(0, LEDGER_PAGE)
  const hiddenCount = filteredRows.length - visibleRows.length

  const topupCredits = topupDollars ? topupDollars * TOPUP_RATE : 0
  const paygAfter = PAYG_BALANCE + topupCredits
  const totalAfter = PLAN_REMAINING + paygAfter

  const changePeriod = (key) => {
    if (key === period) return
    const info = PERIODS.find((item) => item.key === key)
    if (!info) return
    const nextVisible = DAILY.slice(-info.count)
    setPeriod(key)
    setSelectedDate(peakOf(nextVisible).date)
  }

  const revealBar = (node) => {
    const scroller = chartScrollRef.current
    if (!node || !scroller) return
    const view = scroller.getBoundingClientRect()
    const box = node.getBoundingClientRect()
    const edge = 6
    let delta = 0
    if (box.left < view.left + edge) delta = box.left - view.left - edge
    else if (box.right > view.right - edge) delta = box.right - view.right + edge
    if (delta) scroller.scrollLeft += delta
  }

  const stepDay = (delta) => {
    const nextIndex = selectedIndex + delta
    if (nextIndex < 0 || nextIndex >= visibleDays.length) return
    const nextDay = visibleDays[nextIndex]
    setSelectedDate(nextDay.date)
    revealBar(barRefs.current.get(nextDay.date))
  }

  const handleBarKeyDown = (event, index) => {
    let nextIndex = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = Math.min(visibleDays.length - 1, index + 1)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = Math.max(0, index - 1)
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = visibleDays.length - 1
    }
    if (nextIndex == null) return
    event.preventDefault()
    const nextDay = visibleDays[nextIndex]
    setSelectedDate(nextDay.date)
    const node = barRefs.current.get(nextDay.date)
    if (node) {
      node.focus({ preventScroll: true })
      revealBar(node)
    }
  }

  const changeFilter = (key) => {
    if (key === poolFilter) return
    setPoolFilter(key)
    setLedgerExpanded(false)
  }

  const goPlans = () => {
    if (typeof onView === 'function') onView('plans')
  }

  const jumpToTopup = () => {
    const section = topupRef.current
    if (section) {
      section.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      })
    }
    if (firstAmountRef.current) firstAmountRef.current.focus({ preventScroll: true })
  }

  const clearTopup = () => {
    setTopupDollars(null)
    if (firstAmountRef.current) firstAmountRef.current.focus()
  }

  const ledgerFilters = [
    { key: 'all', label: t.filterAll },
    { key: 'plan', label: t.filterPlan },
    { key: 'payg', label: t.filterPayg },
  ]

  return (
    <div className="dc-shell" data-dc-theme={theme} data-dc-lang={lang}>
      <header className="dc-hero">
        <p className="di-kicker">{t.kicker}</p>
        <h1 className="di-title">{t.title}</h1>
        <p className="di-lead">{t.lead}</p>
        <div className="dc-actions">
          <button type="button" className="di-button" onClick={goPlans}>
            {t.viewPlans}
          </button>
          <button type="button" className="di-secondary" onClick={jumpToTopup}>
            {t.previewTopUp}
          </button>
        </div>
      </header>

      <section className="dc-sheet" aria-labelledby="dc-balance-title">
        <div className="dc-sheet-grid">
          <div className="dc-balance">
            <h2 id="dc-balance-title" className="dc-h2">
              {t.balanceTitle}
            </h2>
            <p className="dc-avail-label">{t.available}</p>
            <p className="dc-avail-row">
              <span className="dc-avail-num">{fmt(TOTAL_AVAILABLE)}</span>
              <span className="dc-avail-unit">{t.creditsUnit}</span>
            </p>
            <p className="dc-avail-note">{t.totalNote}</p>

            <div className="dc-pool">
              <div className="dc-pool-head">
                <h3 className="dc-pool-name">
                  <span className="dc-swatch dc-swatch--plan" aria-hidden="true" />
                  {t.planCredits}
                </h3>
                <p className="dc-pool-figure">
                  <span className="dc-num">{fmt(PLAN_REMAINING)}</span>
                  <span className="dc-pool-unit">
                    {fill(t.planRemainingLabel, { allocated: fmt(PLAN.allocated) })}
                  </span>
                </p>
              </div>
              <div
                className="dc-meter"
                role="img"
                aria-label={fill(t.planMeterAria, {
                  used: fmt(PLAN_USED),
                  allocated: fmt(PLAN.allocated),
                  pct: planUsedPct,
                  remaining: fmt(PLAN_REMAINING),
                  remainingPct: planLeftPct,
                })}
              >
                <span className="dc-meter-fill" style={{ width: `${planFill}%` }} />
              </div>
              <div className="dc-meter-legend">
                <span>
                  <span className="dc-num">{fmt(PLAN_USED)}</span> {t.planUsed} ·{' '}
                  {planUsedPct}%
                </span>
                <span>
                  <span className="dc-num">{fmt(PLAN_REMAINING)}</span> {t.planRemaining} ·{' '}
                  {planLeftPct}%
                </span>
              </div>
              <p className="dc-pool-note">{t.planResetNote}</p>
            </div>

            <div className="dc-pool">
              <div className="dc-pool-head">
                <h3 className="dc-pool-name">
                  <span className="dc-swatch dc-swatch--payg" aria-hidden="true" />
                  {t.payg}
                </h3>
                <p className="dc-pool-figure">
                  <span className="dc-num">{fmt(PAYG_BALANCE)}</span>
                  <span className="dc-pool-unit">{t.paygBalanceLabel}</span>
                </p>
              </div>
              <div
                className="dc-meter dc-meter--thin"
                role="img"
                aria-label={fill(t.paygMeterAria, {
                  used: fmt(LEDGER.paygConsumed),
                  purchased: fmt(LEDGER.paygPurchased),
                  pct: paygUsedPct,
                  balance: fmt(PAYG_BALANCE),
                  leftPct: paygLeftPct,
                })}
              >
                <span className="dc-meter-fill" style={{ width: `${paygFill}%` }} />
              </div>
              <div className="dc-meter-legend">
                <span>
                  <span className="dc-num">{fmt(LEDGER.paygConsumed)}</span>{' '}
                  {t.paygUsedLifetime} · {paygUsedPct}%
                </span>
                <span>
                  <span className="dc-num">{fmt(PAYG_BALANCE)}</span>{' '}
                  {t.paygLeftLifetime} · {paygLeftPct}%
                </span>
              </div>
              <p className="dc-pool-note">
                {fill(t.paygNote, {
                  purchased: fmt(LEDGER.paygPurchased),
                  used: fmt(LEDGER.paygConsumed),
                })}
              </p>
            </div>
          </div>

          <dl className="dc-facts">
            <div className="dc-fact">
              <dt>{t.cycleLabel}</dt>
              <dd>
                {fill(t.cycleValue, {
                  day: PLAN.dayOfCycle,
                  total: PLAN.cycleDays,
                })}
              </dd>
            </div>
            <div className="dc-fact">
              <dt>{t.planLabel}</dt>
              <dd>
                {fill(t.planValue, { credits: fmt(PLAN.allocated) })}{' '}
                <button type="button" className="dc-textlink" onClick={goPlans}>
                  {t.changePlanLink}
                </button>
              </dd>
            </div>
            <div className="dc-fact">
              <dt>{t.orderTitle}</dt>
              <dd>
                <ol className="dc-order">
                  {t.order.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
                <p className="dc-fact-note">{t.orderNote}</p>
              </dd>
            </div>
          </dl>
        </div>

        <div className="dc-pacing">
          <div className="dc-pacing-head">
            <h3 className="dc-h3">{t.pacingLabel}</h3>
            <p className="dc-pacing-state">{t.pacingValue}</p>
          </div>
          <div className="dc-pacing-grid">
            {pacedWindows.map((window) => {
              const usedPct = Math.round((window.used / window.cap) * 100)
              const left = Math.max(0, window.cap - window.used)
              return (
                <div className="dc-window" key={window.key}>
                  <div className="dc-window-head">
                    <span className="dc-window-label">{window.label}</span>
                    <span className="dc-window-left dc-num">
                      {fill(t.pacingLeft, { left: fmt(left), cap: fmt(window.cap) })}
                    </span>
                  </div>
                  <div
                    className="dc-meter"
                    role="img"
                    aria-label={fill(t.pacingMeterAria, {
                      label: window.label,
                      used: fmt(window.used),
                      cap: fmt(window.cap),
                      left: fmt(left),
                    })}
                  >
                    <span
                      className="dc-meter-fill"
                      style={{ width: `${Math.min(100, usedPct)}%` }}
                    />
                  </div>
                  <p className="dc-window-used">{window.usedNote}</p>
                </div>
              )
            })}
          </div>
          <p className="dc-pacing-note">{t.pacingNote}</p>
          <p className="dc-pacing-note">{t.pacingReadOnly}</p>
          <details className="dc-details">
            <summary>{t.pacingDetailsSummary}</summary>
            <p>{t.pacingDetailsText}</p>
          </details>
        </div>
      </section>

      <section className="dc-spend" aria-labelledby="dc-spend-title">
        <div className="dc-section-head">
          <div className="dc-section-main">
            <h2 id="dc-spend-title" className="dc-h2">
              {t.spendingTitle}
            </h2>
            <p className="dc-section-lead">{t.spendingLead}</p>
          </div>
          <div className="dc-seg" role="group" aria-label={t.periodGroupLabel}>
            {PERIODS.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={period === item.key}
                onClick={() => changePeriod(item.key)}
              >
                {t.periods[item.key]}
              </button>
            ))}
          </div>
        </div>

        <div className="dc-spend-grid">
          <div className="dc-spend-chart">
            <dl className="dc-stats">
              <div className="dc-stat">
                <dt>{t.summaryTotal}</dt>
                <dd>{fmt(periodTotal)}</dd>
              </div>
              <div className="dc-stat">
                <dt>{t.summaryAverage}</dt>
                <dd>{fmt(dailyAverage)}</dd>
              </div>
              <div className="dc-stat">
                <dt>{t.summaryPeak}</dt>
                <dd>
                  {fmt(periodPeak.value)}
                  <span className="dc-stat-sub">{peakDateShort}</span>
                </dd>
              </div>
            </dl>

            <figure className="dc-chart">
              <figcaption className="di-sr">
                {fill(t.chartCaption, {
                  start: periodStart,
                  end: periodEnd,
                  total: fmt(periodTotal),
                  peakDate: formatDate(periodPeak.date, lang, true),
                  peak: fmt(periodPeak.value),
                })}
              </figcaption>
              <div className="dc-chart-plot">
                <div className="dc-chart-y" aria-hidden="true">
                  <span className="dc-y-top">{fmt(axisMax)}</span>
                  <span className="dc-y-mid">{fmt(axisMax / 2)}</span>
                  <span className="dc-y-bot">0</span>
                </div>
                <div
                  className="dc-chart-scroll"
                  ref={chartScrollRef}
                  role="group"
                  aria-label={t.chartGroupLabel}
                  tabIndex={0}
                >
                  <div
                    className="dc-chart-body"
                    style={{ '--dc-bar-count': visibleDays.length }}
                  >
                    <div className="dc-chart-canvas">
                      <div className="dc-chart-grid" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </div>
                      <div className="dc-bars">
                        {visibleDays.map((day, index) => {
                          const isSelected = day.date === selectedDay.date
                          return (
                            <button
                              key={day.date}
                              type="button"
                              ref={(node) => {
                                if (node) barRefs.current.set(day.date, node)
                                else barRefs.current.delete(day.date)
                              }}
                              className={`dc-bar${isSelected ? ' is-selected' : ''}${
                                day.value === 0 ? ' is-zero' : ''
                              }`}
                              aria-pressed={isSelected}
                              aria-label={fill(t.barAria, {
                                date: formatDate(day.date, lang, true),
                                credits: fmt(day.value),
                              })}
                              tabIndex={isSelected ? 0 : -1}
                              onClick={() => setSelectedDate(day.date)}
                              onKeyDown={(event) => handleBarKeyDown(event, index)}
                            >
                              <span
                                className="dc-bar-fill"
                                style={{ height: `${(day.value / axisMax) * 100}%` }}
                              />
                            </button>
                          )
                        })}
                      </div>
                    </div>
                    <div className="dc-chart-x" aria-hidden="true">
                      {ticks.map((index) => {
                        const isFirst = index === 0
                        const isLast = index === visibleDays.length - 1
                        return (
                          <span
                            key={index}
                            className={`dc-x-tick${isFirst ? ' is-first' : ''}${
                              isLast ? ' is-last' : ''
                            }${!isFirst && !isLast ? ' is-mid' : ''}`}
                            style={{ left: `${(index / (visibleDays.length - 1)) * 100}%` }}
                          >
                            {formatDate(visibleDays[index].date, lang)}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </figure>
          </div>

          <aside className="dc-reading">
            <div className="dc-reading-live" aria-live="polite" aria-atomic="true">
              <p className="dc-reading-label">{t.readingLabel}</p>
              <p className="dc-reading-date">{formatDate(selectedDay.date, lang, true)}</p>
              <p className="dc-reading-amount">
                <span className="dc-num">{fmt(selectedDay.value)}</span>
                <span className="dc-reading-unit">{t.creditsUnit}</span>
              </p>
              <dl className="dc-reading-facts">
                <div>
                  <dt>{t.readingShare}</dt>
                  <dd className="dc-num">{sharePct}%</dd>
                </div>
                <div>
                  <dt>{t.readingSource}</dt>
                  <dd>{selectedDay.value > 0 ? t.readingSourceValue : t.none}</dd>
                </div>
              </dl>
              <p className="dc-reading-note">{readingNote}</p>
            </div>
            <div className="dc-reading-nav">
              <button
                type="button"
                className="dc-step"
                onClick={() => stepDay(-1)}
                disabled={selectedIndex <= 0}
                aria-label={t.prevDay}
              >
                <span aria-hidden="true">←</span>
              </button>
              <button
                type="button"
                className="dc-step"
                onClick={() => stepDay(1)}
                disabled={selectedIndex >= visibleDays.length - 1}
                aria-label={t.nextDay}
              >
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </aside>
        </div>

        <div className="dc-daily">
          <table className="dc-table dc-spend-table">
            <caption className="di-sr">
              {fill(t.tableCaption, { start: periodStart, end: periodEnd })}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t.thDate}</th>
                <th scope="col" className="dc-ta-r">
                  {t.thCredits}
                </th>
                <th scope="col" className="dc-ta-r">
                  {t.thShare}
                </th>
                <th scope="col">{t.thSource}</th>
              </tr>
            </thead>
            <tbody>
              {visibleDays.map((day) => {
                const share =
                  periodTotal > 0 ? Math.round((day.value / periodTotal) * 100) : 0
                return (
                  <tr key={day.date} className={day.date === selectedDay.date ? 'is-selected' : ''}>
                    <td>{formatDate(day.date, lang)}</td>
                    <td className="dc-ta-r dc-num dc-strong">{fmt(day.value)}</td>
                    <td className="dc-ta-r dc-num">{share}%</td>
                    <td>{day.value > 0 ? t.planShort : t.none}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="dc-activity-grid">
        <section className="dc-activity-col" aria-labelledby="dc-activity-title">
          <div className="dc-section-main">
            <h2 id="dc-activity-title" className="dc-h2">
              {t.activityTitle}
            </h2>
            <p className="dc-section-lead">{t.activityLead}</p>
          </div>

          <div className="dc-seg dc-filters" role="group" aria-label={t.filterGroupLabel}>
            {ledgerFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                aria-pressed={poolFilter === filter.key}
                onClick={() => changeFilter(filter.key)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <p className="dc-ledger-status" role="status">
            {fill(t.showing, {
              shown: visibleRows.length,
              total: filteredRows.length,
            })}
          </p>

          <table className="dc-table dc-ledger">
            <caption className="di-sr">{t.activityTitle}</caption>
            <thead>
              <tr>
                <th scope="col">{t.thDate}</th>
                <th scope="col">{t.thActivity}</th>
                <th scope="col">{t.thPool}</th>
                <th scope="col" className="dc-ta-r">
                  {t.thChange}
                </th>
                <th scope="col" className="dc-ta-r">
                  {t.thBalance}
                </th>
              </tr>
            </thead>
            <tbody id="dc-ledger-body">
              {visibleRows.map((row) => {
                let label = t.actUsed
                let sub = null
                if (row.type === 'renewed') {
                  label = t.actRenewed
                  sub = t.actRenewedSub
                } else if (row.type === 'purchased') {
                  label = t.actPurchased
                  sub = fill(t.actPurchasedSub, {
                    amount: formatUsd(row.amountCents),
                    method: row.method,
                  })
                }
                const positive = row.credits > 0
                return (
                  <tr key={row.key}>
                    <td className="dc-col-date">
                      {formatDate(row.date, lang, true)}
                    </td>
                    <td className="dc-col-activity">
                      <span className="dc-activity-label">{label}</span>
                      {sub ? <span className="dc-activity-sub">{sub}</span> : null}
                    </td>
                    <td className="dc-col-pool" data-label={t.thPool}>
                      {row.pool === 'plan' ? t.planShort : t.paygShort}
                    </td>
                    <td
                      className={`dc-col-change dc-ta-r dc-num${positive ? ' dc-add' : ''}`}
                      data-label={t.thChange}
                    >
                      {positive ? '+' : '−'}
                      {fmt(Math.abs(row.credits))}
                    </td>
                    <td
                      className="dc-col-balance dc-ta-r dc-num"
                      data-label={t.thBalance}
                    >
                      {fmt(row.balanceAfter)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {filteredRows.length > LEDGER_PAGE ? (
            <button
              type="button"
              className="dc-more"
              aria-expanded={ledgerExpanded}
              aria-controls="dc-ledger-body"
              onClick={() => setLedgerExpanded((value) => !value)}
            >
              {ledgerExpanded
                ? t.showFewer
                : fill(t.showOlder, { more: filteredRows.length - LEDGER_PAGE })}
            </button>
          ) : null}
        </section>

        <aside
          className="dc-topup"
          id="dc-topup"
          ref={topupRef}
          aria-labelledby="dc-topup-title"
        >
          <h2 id="dc-topup-title" className="dc-h3">
            {t.topupTitle}
          </h2>
          <p className="dc-topup-lead">{t.topupLead}</p>
          <p className="dc-topup-notice">{t.topupNotice}</p>

          <div className="dc-amounts" role="group" aria-label={t.amountGroupLabel}>
            {TOPUP_PRESETS.map((dollars, index) => {
              const credits = dollars * TOPUP_RATE
              const pressed = topupDollars === dollars
              return (
                <button
                  key={dollars}
                  type="button"
                  ref={index === 0 ? firstAmountRef : undefined}
                  className="dc-amount"
                  aria-pressed={pressed}
                  aria-label={fill(t.amountAria, {
                    dollars,
                    credits: fmt(credits),
                  })}
                  onClick={() => setTopupDollars(dollars)}
                >
                  <span className="dc-amount-usd">${dollars}</span>
                  <span className="dc-amount-cr">
                    +{fmt(credits)} {t.creditsUnit}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="dc-quote" aria-live="polite" aria-atomic="true">
            {topupDollars ? (
              <>
                <div className="dc-quote-row">
                  <span>{t.addedCredits}</span>
                  <span className="dc-num">+{fmt(topupCredits)}</span>
                </div>
                <div className="dc-quote-row dc-quote-row--main">
                  <span>{t.paygAfter}</span>
                  <span className="dc-quote-after">
                    <strong>{fmt(paygAfter)}</strong>
                    <small className="dc-quote-was">
                      {t.was} <span className="dc-num">{fmt(PAYG_BALANCE)}</span>
                    </small>
                  </span>
                </div>
                <div className="dc-quote-row">
                  <span>{t.totalAfter}</span>
                  <span className="dc-quote-after">
                    <strong>{fmt(totalAfter)}</strong>
                    <small className="dc-quote-was">
                      {t.was} <span className="dc-num">{fmt(TOTAL_AVAILABLE)}</span>
                    </small>
                  </span>
                </div>
                <div className="dc-quote-actions">
                  <button type="button" className="di-secondary" onClick={clearTopup}>
                    {t.cancelPreview}
                  </button>
                </div>
              </>
            ) : (
              <p className="dc-quote-empty">{t.choosePrompt}</p>
            )}
          </div>

          <p className="dc-topup-rate">
            {fill(t.rateNote, { rate: fmt(TOPUP_RATE) })}
          </p>
          <p className="dc-topup-rate">{t.topupReadOnlyNote}</p>
        </aside>
      </div>

      <footer className="dc-notes">
        <ul className="dc-notes-list">
          <li>{t.footnoteOrder}</li>
          <li>{t.footnotePlan}</li>
          <li>{t.footnotePayg}</li>
        </ul>
        <p className="dc-disclaimer">{t.footerNote}</p>
      </footer>
    </div>
  )
}
