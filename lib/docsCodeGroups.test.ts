/**
 * Contract tests for the docs tabbed-code grouping rule.
 *
 * A run of adjacent fenced blocks, each in a DIFFERENT language, becomes one
 * tabbed panel. The docs renderer trusts `start` to place the panel and
 * `suppressed` to drop the duplicate blocks, so both are asserted by line.
 */
import {
  codeLangLabel,
  extractCodeGroups,
  type DocCodeGroup,
} from './docsCodeGroups'

function lines(markdownLines: string[]): string {
  return markdownLines.join('\n')
}

function linesOf(group: DocCodeGroup): number[] {
  return group.blocks.map((block) => block.line)
}

describe('extractCodeGroups', () => {
  it('groups three adjacent distinct-language blocks into one panel', () => {
    const markdown = lines([
      '```bash', // 1
      'curl https://gateway.rayucode.com/v1/models', // 2
      '```', // 3
      '', // 4
      '```python', // 5
      'print("hi")', // 6
      '```', // 7
      '', // 8
      '```ts', // 9
      'const x = 1', // 10
      '```', // 11
    ])

    const { groups, suppressed } = extractCodeGroups(markdown)

    expect(groups).toHaveLength(1)
    const group = groups[0]!
    expect(group.start).toBe(1)
    expect(linesOf(group)).toEqual([1, 5, 9])
    expect(group.blocks.map((block) => block.lang)).toEqual(['bash', 'python', 'ts'])
    expect(group.blocks.map((block) => block.code)).toEqual([
      'curl https://gateway.rayucode.com/v1/models',
      'print("hi")',
      'const x = 1',
    ])
    expect([...suppressed].sort((a, b) => a - b)).toEqual([5, 9])
    expect(suppressed.has(1)).toBe(false)
  })

  it('does not group same-language neighbours', () => {
    const markdown = lines([
      '```bash',
      'curl a',
      '```',
      '',
      '```bash',
      'curl b',
      '```',
    ])

    const { groups, suppressed } = extractCodeGroups(markdown)
    expect(groups).toEqual([])
    expect(suppressed.size).toBe(0)
  })

  it('does not group a single block', () => {
    const { groups, suppressed } = extractCodeGroups(lines(['```python', 'print(1)', '```']))
    expect(groups).toEqual([])
    expect(suppressed.size).toBe(0)
  })

  it('groups four distinct blocks but not five', () => {
    const four = lines([
      '```bash', 'a', '```',
      '', '```python', 'b', '```',
      '', '```ts', 'c', '```',
      '', '```json', '{}', '```',
    ])
    expect(extractCodeGroups(four).groups).toHaveLength(1)

    const five = lines([
      '```bash', 'a', '```',
      '', '```python', 'b', '```',
      '', '```ts', 'c', '```',
      '', '```json', '{}', '```',
      '', '```go', 'd', '```',
    ])
    const result = extractCodeGroups(five)
    expect(result.groups).toEqual([])
    expect(result.suppressed.size).toBe(0)
  })

  it('tolerates blank and whitespace-only lines between blocks', () => {
    const markdown = lines([
      '```bash', // 1
      'a', // 2
      '```', // 3
      '', // 4
      '   ', // 5
      '```python', // 6
      'b', // 7
      '```', // 8
      '', // 9
      '', // 10
      '```ts', // 11
      'c', // 12
      '```', // 13
    ])

    const { groups, suppressed } = extractCodeGroups(markdown)
    expect(groups).toHaveLength(1)
    expect(groups[0]!.start).toBe(1)
    expect(linesOf(groups[0]!)).toEqual([1, 6, 11])
    expect([...suppressed].sort((a, b) => a - b)).toEqual([6, 11])
  })

  it('does not group across a non-blank prose line', () => {
    const markdown = lines([
      '```bash',
      'a',
      '```',
      '',
      'Then run the Python client:',
      '',
      '```python',
      'b',
      '```',
    ])

    const { groups, suppressed } = extractCodeGroups(markdown)
    expect(groups).toEqual([])
    expect(suppressed.size).toBe(0)
  })

  it('finds two separate groups and handles content after them', () => {
    const markdown = lines([
      '## Setup', // 1
      '', // 2
      '```bash', // 3
      'curl https://gateway.rayucode.com/v1/models', // 4
      '```', // 5
      '', // 6
      '```python', // 7
      'print("hi")', // 8
      '```', // 9
      '', // 10
      'The same request in Node.js:', // 11
      '', // 12
      '```ts', // 13
      'const x = 1', // 14
      '```', // 15
      '', // 16
      '```json', // 17
      '{"ok":true}', // 18
      '```', // 19
      '', // 20
      'That is all.', // 21
    ])

    const { groups, suppressed } = extractCodeGroups(markdown)
    expect(groups).toHaveLength(2)
    expect(groups.map((group) => group.start)).toEqual([3, 13])
    expect(groups.map(linesOf)).toEqual([
      [3, 7],
      [13, 17],
    ])
    expect([...suppressed].sort((a, b) => a - b)).toEqual([7, 17])
  })

  it('reports the 1-based line of the opening fence, not the body', () => {
    const markdown = lines([
      'Intro', // 1
      '', // 2
      '```bash', // 3
      'a', // 4
      '```', // 5
      '', // 6
      '```python', // 7
      'b', // 8
      '```', // 9
    ])
    const { groups } = extractCodeGroups(markdown)
    expect(groups).toHaveLength(1)
    expect(groups[0]!.start).toBe(3)
  })
})

describe('codeLangLabel', () => {
  it('maps shell families to cURL', () => {
    for (const lang of ['bash', 'sh', 'shell']) {
      expect(codeLangLabel(lang)).toBe('cURL')
    }
  })

  it('maps Python aliases', () => {
    for (const lang of ['python', 'py']) {
      expect(codeLangLabel(lang)).toBe('Python')
    }
  })

  it('maps Node and JavaScript aliases', () => {
    for (const lang of ['ts', 'typescript', 'js']) {
      expect(codeLangLabel(lang)).toBe('Node.js')
    }
  })

  it('maps JSON', () => {
    expect(codeLangLabel('json')).toBe('JSON')
  })

  it('falls back to Code for an empty language and uppercases unknown ones', () => {
    expect(codeLangLabel('')).toBe('Code')
    expect(codeLangLabel('rust')).toBe('RUST')
  })
})
