'use client'

import React, { useMemo, useState } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { createSlugger, extractHeadings, resolveDocHref, resolveDocImageSrc, stripTitleKhan } from './docText'
import BrandMark from '../components/BrandMark'
import { useRelayLang } from '../components/relayLang'
import { brandLogo } from '@/lib/brandLogo'
import { codeLangLabel, extractCodeGroups, type DocCodeBlock } from '@/lib/docsCodeGroups'
import s from './docs.module.css'

/**
 * Long inline code in a table cell (URLs, paths) may wrap only after "/", "." or "?",
 * never inside a word, so `https://api.openai.com/v1` breaks as `https://api.openai.com/` + `v1`.
 */
function breakable(node: React.ReactNode): React.ReactNode {
  if (!React.isValidElement<{ children?: React.ReactNode }>(node) || (node.type !== 'code' && node.type !== InlineCode)) return node
  const text = toText(node.props.children)
  if (text.length < 24 || !/[/.?]/.test(text)) return node
  const pieces = text.split(/(?<=[/.?])/)
  return React.cloneElement(node, {}, pieces.flatMap((p, i) => (i ? [<wbr key={i} />, p] : [p])))
}

/** Flattens rendered heading children to plain text for the anchor id. */
function toText(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(toText).join('')
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return toText(node.props.children)
  return ''
}

/** Drops the Khmer full stop from heading text nodes, keeping inline spacing intact. */
function stripKhanNodes(node: React.ReactNode): React.ReactNode {
  if (typeof node === 'string') return node.replace(/។/g, '')
  if (Array.isArray(node)) return React.Children.map(node, stripKhanNodes)
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && node.props.children != null) {
    return React.cloneElement(node, {}, stripKhanNodes(node.props.children))
  }
  return node
}

function CopyButton({ text }: { text: string }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable (insecure context or denied) */
    }
  }
  return (
    <button
      type="button"
      className={`copy ${s.copyBtn}`}
      onClick={copy}
      aria-label={copied ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លងកូដ' : 'Copy code'}
    >
      <span aria-live="polite">
        {copied ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}
      </span>
    </button>
  )
}

/**
 * Inline code (model ids, the API key placeholder) is click-to-copy. Fenced
 * blocks arrive here too, but the `pre` renderer discards this child and draws
 * its own `<code>`, so only inline code is interactive.
 */
function InlineCode({ children, className }: React.ComponentProps<'code'>) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [copied, setCopied] = useState(false)
  const text = toText(children)
  const fenced = typeof className === 'string' && /(?:^|\s)language-[\w-]+/.test(className)
  if (fenced) return <code className={className}>{children}</code>

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      /* clipboard unavailable (insecure context or denied) */
    }
  }

  return (
    <code
      className={`${className ? `${className} ` : ''}${s.inlineCopy}${copied ? ` ${s.inlineCopied}` : ''}`}
      role="button"
      tabIndex={0}
      title={copied ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចុចដើម្បីចម្លង' : 'Click to copy'}
      aria-label={copied ? (km ? 'បានចម្លង' : 'Copied') : km ? `ចម្លង ${text}` : `Copy ${text}`}
      onClick={copy}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          void copy()
        }
      }}
    >
      {children}
    </code>
  )
}

