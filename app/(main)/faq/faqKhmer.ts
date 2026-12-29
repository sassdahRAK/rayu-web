import { CLI_INSTALL_OPTIONS } from '@/lib/cliInstallers'
import { DESKTOP_INSTALL_OPTIONS } from '@/lib/desktopInstallers'
import { PRODUCTS } from '@/lib/installProducts'
import {
  hasPaidBillingOption,
  isAddonPlan,
  isContactSalesPlan,
  resolvePlanBillingOption,
  type Plan,
} from '@/lib/plans'
import type { PublicFacts } from '@/lib/publicFacts'
import { dollars, list, modelFamilies, type FaqEntry } from '@/lib/faq'
import { LINKS } from '@/lib/site'

/**
 * Khmer edition of the /faq answers. Built from the same live facts and
 * installers as `faqEntries` in lib/faq.ts so prices, model counts, commands
 * and links never drift; only the wording is translated.
 */

const number = (value: number) => value.toLocaleString('en-US')

function monthlyCreditsKm(plan: Plan): string | null {
  const credits = plan.limits?.creditsPerPeriod
  return typeof credits === 'number' && credits > 0
    ? `${number(credits)} ឥណទានក្នុងមួយខែ`
    : null
}

const forOnePerson = (plan: Plan) => !plan.isTeamPlan && !isAddonPlan(plan) && !isContactSalesPlan(plan)
const forTeams = (plan: Plan) => plan.isTeamPlan && !isContactSalesPlan(plan)
const prices = (plans: Plan[]) =>
  list(
    plans.map((plan) => dollars(resolvePlanBillingOption(plan, 'monthly').option.priceCents)),
    'ឬ',
  )

function priceAnswerKm({ plans, payg }: PublicFacts): string[] {
  const more = '[កញ្ចប់តម្លៃ](/plans) បង្ហាញតម្លៃបច្ចុប្បន្ន រួមទាំងសម្រាប់ 3, 6 និង 12 ខែ។'
  if (!plans) {
    return [
      'មានកញ្ចប់ឥតគិតថ្លៃ ហើយមានកញ្ចប់បង់ប្រាក់សម្រាប់មនុស្សម្នាក់ និងសម្រាប់ក្រុម។',
      more,
    ]
  }
  const free = plans.find((plan) => forOnePerson(plan) && !hasPaidBillingOption(plan))
  const paid = plans.filter((plan) => forOnePerson(plan) && hasPaidBillingOption(plan))
  const teams = plans.filter((plan) => forTeams(plan) && hasPaidBillingOption(plan))
  const freeCredits = free && monthlyCreditsKm(free)
  const first = [
    free && `មានកញ្ចប់ឥតគិតថ្លៃ${freeCredits ? ` ដែលរួមមាន ${freeCredits}` : ''}។`,
    paid.length > 0 && `កញ្ចប់សម្រាប់មនុស្សម្នាក់មានតម្លៃ ${prices(paid)} ក្នុងមួយខែ។`,
    teams.length > 0 &&
      `កញ្ចប់ក្រុមមានតម្លៃ ${prices(teams)} ក្នុងមួយខែ ហើយក្រុមទាំងមូលចែករំលែកឥណទានជាមួយគ្នា។`,
  ]
  const credits = [
    'ម៉ូដែលនីមួយៗប្រើឥណទានតាមអត្រារបស់ខ្លួន សូមមើល [ម៉ូដែល](/models)។',
    payg &&
      `អ្នកក៏អាចទិញឥណទានដោយគ្មានកញ្ចប់ ចាប់ពី ${dollars(payg.minTopupCents)}៖ មួយដុល្លារស្មើនឹង ${number(payg.creditsPerDollar)} ឥណទាន ហើយឥណទានមិនផុតកំណត់ទេ។`,
  ]
  return [first.filter(Boolean).join(' '), credits.filter(Boolean).join(' '), more]
}

