import { retrieveDocs } from './docs'
import { setDocsSourceForTests, type DocsSnapshot } from '../docsSource'

function createFixtureSnapshot(): DocsSnapshot {
  const files = new Map<string, string>([
    [
      '01-installation',
      `# Installation

Install the Rayu CLI cleanly on macOS, Linux, or Windows.

## One command, any machine

Install the CLI with:

\`\`\`bash
curl -fsSL https://rayucode.com/install | bash
\`\`\`
`,
    ],
    [
      '04-models',
      `# Models

Browse hosted models across one Rayu credit balance.

## Supported models

Supported models include \`grok-4.7\`, \`us.anthropic.claude-sonnet-4-6\`, and \`deepseek-v4.1-flash-cloud\`.
\`grok-4.7\` is available for general coding and reasoning workloads.
`,
    ],
    [
      '15-api-keys',
      `# API keys and the Rayu API

Create, manage, and use Rayu API keys from your dashboard to authenticate requests cleanly.

## Create an API key

Generate an API key from Dashboard -> API Keys, copy the \`rayu_sk_live_...\` secret once, and use that API key in your \`RAYU_API_KEY\` environment variable or HTTP requests. You can configure optional expiry, model allowlist, and rate limits per API key.

## Call Rayu from your own code

Send programmatic API requests to \`https://gateway.rayucode.com/v1/chat/completions\` with your \`Authorization: Bearer rayu_sk_live_...\` header.

## One key, many models

One API key can use multiple models. Choose the model per request rather than creating a separate API key per model.

## 429 limit reasons

When the gateway returns HTTP 429, inspect the \`reason\` field:
- \`api_key_rpm_limit\`: your API key exceeded its per-minute requests limit.
- \`plan_credit_exhausted\`: your subscription allowance is exhausted.

## deepseek-v4.1-flash-cloud

Example request calling \`deepseek-v4.1-flash-cloud\`:

\`\`\`bash
curl https://gateway.rayucode.com/v1/chat/completions \\
  -H "Authorization: Bearer $RAYU_API_KEY" \\
  -d '{"model":"deepseek-v4.1-flash-cloud","messages":[{"role":"user","content":"hi"}]}'
\`\`\`
`,
    ],
    [
      '17-vscode-extension',
      `# VS Code extension

Use RayuCode inside VS Code.

## Install the VS Code extension

Install the VS Code extension id \`RayuCode.rayucode\` from the marketplace or run:

\`\`\`bash
code --install-extension RayuCode.rayucode
\`\`\`
`,
    ],
    [
      '18-subscription-plans',
      `# Subscription plans

Compare Rayu subscription plans, credits, and billing limits.

## Plan credits and billing limits

${Array.from({ length: 40 }, (_, i) => `Section line ${i + 1}: plan credits billing limits determine monthly token usage and subscription tiers.`).join('\n')}

## Team plan limits

${Array.from({ length: 40 }, (_, i) => `Team line ${i + 1}: plan credits billing limits scale across active team members.`).join('\n')}
`,
    ],
    [
      '19-credits-and-limits',
      `# Credits and limits

Understand credit allowances and billing limits across plans.

## Monthly limits

${Array.from({ length: 40 }, (_, i) => `Limit line ${i + 1}: plan credits billing limits reset on each billing cycle.`).join('\n')}
`,
    ],
    [
      '21-policies',
      `# Policies

Review payment, refund, and subscription cancellation policies.

## Refunds and Payment Disputes

See /terms for the binding local-payment terms and cancellation policy details.
`,
    ],
  ])

  return {
    files,
    readme: '# RayuCode Docs',
    changelog: '# Changelog\n\n## 3.0.0 - 2026-11-21\n- Release',
    manifest: undefined,
    fetchedAt: Date.now(),
  }
}

describe('retrieveDocs', () => {
  beforeAll(() => {
    setDocsSourceForTests(createFixtureSnapshot())
  })

  afterAll(() => {
    setDocsSourceForTests(null)
  })

  it('finds the API key doc first', async () => {
    const chunks = await retrieveDocs('How do I create and use an API key?')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('15-api-keys')
  })

  it('finds the installation doc first', async () => {
    const chunks = await retrieveDocs('how do I install the CLI?')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('01-installation')
  })

  it('finds the VS Code extension doc first', async () => {
    const chunks = await retrieveDocs('what is the VS Code extension id?')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('17-vscode-extension')
  })

  it('finds the models doc for a model id', async () => {
    const chunks = await retrieveDocs('grok-4.7')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('04-models')
  })

  it('finds the programmatic API section when asked to call it from code', async () => {
    const chunks = await retrieveDocs('How do I call the Rayu API from my own code?')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('15-api-keys')
    expect(chunks[0].id).toBe('call-rayu-from-your-own-code')
  })

  it('finds the one-key-many-models section for a multi-model question', async () => {
    const chunks = await retrieveDocs('Can one API key use multiple models?')
    expect(chunks[0].slug).toBe('15-api-keys')
    expect(chunks[0].id).toBe('one-key-many-models')
  })

  it('finds the 429 reason table when the question names a reason code', async () => {
    const chunks = await retrieveDocs('What does error 429 api_key_rpm_limit mean?')
    expect(chunks[0].slug).toBe('15-api-keys')
    expect(chunks[0].id).toBe('429-limit-reasons')
  })

  it('links a model id to its own runnable example', async () => {
    const chunks = await retrieveDocs('deepseek-v4.1-flash-cloud example', 4)
    expect(chunks.some((c) => c.url === '/docs/15-api-keys#deepseek-v41-flash-cloud')).toBe(true)
  })

  it('returns nothing for unrelated queries', async () => {
    expect(await retrieveDocs('best pizza in Phnom Penh')).toEqual([])
  })

  it('honours a zero limit', async () => {
    expect(await retrieveDocs('install the CLI', 0)).toEqual([])
  })

  it('respects the limit and the total size budget', async () => {
    const chunks = await retrieveDocs('plan credits billing limits', 5)
    expect(chunks.length).toBeLessThanOrEqual(5)
    const total = chunks.reduce((n, c) => n + c.text.length, 0)
    expect(total).toBeLessThanOrEqual(6000)
    for (const chunk of chunks) {
      expect(chunk.text.length).toBeLessThanOrEqual(1800)
      expect(chunk.url).not.toMatch(/#$/)
      expect(chunk.url.startsWith('/docs/')).toBe(true)
    }
  })
})
