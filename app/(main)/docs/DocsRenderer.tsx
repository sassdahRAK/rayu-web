'use client'

import React, { useMemo, useState } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { createSlugger, extractHeadings } from './DocsLayout'
import BrandMark from '../components/BrandMark'
import { brandLogo } from '@/lib/brandLogo'
import s from './docs.module.css'

/**
 * Long inline code in a table cell (URLs, paths) may wrap only after "/", "." or "?",
 * never inside a word, so `https://api.openai.com/v1` breaks as `https://api.openai.com/` + `v1`.
 */
function breakable(node: React.ReactNode): React.ReactNode {
  if (!React.isValidElement<{ children?: React.ReactNode }>(node) || node.type !== 'code') return node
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

function CopyButton({ text }: { text: string }) {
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
    <button type="button" className={`copy ${s.copyBtn}`} onClick={copy} aria-label={copied ? 'Copied' : 'Copy code'}>
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

/** Splits a changelog heading like "2.2.17 - 2026-10-17 (Beta)" into version and the rest. */
function splitRelease(text: string): [string, string] | null {
  const m = /^\s*v?(\d+\.\d+(?:\.\d+)?\S*)\s+[-–—]\s+(.+)$/.exec(text)
  return m ? [m[1], m[2]] : null
}

function buildComponents(variant: 'docs' | 'changelog', content: string): Components {
  // Ids are fixed per source line so server and client renders agree.
  const byLine = new Map(extractHeadings(content).map((h) => [h.line, h.id]))
  const fallback = createSlugger()

  const heading = (Tag: 'h1' | 'h2' | 'h3' | 'h4', cls: string) => {
    function MdHeading({ children, node }: { children?: React.ReactNode; node?: { position?: { start: { line: number } } } }) {
      const text = toText(children)
      const line = node?.position?.start.line
      const id = (line !== undefined && byLine.get(line)) || fallback(text)
      if (variant === 'changelog' && Tag === 'h2') {
        const rel = splitRelease(text)
        if (rel) {
          return (
            <h2 id={id} className={`${cls} ${s.release}`}>
              <span className={s.ver}>{rel[0]}</span>
              <span className={s.date}>{rel[1]}</span>
              <a href={`#${id}`} className={s.anchor} aria-label={`Link to ${rel[0]}`}>#</a>
            </h2>
          )
        }
      }
      return (
        <Tag id={id} className={cls}>
          {children}
          <a href={`#${id}`} className={s.anchor} aria-label={`Link to section ${text}`}>#</a>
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
      // Relative markdown links point at the matching docs page.
      let resolvedHref = href
      if (href && href.endsWith('.md') && !href.startsWith('http')) {
        resolvedHref = `/docs/${href.replace(/\.md$/, '')}`
      }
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
    pre: ({ children }) => {
      // The fenced block's <code> child carries the language class and raw text.
      const child = React.Children.toArray(children)[0]
      const props = React.isValidElement<{ className?: string; children?: React.ReactNode }>(child) ? child.props : {}
      const lang = /language-([\w-]+)/.exec(props.className || '')?.[1]
      const code = toText(props.children).replace(/\n$/, '')
      return (
        <div className={s.codeBlock}>
          {lang && <span className={s.lang}>{lang}</span>}
          <pre tabIndex={0}>
            <code className={props.className}>{code}</code>
          </pre>
          <CopyButton text={code} />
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
      const only = parts.length === 1 && React.isValidElement<{ children?: React.ReactNode }>(parts[0]) && parts[0].type === 'code' ? toText(parts[0].props.children) : null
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
    img: ({ src, alt, title }) => <img className={s.img} src={typeof src === 'string' ? src : undefined} alt={alt ?? ''} title={title} loading="lazy" />,
  }
}

export default function DocsRenderer({ content, variant = 'docs', hideTitle = false }: { content: string; variant?: 'docs' | 'changelog'; hideTitle?: boolean }) {
  const components = useMemo(() => buildComponents(variant, content), [variant, content])
  return (
    <div className={`${s.md}${variant === 'changelog' ? ` ${s.changelog}` : ''}${hideTitle ? ` ${s.noTitle}` : ''}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  )
}
