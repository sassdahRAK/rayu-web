'use client'

import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const markdownComponents = {
  h1: ({ children, ...props }: any) => (
    <h1
      className="text-[2.25rem] font-black font-['Orbitron',sans-serif] text-white mt-4 mb-6 border-b border-[var(--border)] pb-2 tracking-[-0.02em]"
      {...props}
    >
      {children}
    </h1>
  ),
  h2: ({ children, ...props }: any) => (
    <h2
      className="text-[1.6rem] font-bold font-['Orbitron',sans-serif] text-[var(--green)] mt-10 mb-4"
      {...props}
    >
      {children}
    </h2>
  ),
  h3: ({ children, ...props }: any) => (
    <h3
      className="text-[1.2rem] font-semibold font-['Orbitron',sans-serif] text-white mt-8 mb-3"
      {...props}
    >
      {children}
    </h3>
  ),
  p: ({ children, ...props }: any) => (
    <p
      className="text-base leading-[1.7] text-[var(--text)] mb-5 font-['Inter',sans-serif]"
      {...props}
    >
      {children}
    </p>
  ),
  a: ({ children, href, ...props }: any) => {
    // If the link is a relative markdown link, let's rewrite it to point to the correct docs page
    let resolvedHref = href
    if (href && href.endsWith('.md') && !href.startsWith('http')) {
      resolvedHref = `/docs/${href.replace(/\.md$/, '')}`
    }
    return (
      <a
        href={resolvedHref}
        className="text-[var(--green)] no-underline border-b border-dashed border-[var(--green)] transition-opacity duration-200 hover:opacity-80"
        {...props}
      >
        {children}
      </a>
    )
  },
  ul: ({ children, ...props }: any) => (
    <ul className="pl-6 mb-5 list-disc" {...props}>
      {children}
    </ul>
  ),
  ol: ({ children, ...props }: any) => (
    <ol className="pl-6 mb-5 list-decimal" {...props}>
      {children}
    </ol>
  ),
  li: ({ children, ...props }: any) => (
    <li className="mb-2 text-[var(--text)] text-base leading-[1.6]" {...props}>
      {children}
    </li>
  ),
  code: ({ className, children, ...props }: any) => {
    const match = /language-(\w+)/.exec(className || '')
    const isInline = !match
    const codeString = String(children).replace(/\n$/, '')

    if (isInline) {
      return (
        <code
          className="font-['DM_Mono',monospace] bg-[rgba(255,255,255,0.06)] text-[var(--green)] px-1.5 py-0.5 rounded text-[0.9rem]"
          {...props}
        >
          {codeString}
        </code>
      )
    }

    return (
      <pre className="bg-[var(--bg3)] border border-[var(--border)] rounded-lg p-5 overflow-x-auto mb-6">
        <code
          className={`font-['DM_Mono',monospace] text-[var(--green)] text-[0.9rem] leading-[1.5] bg-transparent p-0 ${className || ''}`}
          {...props}
        >
          {codeString}
        </code>
      </pre>
    )
  },
  table: ({ children, ...props }: any) => (
    <div className="overflow-x-auto mb-6">
      <table
        className="w-full [border-collapse:separate] border-spacing-0 bg-[var(--bg2)] border border-[var(--border)] rounded-lg overflow-hidden"
        {...props}
      >
        {children}
      </table>
    </div>
  ),
  thead: ({ children, ...props }: any) => (
    <thead className="bg-[var(--bg3)]" {...props}>
      {children}
    </thead>
  ),
  tbody: ({ children, ...props }: any) => (
    <tbody {...props}>
      {children}
    </tbody>
  ),
  tr: ({ children, ...props }: any) => (
    <tr className="border-b border-[var(--border)]" {...props}>
      {children}
    </tr>
  ),
  th: ({ children, ...props }: any) => (
    <th
      className="px-4 py-3 text-left text-[var(--text)] font-['Orbitron',sans-serif] text-[0.8rem] tracking-[1px] font-semibold uppercase border-b border-[var(--border)]"
      {...props}
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }: any) => (
    <td
      className="px-4 py-3 text-[0.9rem] text-[var(--text)] border-b border-[var(--border)]"
      {...props}
    >
      {children}
    </td>
  ),
  blockquote: ({ children, ...props }: any) => (
    <blockquote
      className="border-l-4 border-[var(--green)] pl-4 mx-0 mt-6 mb-6 bg-[rgba(0,255,136,0.02)] rounded-r pt-2 pb-2"
      {...props}
    >
      {children}
    </blockquote>
  ),
}

export default function DocsRenderer({ content }: { content: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
      {content}
    </ReactMarkdown>
  )
}