function modelsAnswerKm({ models }: PublicFacts): string[] {
  const choose =
    'អ្នកជ្រើសរើសម៉ូដែលមួយសម្រាប់ការងារសំខាន់ដោយ `/model` និងម៉ូដែលផ្សេងទៀតសម្រាប់ subagent ដោយ `/agents`។ បញ្ជីនេះផ្លាស់ប្តូរញឹកញាប់ ហើយម៉ូដែលថ្មីដំណើរការដោយមិនចាំបាច់ធ្វើបច្ចុប្បន្នភាព RayuCode។'
  if (!models) {
    return [
      'ម៉ូដែលពីអ្នកបង្កើតជាច្រើន លើសមតុល្យឥណទានតែមួយ។ [ម៉ូដែល](/models) រាយពួកវាជាមួយអត្រា។',
      choose,
    ]
  }
  const window = Math.max(...models.map((model) => model.maxInputTokens ?? model.contextWindow ?? 0))
  const size = window >= 1_000_000 ? `${number(window / 1_000_000)} លាន` : number(window)
  const largest = window > 0 ? ` ម៉ូដែលធំបំផុតអាចអានបាន ${size} ថូខឹនក្នុងពេលតែមួយ។` : ''
  return [
    `ថ្ងៃនេះមានម៉ូដែលចំនួន ${models.length} ក្នុងនោះរួមមាន ${list(modelFamilies(models), 'និង')}។${largest} [ម៉ូដែល](/models) រាយពួកវាទាំងអស់ជាមួយអត្រា។`,
    choose,
  ]
}

function hasApiKeys(plan: Plan): boolean {
  const features = plan.limits?.features as Record<string, { enabled?: unknown } | undefined> | undefined
  return features?.api_access?.enabled === true
}

function plansWithApiKeysKm(plans: Plan[] | null): string {
  const paid = (plans ?? []).filter((plan) => hasPaidBillingOption(plan) && !isAddonPlan(plan))
  if (paid.length === 0) return 'សូមមើល [កញ្ចប់](/plans) សម្រាប់កញ្ចប់ដែលមានកូនសោ API។'
  if (paid.every(hasApiKeys)) return 'កូនសោ API គឺជាផ្នែកមួយនៃគ្រប់កញ្ចប់បង់ប្រាក់។'
  const names = paid.filter(hasApiKeys).map((plan) => plan.name)
  return names.length > 0
    ? `កូនសោ API គឺជាផ្នែកមួយនៃ ${list(names, 'និង')}។`
    : 'សូមមើល [កញ្ចប់](/plans) សម្រាប់កញ្ចប់ដែលមានកូនសោ API។'
}

