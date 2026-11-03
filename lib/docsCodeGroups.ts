/**
 * Tabbed code groups for the docs.
 *
 * A run of fenced code blocks separated only by blank lines, each in a
 * DIFFERENT language, is rendered as one tabbed panel (Python | Node.js | cURL)
 * instead of a stack of near-identical snippets. Same-language neighbours and
 * single blocks keep the plain one-block rendering.
 *
 * Pure and framework-free so the grouping rule can be tested directly: the
 * renderer only needs `start` (first block) and `suppressed` (the rest).
 */

export interface DocCodeBlock {
  /** 1-based line of the opening fence, matching react-markdown's node position. */
  line: number
  lang: string
  code: string
}

export interface DocCodeGroup {
  start: number
  blocks: DocCodeBlock[]
}

export interface DocCodeGroups {
  groups: DocCodeGroup[]
  /** Opening-fence lines that belong to a group but are not its first block. */
  suppressed: Set<number>
}

const FENCE_RE = /^\s{0,3}(`{3,}|~{3,})\s*([\w+#-]*)/
const MAX_GROUP_BLOCKS = 4

/** Splits a fenced block into language and body. */
function fenceBlock(lines: string[], index: number): { block: DocCodeBlock; next: number } | null {
  const open = FENCE_RE.exec(lines[index])
  if (!open) return null
  const marker = open[1][0]
  const body: string[] = []
  let i = index + 1
  for (; i < lines.length; i++) {
    const close = /^\s{0,3}(`{3,}|~{3,})\s*$/.exec(lines[i])
    if (close && close[1][0] === marker) break
    body.push(lines[i])
  }
  return {
    block: { line: index + 1, lang: open[2].toLowerCase(), code: body.join('\n') },
    // Skip past the closing fence when one was found.
    next: i < lines.length ? i + 1 : i,
  }
}

/** Index of the next line that is not blank, or `lines.length`. */
function nextNonBlank(lines: string[], from: number): number {
  let i = from
  while (i < lines.length && lines[i].trim() === '') i++
  return i
}

export function extractCodeGroups(markdown: string): DocCodeGroups {
  const lines = markdown.split(/\r?\n/)
  const groups: DocCodeGroup[] = []
  const suppressed = new Set<number>()

  let i = 0
  while (i < lines.length) {
    if (!FENCE_RE.test(lines[i])) {
      i++
      continue
    }

    const run: DocCodeBlock[] = []
    let cursor = i
    for (;;) {
      const parsed = fenceBlock(lines, cursor)
      if (!parsed) break
      run.push(parsed.block)
      const after = nextNonBlank(lines, parsed.next)
      if (after >= lines.length || !FENCE_RE.test(lines[after])) {
        cursor = parsed.next
        break
      }
      cursor = after
    }

    const langs = new Set(run.map((b) => b.lang))
    const tabbable =
      run.length >= 2 && run.length <= MAX_GROUP_BLOCKS && langs.size === run.length

    if (tabbable) {
      groups.push({ start: run[0].line, blocks: run })
      for (const block of run.slice(1)) suppressed.add(block.line)
    }

    i = cursor
  }

  return { groups, suppressed }
}

/** Human label for a fence language. */
export function codeLangLabel(lang: string): string {
  switch (lang) {
    case 'bash':
    case 'sh':
    case 'shell':
    case 'zsh':
      return 'cURL'
    case 'python':
    case 'py':
      return 'Python'
    case 'ts':
    case 'typescript':
    case 'tsx':
    case 'js':
    case 'javascript':
      return 'Node.js'
    case 'json':
      return 'JSON'
    case 'powershell':
    case 'ps1':
      return 'PowerShell'
    default:
      return lang ? lang.toUpperCase() : 'Code'
  }
}
