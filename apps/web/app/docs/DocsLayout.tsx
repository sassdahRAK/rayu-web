import React from 'react'
import Link from 'next/link'

export interface DocItem {
  slug: string
  filename: string
  title: string
}

export default function DocsLayout({
  children,
  docs,
  activeSlug,
}: {
  children: React.ReactNode
  docs: DocItem[]
  activeSlug: string
}) {
  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      {/* Sidebar */}
      <aside className="w-[300px] shrink-0 sticky top-16 h-[calc(100vh-64px)] overflow-y-auto border-r border-[color:var(--border)] bg-[rgba(3,5,7,0.4)] backdrop-blur-[8px] px-8 py-10">
        <div className="mb-8 flex items-center gap-2 font-[Orbitron,sans-serif] text-[0.85rem] font-bold uppercase tracking-[2px] text-[color:var(--green)]">
          <span className="h-[6px] w-[6px] rounded-full bg-[color:var(--green)] shadow-[0_0_6px_var(--green)]" />
          Documentation
        </div>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {docs.map(doc => {
            const isActive = doc.slug === activeSlug
            return (
              <li key={doc.slug}>
                <Link
                  href={`/docs/${doc.slug}`}
                  className={`block rounded-md border-l-2 px-3 py-2 text-[0.9rem] no-underline transition-all duration-200 ${
                    isActive
                      ? 'border-[color:var(--green)] bg-[rgba(0,255,136,0.06)] font-semibold text-white'
                      : 'border-transparent font-normal text-[color:var(--text)]'
                  }`}
                >
                  {doc.title}
                </Link>
              </li>
            )
          })}
        </ul>
      </aside>

      {/* Content Area */}
      <main className="max-w-[960px] grow overflow-y-auto px-16 pb-20 pt-12">
        <div className="relative z-10">
          {children}
        </div>
      </main>
    </div>
  )
}
