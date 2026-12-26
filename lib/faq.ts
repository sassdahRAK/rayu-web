import { CLI_INSTALL_OPTIONS } from './cliInstallers'
import { DESKTOP_INSTALL_OPTIONS } from './desktopInstallers'
import { PRODUCTS } from './installProducts'
import { hasPaidBillingOption, isAddonPlan, isContactSalesPlan, resolvePlanBillingOption, type Plan } from './plans'
import type { PublicFacts } from './publicFacts'
import type { PublicHostedModel } from './publicModels'
import { LINKS, PRODUCT_SUMMARY, SITE_URL } from './site'

/**
 * The questions on /faq. The page, its structured data and /llms.txt all show the
 * same answers from here.
 *
 * Every answer starts with the answer itself, because that is the part that search
 * engines and AI assistants repeat. Prices, plans and models come from the live
 * facts. If those are missing, the answer points to the page that has them.
 */
export interface FaqEntry {
  /** The address on the page: `/faq#price`. Others link to it, so do not rename it. */
  id: string
  question: string
  /** Paragraphs. They can have `code` and [links](/plans) in them. */
  answer: string[]
  commands?: { label: string; command: string }[]
}

/** "A, B and C" */
export function list(items: readonly string[], last = 'and'): string {
  if (items.length < 2) return items.join('')
  return `${items.slice(0, -1).join(', ')} ${last} ${items[items.length - 1]}`
}

const number = (value: number) => value.toLocaleString('en-US')
export const dollars = (cents: number) => `$${cents % 100 === 0 ? number(cents / 100) : (cents / 100).toFixed(2)}`

export function monthlyPrice(plan: Plan): string {
  if (!hasPaidBillingOption(plan)) return 'free'
  const { option } = resolvePlanBillingOption(plan, 'monthly')
  return option.intervalMonths === 1
    ? `${dollars(option.priceCents)} a month`
    : `${dollars(option.priceCents)} for ${option.intervalMonths} months`
}

export function monthlyCredits(plan: Plan): string | null {
  const credits = plan.limits?.creditsPerPeriod
  return typeof credits === 'number' && credits > 0 ? `${number(credits)} credits a month` : null
}

const forOnePerson = (plan: Plan) => !plan.isTeamPlan && !isAddonPlan(plan) && !isContactSalesPlan(plan)
const forTeams = (plan: Plan) => plan.isTeamPlan && !isContactSalesPlan(plan)
const prices = (plans: Plan[]) =>
  list(plans.map((plan) => dollars(resolvePlanBillingOption(plan, 'monthly').option.priceCents)), 'or')

function priceAnswer({ plans, payg }: PublicFacts): string[] {
  const more = "[Plans](/plans) shows today's prices, also for 3, 6 and 12 months."
  if (!plans) return ['There is a free plan, and there are paid plans for one person and for teams.', more]
  const free = plans.find((plan) => forOnePerson(plan) && !hasPaidBillingOption(plan))
  const paid = plans.filter((plan) => forOnePerson(plan) && hasPaidBillingOption(plan))
  const teams = plans.filter((plan) => forTeams(plan) && hasPaidBillingOption(plan))
  const freeCredits = free && monthlyCredits(free)
  const first = [
    free && `There is a free plan${freeCredits ? ` with ${freeCredits}` : ''}.`,
    paid.length > 0 && `Plans for one person cost ${prices(paid)} a month.`,
    teams.length > 0 && `Team plans cost ${prices(teams)} a month, and the whole team shares the credits.`,
  ]
  const credits = [
    'Every model takes credits at its own rate, see [models](/models).',
    payg &&
      `You can also buy credits without a plan, from ${dollars(payg.minTopupCents)}: one dollar is ${number(payg.creditsPerDollar)} credits, and they do not expire.`,
  ]
  return [first.filter(Boolean).join(' '), credits.filter(Boolean).join(' '), more]
}

const FAMILIES: [RegExp, string][] = [
  [/claude/i, 'Claude'],
  [/gpt/i, 'GPT'],
  [/gemini/i, 'Gemini'],
  [/grok/i, 'Grok'],
  [/deepseek/i, 'DeepSeek'],
  [/glm/i, 'GLM'],
  [/kimi/i, 'Kimi'],
  [/minimax/i, 'MiniMax'],
  [/qwen/i, 'Qwen'],
  [/mistral/i, 'Mistral'],
  [/llama/i, 'Llama'],
  [/longcat/i, 'LongCat'],
]

