/**
 * Docs retrieval for the support bot.
 *
 * Plain TypeScript (no React / no Next imports) so it runs under jest's node
 * environment. The corpus is `public/docs`, which `output: 'standalone'` copies
 * next to `server.js` (see `app/install/route.ts`), so `process.cwd()` is the
 * right base in both `next start` and the Docker image.
 *
 * Chunking mirrors the docs site: ATX headings outside code fences become
 * section anchors using the same slugify + `-1`/`-2` de-duplication rules as
 * `app/(main)/docs/DocsLayout.tsx`.
 */

import fs from 'node:fs'
import path from 'node:path'
import { docTitle, parseNavManifest, type NavGroup } from '@/app/(main)/docs/docsNav'

export interface RetrievedChunk {
  slug: string
  title: string
  heading: string
  id: string
  url: string
  text: string
  score: number
}

const DOCS_DIR = path.join(process.cwd(), 'public', 'docs')
const EXCLUDED_FILES = new Set(['README.md', 'CHANGELOG.md'])
const MAX_SECTION_CHARS = 1800
const MAX_TOTAL_CHARS = 6000
const DEFAULT_LIMIT = 5
const MIN_SCORE = 2
const SCORE_SCALE = 30
const MIN_BODY_CHARS = 1000
const MAX_BODY_OCCURRENCES = 12
// Whole-document matches are capped hard so a long page that repeats a term
// hundreds of times cannot swamp section-level relevance. The cap is low
// enough to neutralise that (the old value, 120, let `03-providers` outrank
// `15-api-keys`), but still lets a doc that genuinely covers a topic across
// many sections edge out a one-line cross-reference.
const MAX_DOC_OCCURRENCES = 30

/** GitHub-style heading slug, identical to the docs site. */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

/** Returns a slugger that de-duplicates ids the way GitHub does (`x`, `x-1`, `x-2`). */
function createSlugger(): (text: string) => string {
  const seen = new Map<string, number>()
  return (text: string) => {
    const base = slugify(text) || 'section'
    const n = seen.get(base) ?? 0
    seen.set(base, n + 1)
    return n === 0 ? base : `${base}-${n}`
  }
}

/** Plain text of a markdown heading line (same cleanup as DocsLayout). */
function headingText(raw: string): string {
  return raw
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, '$2')
    .replace(/\s+#+\s*$/, '')
    .trim()
}

