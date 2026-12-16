import {
  extractDocIntro,
  extractHeadings,
  githubDocFileUrl,
  githubDocsRepoUrl,
  resolveDocHref,
  resolveDocImageSrc,
  slugify,
} from '../app/(main)/docs/docText'
import { buildNav, docGroup, docIconName, docTitle, parseNavManifest } from '../app/(main)/docs/docsNav'

describe('resolveDocHref', () => {
  it('rewrites relative .md links and preserves #fragments and query strings', () => {
    expect(resolveDocHref('./17-vscode-extension.md')).toBe('/docs/17-vscode-extension')
    expect(resolveDocHref('02-quickstart.md')).toBe('/docs/02-quickstart')
    expect(resolveDocHref('./18-subscription-plans.md#team-plans')).toBe('/docs/18-subscription-plans#team-plans')
    expect(resolveDocHref('../06-cli-reference.md?tab=flags#ambient-mode')).toBe('/docs/06-cli-reference?tab=flags#ambient-mode')
    expect(resolveDocHref('/docs/15-api-keys.md#keys')).toBe('/docs/15-api-keys#keys')
  })

  it('maps README.md to /docs and CHANGELOG.md to /changelog', () => {
    expect(resolveDocHref('./README.md')).toBe('/docs')
    expect(resolveDocHref('README.md#get-started')).toBe('/docs#get-started')
    expect(resolveDocHref('./CHANGELOG.md')).toBe('/changelog')
    expect(resolveDocHref('CHANGELOG.md#v300')).toBe('/changelog#v300')
  })

  it('leaves external URLs, anchors, and non-md routes untouched', () => {
    expect(resolveDocHref(undefined)).toBeUndefined()
    expect(resolveDocHref('#checking-your-plan--balance')).toBe('#checking-your-plan--balance')
    expect(resolveDocHref('https://github.com/Choeng-Rayu/rayucode-v2/blob/main/README.md')).toBe(
      'https://github.com/Choeng-Rayu/rayucode-v2/blob/main/README.md',
    )
    expect(resolveDocHref('/plans')).toBe('/plans')
    expect(resolveDocHref('mailto:rayucode@gmail.com')).toBe('mailto:rayucode@gmail.com')
  })
})

describe('resolveDocImageSrc', () => {
  it('maps relative image paths to raw.githubusercontent.com while keeping absolute and remote URLs', () => {
    expect(resolveDocImageSrc('./images/desktop.png')).toBe(
      'https://raw.githubusercontent.com/Rayu-Code/RayuCode-Docs/main/images/desktop.png',
    )
    expect(resolveDocImageSrc('images/flow.webp')).toBe(
      'https://raw.githubusercontent.com/Rayu-Code/RayuCode-Docs/main/images/flow.webp',
    )
    expect(resolveDocImageSrc('/rayu-fox.png')).toBe('/rayu-fox.png')
    expect(resolveDocImageSrc('https://example.com/demo.png')).toBe('https://example.com/demo.png')
    expect(resolveDocImageSrc(undefined)).toBeUndefined()
  })

  it('extracts plain intro text cleanly for docs cards and search', () => {
    const md = '# Title\n\nInstall `rayu` with [Quickstart](./02-quickstart.md).\n\n## Next\nMore'
    expect(extractDocIntro(md)).toBe('Install rayu with Quickstart.')
  })
})

describe('docsNav manifest parsing & built-in registrations', () => {
  it('registers the new Desktop, Telemetry, and Remote SSH guides', () => {
    expect(docTitle('08-desktop-app', 'Fallback')).toBe('Desktop app')
    expect(docGroup('08-desktop-app')).toBe('Get started')
    expect(docIconName('08-desktop-app')).toBe('monitor')

    expect(docGroup('09-telemetry-and-privacy')).toBe('Reference')
    expect(docGroup('11-remote-ssh-and-bridges')).toBe('Guides')
  })

  it('parses valid docs.json manifests and falls back safely for unknown icons', () => {
    const manifest = parseNavManifest({
      groups: [
        {
          label: 'Custom',
          items: [
            { slug: '01-installation', title: 'Install Now', icon: 'not-a-real-icon' },
            { slug: '08-desktop-app', title: 'Desktop App', icon: 'monitor' },
          ],
        },
      ],
    })
    expect(manifest).toEqual([
      {
        label: 'Custom',
        items: [
          { slug: '01-installation', title: 'Install Now', icon: 'download' },
          { slug: '08-desktop-app', title: 'Desktop App', icon: 'monitor' },
        ],
      },
    ])

    const nav = buildNav(
      [
        { slug: '01-installation', title: 'Installation' },
        { slug: '08-desktop-app', title: 'Desktop' },
        { slug: '99-extra', title: 'Extra' },
      ],
      manifest,
    )
    expect(nav.map((g) => g.label)).toEqual(['Custom', 'More'])
  })

  it('extracts GitHub-compatible heading anchors outside code fences', () => {
    const heads = extractHeadings('# Title\n\n```md\n## Ignored\n```\n\n## Team Plans\n\n## Team Plans\n')
    expect(heads.map((h) => h.id)).toEqual(['title', 'team-plans', 'team-plans-1'])
    expect(slugify('Models and providers')).toBe('models-and-providers')
  })

  it('builds direct GitHub links for docs slugs and falls back safely to the repo root', () => {
    expect(githubDocsRepoUrl()).toBe('https://github.com/Rayu-Code/RayuCode-Docs')
    expect(githubDocFileUrl('17-vscode-extension')).toBe(
      'https://github.com/Rayu-Code/RayuCode-Docs/blob/main/17-vscode-extension.md',
    )
    expect(githubDocFileUrl('CHANGELOG')).toBe(
      'https://github.com/Rayu-Code/RayuCode-Docs/blob/main/CHANGELOG.md',
    )
    expect(githubDocFileUrl('../escape')).toBe('https://github.com/Rayu-Code/RayuCode-Docs')
    expect(githubDocFileUrl(undefined)).toBe('https://github.com/Rayu-Code/RayuCode-Docs')
  })
})