export function faqEntriesKm(facts: PublicFacts): FaqEntry[] {
  const lowest = (facts.plans ?? [])
    .filter((plan) => forOnePerson(plan) && hasPaidBillingOption(plan))
    .map((plan) => resolvePlanBillingOption(plan, 'monthly').option.priceCents)
    .sort((a, b) => a - b)[0]
  const makers = facts.models ? modelFamilies(facts.models).slice(0, 5) : []
  return [
    {
      id: 'what-is-rayucode',
      question: 'តើ RayuCode ជាអ្វី?',
      answer: [
        'RayuCode គឺជាភ្នាក់ងារសរសេរកូដ AI សម្រាប់ terminal កម្មវិធី desktop និង VS Code របស់អ្នក។ វាអានគម្រោងរបស់អ្នក កែសម្រួលឯកសារ និងដំណើរការពាក្យបញ្ជា ហើយអ្នកជ្រើសរើសម៉ូដែល AI សម្រាប់ការងារនីមួយៗលើសមតុល្យឥណទានតែមួយ។',
        'មនុស្សមួយចំនួនក៏សរសេរ Rayu Code ឬគ្រាន់តែ Rayu ដែរ។ ពាក្យបញ្ជាក្នុង terminal គឺ `rayu`។ RayuCode ផលិតនៅកម្ពុជា។ ស្ថាបនិកគឺ Choeng Rayu។',
      ],
    },
    {
      id: 'price',
      question: 'តើ RayuCode មានតម្លៃប៉ុន្មាន?',
      answer: priceAnswerKm(facts),
    },
    {
      id: 'models',
      question: 'តើខ្ញុំអាចប្រើម៉ូដែល AI អ្វីខ្លះ?',
      answer: modelsAnswerKm(facts),
    },
    {
      id: 'platforms',
      question: 'តើវាដំណើរការលើកុំព្យូទ័រអ្វីខ្លះ?',
      answer: [
        'macOS ជាមួយឈីប Apple ឬ Intel និង Linux ព្រមទាំង Windows លើ x64 និង ARM64។ ផ្នែកបន្ថែមត្រូវការ VS Code 1.106 ឬថ្មីជាងនេះ។',
        'កម្មវិធីសម្រាប់ terminal គឺជាឯកសារតែមួយ ហើយមិនត្រូវការ Node.js ទេ។',
      ],
    },
    {
      id: 'install',
      question: 'តើខ្ញុំដំឡើង និងធ្វើបច្ចុប្បន្នភាព RayuCode ដូចម្តេច?',
      answer: [
        'ដំណើរការពាក្យបញ្ជាមួយក្នុងចំណោមនេះ។ បន្ទាប់មកវាយ `rayu` ក្នុងថតគម្រោងរបស់អ្នក ហើយចូលគណនី។',
        '`rayu update` ទាញយកកំណែថ្មីបំផុត។ RayuCode ក៏ពិនិត្យរកការធ្វើបច្ចុប្បន្នភាពដោយខ្លួនឯងដែរ។ [ដំឡើង](/download) មានវិធីផ្សេងទៀត ហើយ [ឯកសារ](/docs/01-installation) មានព័ត៌មានលម្អិត។',
      ],
      commands: [
        { label: 'Terminal, macOS និង Linux', command: CLI_INSTALL_OPTIONS.v3.macos.cmd },
        { label: 'Terminal, Windows PowerShell', command: CLI_INSTALL_OPTIONS.v3.windows.cmd },
        { label: 'កម្មវិធី Desktop, macOS និង Linux', command: DESKTOP_INSTALL_OPTIONS.macos.cmd },
        { label: 'កម្មវិធី Desktop, Windows PowerShell', command: DESKTOP_INSTALL_OPTIONS.windows.cmd },
        { label: 'ផ្នែកបន្ថែម VS Code', command: PRODUCTS.vscode.installCommand },
      ],
    },
    {
      id: 'own-keys',
      question: 'តើខ្ញុំអាចប្រើកូនសោ API ផ្ទាល់ខ្លួនពី OpenAI, Anthropic ឬក្រុមហ៊ុនផ្សេងទៀតបានទេ?',
      answer: [
        'ទេ។ កម្មវិធីដែលអ្នកទាញយកដំណើរការជាមួយម៉ូដែលដែល Rayu បង្ហោះ។ អ្នកចូលដោយគណនី Rayu ឬកូនសោ API របស់ Rayu ហើយអ្នកមិនត្រូវការកូនសោពីក្រុមហ៊ុនផ្សេងទេ។',
      ],
    },
    {
      id: 'khmer',
      question: 'តើ RayuCode គាំទ្រភាសាខ្មែរទេ?',
      answer: [
        'បាទ/ចាស។ អ្នកអាចសរសេរ និងអានភាសាខ្មែរក្នុងការសន្ទនា។ terminal ភាគច្រើនគូរអក្សរខ្មែរត្រួតលើគ្នា ដូច្នេះ RayuCode នាំមកនូវពុម្ពអក្សរខ្មែរផ្ទាល់ខ្លួន ហើយភ្ជាប់អក្សរដោយខ្លួនឯង។ `/config-font` ប្តូរពុម្ពអក្សរទាំងនោះ។',
        'ម៉ឺនុយជាភាសាអង់គ្លេស។ នៅលើ Windows ពុម្ពអក្សរត្រូវការ Windows Terminal 1.21 ឬថ្មីជាងនេះ។',
      ],
    },
    {
      id: 'pay-from-cambodia',
      question: 'តើខ្ញុំអាចបង់ប្រាក់ដូចម្តេច រួមទាំងពីកម្ពុជា?',
      answer: [
        'ដោយ KHQR៖ ពេលទូទាត់បង្ហាញកូដ QR ហើយអ្នកស្កេនវាដោយកម្មវិធីធនាគាររបស់អ្នក។ អ្នកក៏អាចបង់ដោយ Visa ឬ Mastercard បានដែរ។',
        'កញ្ចប់ដែលអ្នកបង់ដោយ KHQR មិនបន្តដោយខ្លួនឯងទេ ដូច្នេះគ្មានការគិតប្រាក់នៅពេលក្រោយ។ សូមមើល [លក្ខខណ្ឌទូទាត់](/terms)។',
      ],
    },
    {
      id: 'compared-with-others',
      question: 'តើ RayuCode ខុសពី Claude Code, Codex CLI និង OpenCode ដូចម្តេច?',
      answer: [
        'ពួកវាទាំងអស់គឺជាភ្នាក់ងារសរសេរកូដដែលធ្វើការក្នុងគម្រោងរបស់អ្នក។ Claude Code ផលិតដោយ Anthropic, Codex CLI ដោយ OpenAI ហើយ OpenCode គឺជាភ្នាក់ងារប្រភពបើកចំហដែលអ្នកភ្ជាប់ទៅអ្នកផ្តល់សេវាម៉ូដែល។',
        `RayuCode ដាក់ម៉ូដែលពីអ្នកបង្កើតជាច្រើន${makers.length > 1 ? ` ដូចជា ${list(makers, 'និង')}` : ''} លើសមតុល្យឥណទានតែមួយ${lowest ? ` ចាប់ពី ${dollars(lowest)} ក្នុងមួយខែ` : ''}។ អ្នកអាចបង់ដោយ KHQR ហើយភាសាខ្មែរដំណើរការក្នុង terminal។ ប្រសិនបើអ្នកចង់បានតែម៉ូដែលពីអ្នកបង្កើតម្នាក់ ឧបករណ៍របស់អ្នកបង្កើតនោះអាចជាជម្រើសដែលសាមញ្ញជាង។`,
        'នេះគឺជារបៀបដែលពួកគេពិពណ៌នាខ្លួនឯងក្នុងខែធ្នូ 2026។',
      ],
    },
    {
      id: 'features',
      question: 'តើ RayuCode អាចធ្វើអ្វីផ្សេងទៀត?',
      answer: [
        'វាអាច [រៀបចំផែនការជាមុន](/docs/23-permissions-and-plan-mode) ហើយសួរមុនពេលផ្លាស់ប្តូរអ្វីមួយ អនុញ្ញាតឱ្យ [subagent ជាច្រើន](/docs/28-subagents-and-orchestrator) ធ្វើការក្នុងពេលតែមួយ និងប្រើ [ម៉ាស៊ីនមេ MCP](/docs/27-mcp), [skills](/docs/26-skills-and-plugins) និង [hooks](/docs/29-hooks)។',
        'វាក៏ដំណើរការ [ក្នុងស្គ្រីប និង CI](/docs/30-headless-and-ci) ជាមួយ `rayu run` ដែរ ហើយអ្នកអាចគ្រប់គ្រងវា [ពី Telegram](/docs/16-telegram)។',
      ],
    },
    {
      id: 'api',
      question: 'តើកម្មវិធីផ្ទាល់ខ្លួនរបស់ខ្ញុំអាចប្រើម៉ូដែលបានទេ?',
      answer: [
        `បាន ដោយប្រើ [កូនសោ API របស់ Rayu](/docs/15-api-keys)។ អាសយដ្ឋានគឺ ${LINKS.gateway} ហើយវានិយាយទម្រង់ OpenAI និង Anthropic។ ${plansWithApiKeysKm(facts.plans)}`,
      ],
    },
    {
      id: 'open-source',
      question: 'តើ RayuCode ជាប្រភពបើកចំហឬ?',
      answer: [
        `កម្មវិធីគឺជាប្រភពបើកចំហ ក្រោមអាជ្ញាបណ្ណ MIT៖ [កម្មវិធី terminal និងគ្រឿងចក្ររបស់វា](${LINKS.engineSource}) និង [កម្មវិធី desktop និងផ្នែកបន្ថែម VS Code](${LINKS.appSource})។ គ្រឿងចក្រនេះផ្អែកលើ Jcode របស់ Jeremy Huang។`,
        'គេហទំព័រ និងសេវាសម្រាប់គណនី និងម៉ូដែលមិនមែនជាសាធារណៈទេ។',
      ],
    },
    {
      id: 'privacy',
      question: 'តើកូដរបស់ខ្ញុំទៅជាយ៉ាងណា?',
      answer: [
        'RayuCode ធ្វើការនៅលើកុំព្យូទ័ររបស់អ្នក។ អ្វីដែលម៉ូដែលត្រូវការដើម្បីឆ្លើយអ្នក ត្រូវបានផ្ញើទៅម៉ូដែលនោះ តាមរយៈសេវាម៉ូដែលរបស់ Rayu។',
        'ស្ថិតិការប្រើប្រាស់មិនមានកូដ ការបញ្ជា ឬឈ្មោះឯកសារនៅក្នុងនោះទេ ហើយ `rayu telemetry disable` បិទវា។ សូមមើល [telemetry និងឯកជនភាព](/docs/09-telemetry-and-privacy)។',
      ],
    },
  ]
}
