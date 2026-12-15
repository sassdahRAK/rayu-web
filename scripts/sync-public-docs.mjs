#!/usr/bin/env node
/**
 * Sync the public user documentation corpus into `public/docs/` from
 * `https://github.com/Rayu-Code/RayuCode-Docs` (default) or a local checkout
 * (`--local` / `SYNC_LOCAL_DOCS=1`), validate structure, and rebuild
 * `public/docs/search-index.json`.
 *
 * Usage:
 *   node scripts/sync-public-docs.mjs [--local] [--source <dir>] [--dry-run]
 *                                     [--repo <owner/repo>] [--ref <ref>]
 *                                     [--skip-index]
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseNavManifest } from '../app/(main)/docs/docsNav.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const TARGET_DIR = path.join(ROOT, 'public/docs')
const DEFAULT_REPO = 'Rayu-Code/RayuCode-Docs'
const DEFAULT_REF = 'main'
const FALLBACK_CHANGELOG_REPO = 'Choeng-Rayu/rayucode-v2'
const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif'])

/** Slugs referenced directly by app components, routes, prompts, and tests. */
const REQUIRED_SLUGS = [
  '01-installation',
  '02-quickstart',
  '04-models',
  '15-api-keys',
  '17-vscode-extension',
  '19-credits-and-limits',
  '20-how-token-credit-charge',
  '21-policies',
]

function parseArgs(argv) {
  const opts = {
    local: process.env.SYNC_LOCAL_DOCS === '1',
    source: process.env.DOCS_SOURCE_DIR || '',
    repo: process.env.DOCS_REPO || DEFAULT_REPO,
    ref: process.env.DOCS_REF || DEFAULT_REF,
    dryRun: false,
    skipIndex: false,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--local') opts.local = true
    else if (arg === '--dry-run') opts.dryRun = true
    else if (arg === '--skip-index') opts.skipIndex = true
    else if (arg === '--source' && argv[i + 1]) {
      opts.source = argv[++i]
      opts.local = true
    } else if (arg === '--repo' && argv[i + 1]) {
      opts.repo = argv[++i]
    } else if (arg === '--ref' && argv[i + 1]) {
      opts.ref = argv[++i]
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/sync-public-docs.mjs [--local] [--source <dir>] [--dry-run] [--repo <owner/repo>] [--ref <ref>] [--skip-index]',
      )
      process.exit(0)
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }
  if (opts.source) opts.local = true
  return opts
}

async function fetchRemoteArchive(repo, ref, tempDir) {
  const refPath = ref
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/')
  const url =
    process.env.DOCS_ARCHIVE_URL ||
    `https://codeload.github.com/${repo}/tar.gz/${refPath}`

  const res = await fetch(url, {
    headers: { 'User-Agent': 'rayu-web-docs-sync' },
    signal: AbortSignal.timeout(30_000),
  })
  if (!res.ok) {
    throw new Error(`Failed to download ${url}: HTTP ${res.status} ${res.statusText}`)
  }

  const archivePath = path.join(tempDir, 'docs.tar.gz')
  const extractDir = path.join(tempDir, 'src')
  fs.mkdirSync(extractDir, { recursive: true })
  fs.writeFileSync(archivePath, Buffer.from(await res.arrayBuffer()))
  execFileSync('tar', ['-xzf', archivePath, '--strip-components=1', '-C', extractDir], {
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return extractDir
}

async function fetchFallbackChangelog(ref) {
  const url = `https://raw.githubusercontent.com/${FALLBACK_CHANGELOG_REPO}/${encodeURIComponent(ref)}/CHANGELOG.md`
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'rayu-web-docs-sync' },
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

function collectImages(dir, relPrefix = 'images', out = new Map()) {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    const full = path.join(dir, entry.name)
    const rel = path.posix.join(relPrefix, entry.name)
    if (entry.isDirectory()) {
      collectImages(full, rel, out)
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase()
      if (!ALLOWED_IMAGE_EXTS.has(ext)) continue
      out.set(rel, fs.readFileSync(full))
    }
  }
  return out
}

function validateMarkdown(filename, text) {
  const clean = text.replace(/^\uFEFF/, '')
  if (!clean.trim()) {
    throw new Error(`${filename}: file is empty`)
  }
  if (/^---\r?\n/.test(clean)) {
    throw new Error(`${filename}: raw YAML frontmatter is not allowed (line 1 must be "# Title")`)
  }
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? ''
  if (!/^#\s+\S/.test(firstLine)) {
    throw new Error(`${filename}: line 1 must start with "# " heading (got ${JSON.stringify(firstLine)})`)
  }
  return clean
}

function collectExistingManagedFiles(dir, relBase = '', out = new Set()) {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = relBase ? path.posix.join(relBase, entry.name) : entry.name
    if (entry.isDirectory()) {
      if (rel === 'images' || rel.startsWith('images/')) {
        collectExistingManagedFiles(path.join(dir, entry.name), rel, out)
      }
    } else if (entry.isFile()) {
      if (rel === 'search-index.json') continue
      if (rel.endsWith('.md') || rel === 'docs.json' || rel.startsWith('images/')) {
        out.add(rel)
      }
    }
  }
  return out
}