/** One tabbed panel for a run of adjacent distinct-language snippets. */
function CodeTabs({ blocks }: { blocks: DocCodeBlock[] }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [active, setActive] = useState(0)
  const baseId = React.useId()
  const current = blocks[Math.min(active, blocks.length - 1)]!

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next = event.key === 'ArrowRight' ? (index + 1) % blocks.length : (index - 1 + blocks.length) % blocks.length
    setActive(next)
    const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    tabs?.[next]?.focus()
  }

  return (
    <div className={s.codeTabs}>
      <div
        className={s.tabList}
        role="tablist"
        aria-label={km ? 'ជ្រើសរើសភាសាឧទាហរណ៍កូដ' : 'Choose code example language'}
      >
        {blocks.map((block, index) => (
          <button
            key={block.line}
            type="button"
            role="tab"
            id={`${baseId}-tab-${index}`}
            aria-selected={index === active}
            aria-controls={`${baseId}-panel`}
            className={s.tab}
            onClick={() => setActive(index)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
          >
            {codeLangLabel(block.lang)}
          </button>
        ))}
      </div>
      <div className={s.tabPanel} role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${active}`}>
        <pre tabIndex={0}>
          <code className={`language-${current.lang}`}>{current.code}</code>
        </pre>
        {/* Same rail as the plain block: one element so the label and Copy cannot
            straddle scrolled text, opaque so nothing shows through. */}
        <div className={s.codeTools}>
          <span className={s.lang}>{codeLangLabel(current.lang)}</span>
          <CopyButton text={current.code} />
        </div>
      </div>
    </div>
  )
}

/** Splits a changelog heading like "2.2.17 - 2026-10-17 (Beta)" into version and the rest. */
function splitRelease(text: string): [string, string] | null {
  const m = /^\s*v?(\d+\.\d+(?:\.\d+)?\S*)\s+[-–—]\s+(.+)$/.exec(text)
  return m ? [m[1], m[2]] : null
}

function buildComponents(
  variant: 'docs' | 'changelog',
  content: string,
  km: boolean,
  byLine: Map<number, string>,
): Components {
  // Ids are fixed per source line so server and client renders agree.
  const fallback = createSlugger()
  // Tabbed snippets are grouped by the opening-fence line, like headings.
  const { groups, suppressed } = extractCodeGroups(content)
  const groupByStart = new Map(groups.map((group) => [group.start, group]))

  const heading = (Tag: 'h1' | 'h2' | 'h3' | 'h4', cls: string) => {
    function MdHeading({ children, node }: { children?: React.ReactNode; node?: { position?: { start: { line: number } } } }) {
      const text = toText(children)
      const cleanText = km ? stripTitleKhan(text) : text
      const line = node?.position?.start.line
      const id = (line !== undefined && byLine.get(line)) || fallback(cleanText)
      if (variant === 'changelog' && Tag === 'h2') {
        const rel = splitRelease(cleanText)
        if (rel) {
          return (
            <h2 id={id} className={`${cls} ${s.release}`}>
              <span className={s.ver}>{rel[0]}</span>
              <span className={s.date}>{rel[1]}</span>
              <a href={`#${id}`} className={s.anchor} aria-label={km ? `តំណទៅ ${rel[0]}` : `Link to ${rel[0]}`}>#</a>
            </h2>
          )
        }
      }
      return (
        <Tag id={id} className={cls}>
          {km ? stripKhanNodes(children) : children}
          <a
            href={`#${id}`}
            className={s.anchor}
            aria-label={km ? `តំណទៅផ្នែក ${cleanText}` : `Link to section ${text}`}
          >
            #
          </a>
        </Tag>
      )
    }
    return MdHeading
  }

  return {
    h1: heading('h1', s.h1),
    h2: heading('h2', s.h2),
    h3: heading('h3', s.h3),
    h4: heading('h4', s.h4),
    a: ({ children, href }) => {
      // Relative markdown links point at the matching docs page (or /docs, /changelog), preserving #fragments.
      const resolvedHref = resolveDocHref(href)
      const external = !!resolvedHref && /^https?:\/\//.test(resolvedHref)
      return (
        <a
          href={resolvedHref}
          className={s.link}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {children}
        </a>
      )
    },
    code: InlineCode,
    pre: ({ children, node }) => {
      // A run of adjacent, distinct-language blocks renders once, as tabs.
      const line = node?.position?.start.line
      if (line !== undefined) {
        const group = groupByStart.get(line)
        if (group) return <CodeTabs blocks={group.blocks} />
        if (suppressed.has(line)) return null
      }
      // The fenced block's <code> child carries the language class and raw text.
      const child = React.Children.toArray(children)[0]
      const props = React.isValidElement<{ className?: string; children?: React.ReactNode }>(child) ? child.props : {}
      const lang = /language-([\w-]+)/.exec(props.className || '')?.[1]
      const code = toText(props.children).replace(/\n$/, '')
      return (
        <div className={s.codeBlock}>
          <pre tabIndex={0}>
            <code className={props.className}>{code}</code>
          </pre>
          {/* The language label and Copy are ONE element so they can never
              straddle scrolled text (see `.codeTools`): at wide widths it is an
              opaque rail over the block's right edge, and at <=640 it becomes a
              strip above the code. */}
          <div className={s.codeTools}>
            {lang && <span className={s.lang}>{lang}</span>}
            <CopyButton text={code} />
          </div>
        </div>
      )
    },
    table: ({ children }) => (
      <div className={s.tableWrap}>
        <table className={s.table}>{children}</table>
      </div>
    ),
    tr: ({ children }) => <tr className={s.tr}>{children}</tr>,
    th: ({ children, style }) => <th className={s.th} style={style}>{children}</th>,
    td: ({ children, style }) => {
      const parts = React.Children.toArray(children).filter((c) => !(typeof c === 'string' && !c.trim()))
      const only = parts.length === 1 && React.isValidElement<{ children?: React.ReactNode }>(parts[0]) && (parts[0].type === 'code' || parts[0].type === InlineCode) ? toText(parts[0].props.children) : null
      // A cell that is just a provider or model id (`openai`, `deepseek-v4-pro`) gets its logo.
      if (only && /^[a-z0-9][a-z0-9.-]*$/i.test(only) && brandLogo(only)) {
        return (
          <td className={`${s.td} ${s.idCell}`} style={style}>
            <span className={s.idWrap}><BrandMark of={only} />{children}</span>
          </td>
        )
      }
      return <td className={s.td} style={style}>{React.Children.map(children, breakable)}</td>
    },
    blockquote: ({ children }) => <blockquote className={s.quote}>{children}</blockquote>,
    // eslint-disable-next-line @next/next/no-img-element -- markdown images have unknown sizes
    img: ({ src, alt, title }) => <img className={s.img} src={resolveDocImageSrc(typeof src === 'string' ? src : undefined)} alt={alt ?? ''} title={title} loading="lazy" />,
  }
}