/** Names that people know, for the models that are really in the list today. */
export function modelFamilies(models: PublicHostedModel[]): string[] {
  return FAMILIES.filter(([pattern]) => models.some((model) => pattern.test(model.id))).map(([, name]) => name)
}

function modelsAnswer({ models }: PublicFacts): string[] {
  const choose =
    'You choose one for the main work with `/model`, and other ones for subagents with `/agents`. The list changes often, and a new model works without an update of RayuCode.'
  if (!models) return ['Models from several makers, on one credit balance. [Models](/models) lists them with their rates.', choose]
  const window = Math.max(...models.map((model) => model.maxInputTokens ?? model.contextWindow ?? 0))
  const size = window >= 1_000_000 ? `${number(window / 1_000_000)} million` : number(window)
  const largest = window > 0 ? ` The largest can read ${size} tokens at once.` : ''
  return [
    `Today ${models.length} models, among them ${list(modelFamilies(models))}.${largest} [Models](/models) lists them all with their rates.`,
    choose,
  ]
}

function hasApiKeys(plan: Plan): boolean {
  const features = plan.limits?.features as Record<string, { enabled?: unknown } | undefined> | undefined
  return features?.api_access?.enabled === true
}

/** Which plans include API keys, in as few words as the live plans allow. */
function plansWithApiKeys(plans: Plan[] | null): string {
  const paid = (plans ?? []).filter((plan) => hasPaidBillingOption(plan) && !isAddonPlan(plan))
  if (paid.length === 0) return 'See [plans](/plans) for the plans with API keys.'
  if (paid.every(hasApiKeys)) return 'API keys are part of every paid plan.'
  const names = paid.filter(hasApiKeys).map((plan) => plan.name)
  return names.length > 0 ? `API keys are part of ${list(names)}.` : 'See [plans](/plans) for the plans with API keys.'
}