function removeEmptyDirs(dir) {
  if (!fs.existsSync(dir)) return
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const child = path.join(dir, entry.name)
      removeEmptyDirs(child)
      if (fs.readdirSync(child).length === 0) fs.rmdirSync(child)
    }
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  let tempDir = null

  try {
    let sourceDir
    if (opts.local) {
      sourceDir = opts.source
        ? path.resolve(ROOT, opts.source)
        : path.resolve(ROOT, '../RayuCode-Docs')
      if (!fs.existsSync(sourceDir)) {
        throw new Error(`Local docs directory not found: ${sourceDir}`)
      }
      console.log(`Syncing docs from local checkout: ${sourceDir}`)
    } else {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rayu-docs-sync-'))
      sourceDir = await fetchRemoteArchive(opts.repo, opts.ref, tempDir)
      console.log(`Syncing docs from github.com/${opts.repo}@${opts.ref}`)
    }

    const entries = fs.readdirSync(sourceDir, { withFileTypes: true })
    const desired = new Map()
    const slugs = new Set()

    for (const entry of entries) {
      if (!entry.isFile() || entry.name.startsWith('.') || !entry.name.endsWith('.md')) continue
      const raw = fs.readFileSync(path.join(sourceDir, entry.name), 'utf8')
      const valid = validateMarkdown(entry.name, raw)
      desired.set(entry.name, Buffer.from(valid, 'utf8'))
      if (entry.name !== 'README.md' && entry.name !== 'CHANGELOG.md') {
        slugs.add(entry.name.replace(/\.md$/, ''))
      }
    }

    // Preserve/fallback CHANGELOG.md if RayuCode-Docs does not carry one yet.
    if (!desired.has('CHANGELOG.md')) {
      let fallback = null
      if (!opts.local) {
        fallback = await fetchFallbackChangelog(opts.ref)
      } else {
        const v2Changelog = path.resolve(ROOT, '../rayucode-v2/CHANGELOG.md')
        if (fs.existsSync(v2Changelog)) fallback = fs.readFileSync(v2Changelog, 'utf8')
      }
      const existingChangelog = path.join(TARGET_DIR, 'CHANGELOG.md')
      if (fallback) {
        const valid = validateMarkdown('CHANGELOG.md', fallback)
        desired.set('CHANGELOG.md', Buffer.from(valid, 'utf8'))
        console.log(`Using fallback CHANGELOG.md from ${FALLBACK_CHANGELOG_REPO}.`)
      } else if (fs.existsSync(existingChangelog)) {
        desired.set('CHANGELOG.md', fs.readFileSync(existingChangelog))
        console.warn('Warning: upstream repo has no CHANGELOG.md; preserving existing public/docs/CHANGELOG.md.')
      } else {
        throw new Error('CHANGELOG.md missing from upstream docs repo and no existing local copy found')
      }
    }

    const changelogText = desired.get('CHANGELOG.md').toString('utf8')
    if (!/^##\s+\[?v?\d+\.\d+\.\d+/m.test(changelogText)) {
      throw new Error('CHANGELOG.md does not contain a semantic version heading (## X.Y.Z)')
    }

    for (const required of REQUIRED_SLUGS) {
      if (!slugs.has(required)) {
        throw new Error(`Required doc slug missing from upstream source: ${required}.md`)
      }
    }

    const manifestPath = path.join(sourceDir, 'docs.json')
    if (fs.existsSync(manifestPath)) {
      const rawText = fs.readFileSync(manifestPath, 'utf8')
      let parsed
      try {
        parsed = JSON.parse(rawText)
      } catch (err) {
        throw new Error(`docs.json is invalid JSON: ${err.message}`)
      }
      const nav = parseNavManifest(parsed)
      if (!nav) {
        throw new Error('docs.json must define at least one non-empty group with { slug, title } items')
      }
      for (const group of nav) {
        for (const item of group.items) {
          if (!slugs.has(item.slug)) {
            throw new Error(`docs.json references missing markdown file: ${item.slug}.md`)
          }
        }
      }
      desired.set('docs.json', Buffer.from(rawText, 'utf8'))
    }

    collectImages(path.join(sourceDir, 'images'), 'images', desired)

    fs.mkdirSync(TARGET_DIR, { recursive: true })
    const existing = collectExistingManagedFiles(TARGET_DIR)

    const added = []
    const updated = []
    const removed = []

    for (const [rel, buf] of desired) {
      const dest = path.join(TARGET_DIR, rel)
      if (!fs.existsSync(dest)) {
        added.push(rel)
      } else if (!fs.readFileSync(dest).equals(buf)) {
        updated.push(rel)
      }
    }
    for (const rel of existing) {
      if (!desired.has(rel)) removed.push(rel)
    }

    console.log(
      `Docs sync summary: ${desired.size} upstream file(s) (${added.length} added, ${updated.length} updated, ${removed.length} removed).`,
    )
    if (added.length) console.log(`  added:   ${added.join(', ')}`)
    if (updated.length) console.log(`  updated: ${updated.join(', ')}`)
    if (removed.length) console.log(`  removed: ${removed.join(', ')}`)

    if (opts.dryRun) {
      console.log('Dry run: no files modified.')
      return
    }

    for (const [rel, buf] of desired) {
      const dest = path.join(TARGET_DIR, rel)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.writeFileSync(dest, buf)
    }
    for (const rel of removed) {
      fs.unlinkSync(path.join(TARGET_DIR, rel))
    }
    removeEmptyDirs(path.join(TARGET_DIR, 'images'))

    if (!opts.skipIndex) {
      execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-search-index.mjs')], {
        cwd: ROOT,
        stdio: 'inherit',
      })
    }
  } finally {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true })
    }
  }
}

main().catch((err) => {
  console.error(`docs sync failed: ${err.message}`)
  process.exit(1)
})
