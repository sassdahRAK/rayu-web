import { docSummary } from './docSummary'

describe('docSummary', () => {
  it('takes the first paragraph, without the marks of Markdown', () => {
    const page = [
      '# 1. Install',
      'Run **one** command, see [the list](./x.md) or `rayu_sk_live_…`:',
      '```bash\nrun\n```',
      'More.',
    ].join('\n\n')
    expect(docSummary(page)).toBe('Run one command, see the list or rayu_sk_live_….')
  })

  it('skips code, lists, tables and rules before the text', () => {
    const page = [
      '# T',
      '---',
      '```sh\ncode first\n```',
      '- a list\n- of links',
      '| a | b |\n|---|---|',
      '> a note',
      'Here it starts.',
    ].join('\n\n')
    expect(docSummary(page)).toBe('Here it starts.')
    expect(docSummary('# Only a title\n')).toBe('')
    expect(docSummary('')).toBe('')
  })

  it('never stops inside a sentence if one fits, and never inside a word', () => {
    const long = `A first sentence about v1.21 of it. ${'word '.repeat(60)}end.`
    expect(docSummary(`# T\n\n${long}`)).toBe('A first sentence about v1.21 of it.')
    const endless = docSummary(`# T\n\n${'abcdefg '.repeat(60)}`)
    expect(endless.length).toBeLessThanOrEqual(200)
    expect(endless).toMatch(/abcdefg…$/)
  })
})