/** Drops the markdown's own leading H1, keeping its line breaks so heading ids/code lines stay stable. */
function stripLeadingTitle(markdown: string): string {
  return markdown.replace(/^(?:[ \t]*\r?\n)*#[ \t]+[^\r\n]*(?:\r?\n|$)/, (match) =>
    '\n'.repeat((match.match(/\n/g) ?? []).length),
  )
}

export default function DocsRenderer({
  content,
  contentKm,
  variant = 'docs',
  hideTitle = false,
}: {
  content: string
  contentKm?: string
  variant?: 'docs' | 'changelog'
  hideTitle?: boolean
}) {
  const [lang] = useRelayLang()
  // The page header already renders the single <h1>. Drop the markdown's own
  // leading heading from the tree (keeping its line breaks so heading ids and
  // code-fence line numbers stay stable) instead of hiding a duplicate h1 in CSS.
  const sourceEn = useMemo(
    () => (hideTitle ? stripLeadingTitle(content) : content),
    [content, hideTitle],
  )
  const sourceKm = useMemo(
    () => (contentKm ? (hideTitle ? stripLeadingTitle(contentKm) : contentKm) : undefined),
    [contentKm, hideTitle],
  )
  const useKm = lang === 'km' && Boolean(sourceKm)

  const components = useMemo(() => {
    const enHeads = extractHeadings(sourceEn)
    if (!useKm || !sourceKm) {
      return buildComponents(variant, sourceEn, false, new Map(enHeads.map((h) => [h.line, h.id])))
    }
    // Khmer headings keep the original heading ids by order, so deep links and
    // search results never change when the reader switches language.
    const kmHeads = extractHeadings(sourceKm)
    const idByLine = new Map<number, string>()
    kmHeads.forEach((h, index) => {
      idByLine.set(h.line, enHeads[index]?.id ?? h.id)
    })
    return buildComponents(variant, sourceKm, true, idByLine)
  }, [variant, sourceEn, sourceKm, useKm])

  return (
    <div
      className={`${s.md}${variant === 'changelog' ? ` ${s.changelog}` : ''}${hideTitle ? ` ${s.noTitle}` : ''}`}
      lang={useKm ? 'km' : undefined}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {useKm && sourceKm ? sourceKm : sourceEn}
      </ReactMarkdown>
    </div>
  )
}
