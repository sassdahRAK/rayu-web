import fs from 'node:fs'
import path from 'node:path'

jest.mock('./docsSource', () => ({ isDocsBuildPhase: () => false, getDocsSnapshot: jest.fn() }))
jest.mock('./publicModels', () => ({ fetchPublicModelCatalogCached: jest.fn(async () => ({ models: [] })) }))
// The layout is only read for its metadata here, so its components stay out.
jest.mock('../app/(main)/components/SiteChrome', () => ({ default: () => null }))
jest.mock('../app/(main)/components/SupportChatProvider', () => ({ SupportChatProvider: () => null }))
jest.mock('../app/providers', () => ({ Providers: () => null }))
jest.mock('../components/pop/PopMessages', () => ({ PopMessages: () => null }))
jest.mock('../app/(main)/docs/getDocs', () => ({ getDocs: async () => [{ slug: '02-quickstart' }] }))

import robots from '../app/robots'
import sitemap from '../app/(main)/sitemap'
import { metadata as layout } from '../app/(main)/layout'
import { metadata as changelog } from '../app/(main)/changelog/layout'
import { metadata as docs } from '../app/(main)/docs/layout'
import { metadata as download } from '../app/(main)/download/layout'
import { metadata as plans } from '../app/(main)/plans/layout'
import { metadata as privacy } from '../app/(main)/privacy/layout'
import { metadata as refunds } from '../app/(main)/refund-policy/layout'
import { metadata as terms } from '../app/(main)/terms/layout'
import { pageMetadata } from './pageMetadata'

describe('robots.txt', () => {
  const [rule] = [robots().rules].flat()
  const blocked = (address: string) => [rule.disallow ?? []].flat().some((start) => address.startsWith(start))

  it('has one source', () => {
    // With both, `next dev` fails, and the two production servers disagree.
    expect(fs.existsSync(path.join(process.cwd(), 'app/robots.ts'))).toBe(true)
    expect(fs.existsSync(path.join(process.cwd(), 'public/robots.txt'))).toBe(false)
  })

  it('lets every crawler read the public pages', async () => {
    expect([robots().rules].flat()).toHaveLength(1)
    expect(rule.userAgent).toBe('*')
    const pages = (await sitemap()).map(({ url }) => new URL(url).pathname)
    expect(pages).toEqual(expect.arrayContaining(['/', '/faq', '/plans', '/models', '/docs/02-quickstart']))
    expect([...pages, '/llms.txt', '/llms-full.txt', '/sitemap.xml', '/install'].filter(blocked)).toEqual([])
  })

  it('keeps accounts and the console out of search', () => {
    // The paths of both former files.
    for (const area of ['admin', 'api', 'billing', 'chatbot', 'cli-login', 'credits', 'dashboard', 'miniapp', 'sign-in', 'sign-up', 'vscode-login']) {
      expect({ area, blocked: blocked(`/${area}/x`) }).toEqual({ area, blocked: true })
    }
  })
})

describe('page metadata', () => {
  const pages = { changelog, docs, download, plans, privacy, refunds, terms }

  it('gives every page its own title, text and address in results and previews', () => {
    const seen = { title: new Set(), text: new Set(), address: new Set() }
    for (const page of Object.values(pages)) {
      const { openGraph, twitter, alternates, description } = page
      expect(openGraph).toMatchObject({ siteName: 'RayuCode', url: alternates?.canonical, title: twitter?.title, description })
      expect(twitter?.description).toBe(description)
      expect([openGraph?.images].flat()).toHaveLength(1)
      seen.title.add(openGraph?.title)
      seen.text.add(description)
      seen.address.add(alternates?.canonical)
    }
    for (const values of Object.values(seen)) expect(values.size).toBe(Object.keys(pages).length)
  })

  it('has nothing in the layout that belongs to one page', () => {
    expect(layout).not.toHaveProperty('title')
    expect(layout).not.toHaveProperty('description')
    expect(layout).not.toHaveProperty('alternates')
    for (const preview of [layout.openGraph, layout.twitter]) {
      expect(preview).not.toHaveProperty('title')
      expect(preview).not.toHaveProperty('description')
      expect(preview).not.toHaveProperty('url')
    }
  })

  it('names the site once', () => {
    expect(pageMetadata({ title: 'Plans', description: 'x', path: '/plans' })).toMatchObject({
      title: 'Plans',
      alternates: { canonical: 'https://rayucode.com/plans' },
      openGraph: { title: 'Plans | RayuCode' },
    })
    expect(pageMetadata({ title: 'RayuCode', description: 'x', path: '/', fullTitle: true })).toMatchObject({
      title: { absolute: 'RayuCode' },
      alternates: { canonical: 'https://rayucode.com' },
      openGraph: { title: 'RayuCode', url: 'https://rayucode.com' },
    })
  })
})