export function faqEntries(facts: PublicFacts): FaqEntry[] {
  const lowest = (facts.plans ?? [])
    .filter((plan) => forOnePerson(plan) && hasPaidBillingOption(plan))
    .map((plan) => resolvePlanBillingOption(plan, 'monthly').option.priceCents)
    .sort((a, b) => a - b)[0]
  const makers = facts.models ? modelFamilies(facts.models).slice(0, 5) : []
  return [
    {
      id: 'what-is-rayucode',
      question: 'What is RayuCode?',
      answer: [
        PRODUCT_SUMMARY,
        'People also write Rayu Code, or just Rayu. The command in the terminal is `rayu`. RayuCode is made in Cambodia. Its founder is Choeng Rayu.',
      ],
    },
    { id: 'price', question: 'How much does RayuCode cost?', answer: priceAnswer(facts) },
    { id: 'models', question: 'Which AI models can I use?', answer: modelsAnswer(facts) },
    {
      id: 'platforms',
      question: 'Which computers does it run on?',
      answer: [
        'macOS with Apple or Intel chips, and Linux and Windows on x64 and ARM64. The extension needs VS Code 1.106 or newer.',
        'The program for the terminal is one file and needs no Node.js.',
      ],
    },
    {
      id: 'install',
      question: 'How do I install and update RayuCode?',
      answer: [
        'Run one of these commands. Then type `rayu` in the folder of your project and sign in.',
        '`rayu update` gets the newest version. RayuCode also looks for updates by itself. [Install](/download) has more ways, and [the docs](/docs/01-installation) have the details.',
      ],
      commands: [
        { label: 'Terminal, macOS and Linux', command: CLI_INSTALL_OPTIONS.v3.macos.cmd },
        { label: 'Terminal, Windows PowerShell', command: CLI_INSTALL_OPTIONS.v3.windows.cmd },
        { label: 'Desktop app, macOS and Linux', command: DESKTOP_INSTALL_OPTIONS.macos.cmd },
        { label: 'Desktop app, Windows PowerShell', command: DESKTOP_INSTALL_OPTIONS.windows.cmd },
        { label: 'VS Code extension', command: PRODUCTS.vscode.installCommand },
      ],
    },
    {
      id: 'own-keys',
      question: 'Can I use my own API keys from OpenAI, Anthropic or others?',
      answer: [
        'No. The programs that you download work with the models that Rayu hosts. You sign in with a Rayu account or a Rayu API key, and you need no key from another company.',
      ],
    },
    {
      id: 'khmer',
      question: 'Does RayuCode support Khmer?',
      answer: [
        'Yes. You can write and read Khmer in the chat. Most terminals draw Khmer letters on top of each other, so RayuCode brings its own Khmer font and joins the letters itself. `/config-font` changes them.',
        'The menus are in English. On Windows, the font needs Windows Terminal 1.21 or newer.',
      ],
    },
    {
      id: 'pay-from-cambodia',
      question: 'How can I pay, also from Cambodia?',
      answer: [
        'With KHQR: the checkout shows a QR code, and you scan it with your banking app. You can also pay with Visa or Mastercard.',
        'A plan that you pay with KHQR does not renew by itself, so nothing is charged later. See the [payment terms](/terms).',
      ],
    },
    {
      id: 'compared-with-others',
      question: 'How is RayuCode different from Claude Code, Codex CLI and OpenCode?',
      answer: [
        'All of them are coding agents that work in your project. Claude Code is made by Anthropic, Codex CLI by OpenAI, and OpenCode is an open source agent that you connect to model providers.',
        `RayuCode puts models from several makers${makers.length > 1 ? `, like ${list(makers)},` : ''} on one credit balance${lowest ? `, from ${dollars(lowest)} a month` : ''}. You can pay with KHQR, and Khmer works in the terminal. If you only want the models of one maker, the tool of that maker can be the simpler choice.`,
        'This is how they describe themselves in December 2026.',
      ],
    },
    {
      id: 'features',
      question: 'What else can RayuCode do?',
      answer: [
        'It can [plan first](/docs/23-permissions-and-plan-mode) and ask before it changes something, let [several subagents](/docs/28-subagents-and-orchestrator) work at the same time, and use [MCP servers](/docs/27-mcp), [skills](/docs/26-skills-and-plugins) and [hooks](/docs/29-hooks).',
        'It also runs [in scripts and CI](/docs/30-headless-and-ci) with `rayu run`, and you can control it [from Telegram](/docs/16-telegram).',
      ],
    },
    {
      id: 'api',
      question: 'Can my own programs use the models?',
      answer: [
        `Yes, with a [Rayu API key](/docs/15-api-keys). The address is ${LINKS.gateway}, and it speaks the formats of OpenAI and Anthropic. ${plansWithApiKeys(facts.plans)}`,
      ],
    },
    {
      id: 'open-source',
      question: 'Is RayuCode open source?',
      answer: [
        `The programs are, under the MIT license: [the terminal program and its engine](${LINKS.engineSource}), and [the desktop app and the VS Code extension](${LINKS.appSource}). The engine is based on Jcode by Jeremy Huang.`,
        'The website and the services for accounts and models are not public.',
      ],
    },
    {
      id: 'privacy',
      question: 'What happens to my code?',
      answer: [
        'RayuCode works on your computer. What a model needs to answer you goes to that model through the model service of Rayu.',
        'The usage statistics have no code, prompts or file names in them, and `rayu telemetry disable` turns them off. See [telemetry and privacy](/docs/09-telemetry-and-privacy).',
      ],
    },
  ]
}

const LINK = /\[([^\]]+)\]\(([^)]+)\)/g

/** One answer as plain text, for structured data. */
export function faqPlainText({ answer, commands = [] }: FaqEntry): string {
  const [first, ...rest] = answer
  const lines = commands.map(({ label, command }) => `${label}: ${command}`)
  return [first, ...lines, ...rest].join('\n').replace(LINK, '$1').replace(/`/g, '')
}

/** One answer as Markdown that also works outside of this site. */
export function faqMarkdown({ question, answer, commands = [] }: FaqEntry): string {
  const [first, ...rest] = answer
  const lines = commands.map(({ label, command }) => `- ${label}: \`${command}\``).join('\n')
  return [`### ${question}`, first, lines, ...rest].filter(Boolean).join('\n\n').replace(/\]\(\//g, `](${SITE_URL}/`)
}
