import fs from 'fs'
import path from 'path'

export interface DocItem {
  slug: string     // e.g. "01-installation"
  filename: string // e.g. "01-installation.md"
  title: string    // e.g. "Installation"
}

export function getDocs(): DocItem[] {
  const docsDir = path.join(process.cwd(), 'public/docs')
  let filenames: string[] = []

  if (fs.existsSync(docsDir)) {
    filenames = fs.readdirSync(docsDir)
  } else {
    // Fallback during dev if the copy task hasn't run yet. Docs live at the repo
    // root (documentations/), which is also what scripts/copy-docs.js reads.
    const fallbackDir = path.join(process.cwd(), '../documentations')
    if (fs.existsSync(fallbackDir)) {
      filenames = fs.readdirSync(fallbackDir)
    }
  }

  return filenames
    .filter(file => file.endsWith('.md') && file !== 'README.md' && file !== 'CHANGELOG.md')
    .sort((a, b) => a.localeCompare(b))
    .map(file => {
      const slug = file.replace(/\.md$/, '')

      // Beautiful human-readable title extraction
      const title = slug
        .replace(/^\d+-/, '') // strip leading "01-", "12-", etc.
        .split('-')
        .map(word => {
          if (word.toUpperCase() === 'MCP') return 'MCP'
          if (word.toUpperCase() === 'CLI') return 'CLI'
          if (word.toUpperCase() === 'VSCODE') return 'VS Code'
          if (word.toUpperCase() === 'API') return 'API'
          return word.charAt(0).toUpperCase() + word.slice(1)
        })
        .join(' ')

      return {
        slug,
        filename: file,
        title,
      }
    })
}

export function getDocContent(slug: string): string {
  const docsDir = path.join(process.cwd(), 'public/docs')
  const filePath = path.join(docsDir, `${slug}.md`)

  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath, 'utf-8')
  }

  // Fallback to source dir
  const fallbackDir = path.join(process.cwd(), '../rayu/documentations')
  const fallbackPath = path.join(fallbackDir, `${slug}.md`)

  if (fs.existsSync(fallbackPath)) {
    return fs.readFileSync(fallbackPath, 'utf-8')
  }

  return '# Document Not Found\nThe requested documentation could not be loaded.'
}

/**
 * Search index for the docs: one entry per page and per h2/h3 section, with a
 * short plain-text snippet. Built at render time from the markdown files, so
 * search works without any backend. Heading ids match DocsRenderer's anchors.
 */
export function getSearchIndex(
  docs: DocItem[],
  titleOf: (slug: string, fallback: string) => string,
  groupOf: (slug: string) => string,
  extract: (md: string) => { id: string; text: string; depth: number; line: number }[],
) {
  const plain = (s: string) =>
    s
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[`*_>#|~-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  const out: { slug: string; title: string; group: string; heading: string | null; id: string | null; text: string }[] = []
  for (const doc of docs) {
    const md = getDocContent(doc.slug)
    const lines = md.split('\n')
    const title = titleOf(doc.slug, doc.title)
    const group = groupOf(doc.slug)
    const heads = extract(md)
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
