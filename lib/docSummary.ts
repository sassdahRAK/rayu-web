const MAX = 200

/**
 * What a page of the docs is about: its first paragraph, or as many whole
 * sentences of it as fit. For search results and lists of links, where a text
 * that stops in the middle of a word helps nobody.
 */
export function docSummary(markdown: string): string {
  const blocks = markdown.replace(/```[\s\S]*?```/g, '').split(/\n\s*\n/)
  const paragraph = blocks
    .map((block) => block.trim())
    .find((block) => /^[\p{L}\p{N}"'*`[]/u.test(block) && !/^[*-]\s/.test(block))
  if (!paragraph) return ''
  const text = paragraph
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/:$/, '.')
  if (text.length <= MAX) return text
  const sentences = text.slice(0, MAX).match(/^.*[.!?](?=\s)/)?.[0]
  return sentences ?? `${text.slice(0, MAX - 1).replace(/\s+\S*$/, '')}…`
}