const FENCE_RE = /^\s{0,3}(`{3,}|~{3,})/
const HEADING_RE = /^\s{0,3}(#{1,6})\s+(.+)$/

interface HeadingAt {
  line: number
  depth: number
  text: string
  id: string
}

/** Every ATX heading outside code fences, with the site's de-duplicated ids. */
function extractHeadings(lines: string[]): HeadingAt[] {
  const slug = createSlugger()
  const out: HeadingAt[] = []
  let fence: string | null = null
  for (let i = 0; i < lines.length; i++) {
    const f = FENCE_RE.exec(lines[i])
    if (f) {
      if (!fence) fence = f[1][0]
      else if (f[1][0] === fence) fence = null
      continue
    }
    if (fence) continue
    const m = HEADING_RE.exec(lines[i])
    if (!m) continue
    const text = headingText(m[2])
    out.push({ line: i, depth: m[1].length, text, id: slug(text) })
  }
  return out
}

/**
 * Split a section at line boundaries so no piece exceeds `max` characters,
 * never cutting inside a fenced code block.
 */
function splitSection(text: string, max = MAX_SECTION_CHARS): string[] {
  if (text.length <= max) return [text]
  const lines = text.split('\n')
  const pieces: string[] = []
  let buf: string[] = []
  let bufLen = 0
  let fence: string | null = null

  for (const line of lines) {
    const f = FENCE_RE.exec(line)
    const wouldOverflow = buf.length > 0 && bufLen + line.length + 1 > max
    if (!fence && wouldOverflow) {
      pieces.push(buf.join('\n'))
      buf = []
      bufLen = 0
    }
    buf.push(line)
    bufLen += line.length + 1
    if (f) {
      if (!fence) fence = f[1][0]
      else if (f[1][0] === fence) fence = null
    }
  }
  if (buf.length) pieces.push(buf.join('\n'))
  return pieces.map((p) => p.trim()).filter(Boolean)
}

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'best', 'but', 'by', 'can', 'do', 'does',
  'for', 'from', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'me', 'my',
  'of', 'on', 'or', 'our', 'the', 'their', 'then', 'there', 'these', 'this',
  'to', 'was', 'we', 'what', 'when', 'where', 'which', 'who', 'why', 'will',
  'with', 'you', 'your',
])

/** Lowercase word tokens, dropping one-letter words and English function words. */
function tokenize(text: string): string[] {
  const out: string[] = []
  for (const raw of text.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    if (!raw || raw.length < 2 || STOPWORDS.has(raw)) continue
    out.push(raw)
  }
  return out
}

/** A token matches exactly, or by prefix in either direction for 3+ letters. */
function tokenMatches(docToken: string, queryToken: string): boolean {
  if (docToken === queryToken) return true
  if (queryToken.length >= 3 && docToken.length >= 3) {
    return docToken.startsWith(queryToken) || queryToken.startsWith(docToken)
  }
  return false
}

interface Section {
  slug: string
  title: string
  heading: string
  id: string
  url: string
  text: string
  lower: string
  headingTokens: string[]
  titleTokens: string[]
  bodyTokens: string[]
}

function loadManifest(): NavGroup[] | undefined {
  const manifestPath = path.join(DOCS_DIR, 'docs.json')
  try {
    if (!fs.existsSync(manifestPath)) return undefined
    const raw: unknown = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    return parseNavManifest(raw)
  } catch {
    return undefined
  }
}

function parseDoc(slug: string, markdown: string, manifest?: NavGroup[]): Section[] {
  const lines = markdown.split(/\r?\n/)
  const h1 = /^#\s+(.+)$/m.exec(markdown)?.[1]?.trim()
  const fallbackTitle = (h1 ?? slug).replace(/^\d+[.)]\s*/, '')
  const title = docTitle(slug, fallbackTitle, manifest)

  const heads = extractHeadings(lines)
  const firstSection = heads.findIndex((h) => h.depth >= 2)
  const sections: Section[] = []

  const add = (heading: string, id: string, body: string) => {
    const text = body.trim()
    if (!text) return
    const url = id ? `/docs/${slug}#${id}` : `/docs/${slug}`
    for (const piece of splitSection(text)) {
      sections.push({
        slug,
        title,
        heading,
        id,
        url,
        text: piece,
        lower: piece.toLowerCase(),
        headingTokens: tokenize(heading),
        titleTokens: tokenize(title),
        bodyTokens: tokenize(piece),
      })
    }
  }

  // H1 + intro: everything before the first H2/H3/... section.
  const preambleEnd = firstSection < 0 ? lines.length : heads[firstSection].line
  add('', '', lines.slice(0, preambleEnd).join('\n'))

  for (let i = firstSection < 0 ? heads.length : firstSection; i < heads.length; i++) {
    const h = heads[i]
    const end = heads[i + 1]?.line ?? lines.length
    add(h.text, h.id, lines.slice(h.line, end).join('\n'))
  }

  return sections
}

function loadCorpus(): Section[] {
  let files: string[]
  try {
    files = fs.readdirSync(DOCS_DIR)
  } catch (error) {
    // Missing corpus (e.g. a dev checkout that never ran `predev`) must not
    // break the route: log once and serve an empty corpus.
    console.error('[supportBot] docs directory unavailable:', DOCS_DIR, error)
    return []
  }

  const manifest = loadManifest()
  const sections: Section[] = []
  for (const file of files.sort()) {
    if (!file.endsWith('.md') || EXCLUDED_FILES.has(file)) continue
    const slug = file.replace(/\.md$/, '')
    try {
      const parsed = parseDoc(slug, fs.readFileSync(path.join(DOCS_DIR, file), 'utf8'), manifest)
      sections.push(...parsed)
      if (parsed.length) {
        // Whole-document tokens: a doc that discusses the query across many
        // sections is a stronger match than one passing mention.
        DOC_TOKENS.set(slug, tokenize(`${parsed[0].title}\n${parsed.map((s) => s.text).join('\n')}`))
      }
    } catch (error) {
      console.error(`[supportBot] could not read ${file}`, error)
    }
  }
  return sections
}

const DOC_TOKENS = new Map<string, string[]>()
const CORPUS = loadCorpus()

function distinctMatches(queryTokens: string[], docTokens: string[]): number {
  let hits = 0
  for (const q of queryTokens) {
    if (docTokens.some((d) => tokenMatches(d, q))) hits++
  }
  return hits
}

