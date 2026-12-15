/**
 * Precompute the docs search index as a static asset.
 *
 * WHY: the index (333 entries, ~90KB) used to be a prop from the server layout
 * into `DocsSearch`, so it was re-serialized into the RSC payload of EVERY docs
 * page — the same bytes on every navigation. Writing it once to
 * `public/docs/search-index.json` takes it out of the render path entirely; the
 * client fetches it on the first search interaction instead.
 *
 * WHY .mjs AND NOT .ts: this must run as plain Node from `predev`/`prebuild`,
 * before any bundler exists. Node can import the TypeScript helpers directly
 * (type stripping), but it needs explicit `.ts` specifiers, which `tsc` rejects
 * for the app; so this file is JS and imports the pure helpers with their real
 * extensions. It imports NOTHING else: no React, no Next, no CSS.
 *
 * The output is byte-identical to what the old render-time `getSearchIndex`
 * produced (same snippet rules, same h2/h3 filter, same order) — verified by
 * diffing against a captured copy before the switch.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { extractHeadings } from '../app/(main)/docs/docText.ts'
import { docGroup, docTitle, parseNavManifest } from '../app/(main)/docs/docsNav.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** The docs directory: the committed corpus, with the RayuCode-Docs sibling as a dev fallback. */
function docsDir() {
  const primary = path.join(ROOT, 'public/docs')
  return fs.existsSync(primary) ? primary : path.join(ROOT, '../RayuCode-Docs')
}

function readManifest() {
  const manifestPath = path.join(docsDir(), 'docs.json')
  if (!fs.existsSync(manifestPath)) return undefined
  try {
    return parseNavManifest(JSON.parse(fs.readFileSync(manifestPath, 'utf8')))
  } catch {
    return undefined
  }
}

/** Same file selection and title derivation as `getDocs()` in getDocs.ts. */
function listDocs() {
  const dir = docsDir()
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.md') && file !== 'README.md' && file !== 'CHANGELOG.md')
    .sort((a, b) => a.localeCompare(b))
    .map((file) => ({
      slug: file.replace(/\.md$/, ''),
      filename: file,
      title: file
        .replace(/\.md$/, '')
        .replace(/^\d+-/, '')
        .split('-')
        .map((word) => {
          if (word.toUpperCase() === 'MCP') return 'MCP'
          if (word.toUpperCase() === 'CLI') return 'CLI'
          if (word.toUpperCase() === 'SSH') return 'SSH'
          if (word.toUpperCase() === 'VSCODE') return 'VS Code'
          if (word.toUpperCase() === 'API') return 'API'
          return word.charAt(0).toUpperCase() + word.slice(1)
        })
        .join(' '),
    }))
}

function readDoc(slug) {
  const primary = path.join(docsDir(), `${slug}.md`)
  if (fs.existsSync(primary)) return fs.readFileSync(primary, 'utf8')
  const fallback = path.join(ROOT, '../RayuCode-Docs', `${slug}.md`)
  return fs.existsSync(fallback) ? fs.readFileSync(fallback, 'utf8') : ''
}

/** Build the index. Same snippet rules, same h2/h3 filter, same order as before. */
function buildSearchIndex() {
  const plain = (s) =>
    s
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[`*_>#|~-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

  const manifest = readManifest()
  const out = []
  for (const doc of listDocs()) {
    const md = readDoc(doc.slug)
    if (!md) continue
    const lines = md.split('\n')
    const title = docTitle(doc.slug, doc.title, manifest)
    const group = docGroup(doc.slug, manifest)
    const heads = extractHeadings(md)
    const firstHead = heads.find((h) => h.depth >= 2)
    const intro = plain(lines.slice(1, firstHead ? firstHead.line - 1 : 20).join(' ')).slice(0, 160)
    out.push({ slug: doc.slug, title, group, heading: null, id: null, text: intro })
    heads.forEach((h, k) => {
      if (h.depth !== 2 && h.depth !== 3) return
      const end = heads[k + 1]?.line ?? lines.length + 1
      const body = plain(lines.slice(h.line, end - 1).join(' ')).slice(0, 140)
      out.push({ slug: doc.slug, title, group, heading: h.text, id: h.id, text: body })
    })
  }
  return out
}

const entries = buildSearchIndex()
const target = path.join(ROOT, 'public/docs/search-index.json')
fs.mkdirSync(path.dirname(target), { recursive: true })
fs.writeFileSync(target, JSON.stringify(entries))
console.log(`docs search index: ${entries.length} entries, ${fs.statSync(target).size} bytes -> public/docs/search-index.json`)
