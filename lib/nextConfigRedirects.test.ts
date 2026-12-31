import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

type Redirect = {
  source: string
  destination: string
  permanent?: boolean
}

function configuredRedirects(): Redirect[] {
  // Load next.config.mjs with Node's own ESM loader so the test exercises the
  // exact module Next reads, including its real `redirects()` function.
  const configUrl = pathToFileURL(path.join(process.cwd(), 'next.config.mjs')).href
  const script = `
    const { default: config } = await import(${JSON.stringify(configUrl)})
    const redirects = await config.redirects()
    process.stdout.write(JSON.stringify(redirects))
  `
  const output = execFileSync(process.execPath, ['--input-type=module', '--eval', script], {
    cwd: process.cwd(),
    encoding: 'utf8',
  })
  return JSON.parse(output) as Redirect[]
}

describe('retired Swarm product redirect', () => {
  it('permanently redirects /product/swarm to the subagents docs', () => {
    const redirects = configuredRedirects()
    expect(redirects).toContainEqual({
      source: '/product/swarm',
      destination: '/docs/28-subagents-and-orchestrator',
      permanent: true,
    })
  })

  it('targets only the Swarm route and leaves sibling product routes alone', () => {
    const productRedirects = configuredRedirects().filter((redirect) => redirect.source.startsWith('/product'))
    expect(productRedirects).toEqual([
      { source: '/product/swarm', destination: '/docs/28-subagents-and-orchestrator', permanent: true },
    ])
  })
})