function bodyOccurrences(
  queryTokens: string[],
  docTokens: string[],
  cap: number = MAX_BODY_OCCURRENCES,
): number {
  let hits = 0
  for (const d of docTokens) {
    if (queryTokens.some((q) => tokenMatches(d, q))) hits++
    if (hits >= cap) break
  }
  return hits
}

/**
 * Identifier-like terms in a question: `api_key_rpm_limit`, `deepseek-v4.1`,
 * `429`. Tokenizing splits these into generic words, which a short section full
 * of "API key" can then win on — while the one section that actually names the
 * identifier is the answer. Matching the whole identifier restores that signal.
 */
const IDENTIFIER_RE = /[a-z0-9]+(?:[._-][a-z0-9]+)+|\d{3}/g

function identifierBonus(sectionLower: string, phrase: string): number {
  let bonus = 0
  for (const term of new Set(phrase.match(IDENTIFIER_RE) ?? [])) {
    if (term.length >= 4 && sectionLower.includes(term)) bonus += 8
  }
  return Math.min(bonus, 16)
}

function scoreSection(section: Section, queryTokens: string[], phrase: string): number {
  if (!queryTokens.length) return 0
  const heading = distinctMatches(queryTokens, section.headingTokens)
  const title = distinctMatches(queryTokens, section.titleTokens)
  const body = bodyOccurrences(queryTokens, section.bodyTokens)
  // An exact phrase hit is a much stronger signal than loose token-prefix overlap:
  // "deepseek-v4-flash" appearing verbatim in a section means that section is
  // about that model, while "deepseek"/"v4"/"flash" separately match dozens of
  // catalog rows. Weighted high enough to put the canonical page (e.g. 04-models
  // for a model id) ahead of a reference page that merely lists every model id.
  const phraseBonus = phrase.length >= 3 && section.lower.includes(phrase) ? 10 : 0
  const raw =
    3 * heading + 2 * title + body + phraseBonus + identifierBonus(section.lower, phrase)
  if (raw === 0) return 0
  // Normalise by section length so a long page cannot win on sheer volume,
  // while a floor keeps tiny link-stub sections from dominating.
  return (raw * SCORE_SCALE) / Math.sqrt(Math.max(section.text.length, MIN_BODY_CHARS))
}

/**
 * Return the docs sections most relevant to `query`, best first.
 * Unrelated queries return `[]`.
 */
export function retrieveDocs(query: string, limit: number = DEFAULT_LIMIT): RetrievedChunk[] {
  const queryTokens = tokenize(query)
  if (!queryTokens.length) return []
  const phrase = query.toLowerCase().trim().replace(/\s+/g, ' ')

  // Whole-document coverage, computed once per slug and added to every section
  // of that doc. This makes the doc that actually covers the topic win over a
  // short section that merely name-drops it. The boost is capped at
  // MAX_DOC_OCCURRENCES so page-level repetition cannot dominate section-level
  // relevance.
  const docHits = new Map<string, number>()
  const docBoost = (slug: string): number => {
    let hits = docHits.get(slug)
    if (hits === undefined) {
      hits = bodyOccurrences(queryTokens, DOC_TOKENS.get(slug) ?? [], MAX_DOC_OCCURRENCES)
      docHits.set(slug, hits)
    }
    return hits
  }

  const ranked: RetrievedChunk[] = []
  for (const section of CORPUS) {
    // The section must be relevant on its own before the document-level boost
    // can lift it; unrelated sections in a matching doc stay out.
    const base = scoreSection(section, queryTokens, phrase)
    if (base < MIN_SCORE) continue
    const score = base + docBoost(section.slug)
    ranked.push({
      slug: section.slug,
      title: section.title,
      heading: section.heading,
      id: section.id,
      url: section.url,
      text: section.text,
      score,
    })
  }

  ranked.sort(
    (a, b) =>
      b.score - a.score ||
      a.slug.localeCompare(b.slug) ||
      a.id.localeCompare(b.id) ||
      a.text.localeCompare(b.text),
  )

  const out: RetrievedChunk[] = []
  let total = 0
  const max = Math.max(0, limit)
  for (const chunk of ranked) {
    if (out.length >= max) break
    if (out.length > 0 && total + chunk.text.length > MAX_TOTAL_CHARS) break
    out.push(chunk)
    total += chunk.text.length
  }
  return out
}
