import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import DocsLayout from '../DocsLayout'
import DocsRenderer from '../DocsRenderer'
import ChapterFlows from '../ChapterFlows'
import LocalText from '../../components/LocalText'
import { extractHeadings, githubDocFileUrl } from '../docText'
import { getDocs, getDocsState } from '../getDocs'
import { docTitle } from '../docsNav'
import { getKhmerDoc } from '../kmDocs'
import { docSummary } from '@/lib/docSummary'
import { isDocsBuildPhase } from '@/lib/docsSource'
import { pageMetadata } from '@/lib/pageMetadata'
import s from '../docs.module.css'

interface PageProps {
  params: Promise<{
    slug: string
  }>
}

export const revalidate = 300

export async function generateStaticParams() {
  try {
    return (await getDocs()).map((doc) => ({
      slug: doc.slug,
    }))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const { available, docs, files, manifest } = await getDocsState()

  if (!available) {
    return {
      title: 'Documentation',
      description: 'Rayu documentation is temporarily unavailable.',
      robots: { index: false, follow: false },
    }
  }

  const found = docs.find((item) => item.slug === slug)
  const doc = found && { ...found, title: docTitle(found.slug, found.title, manifest) }

  if (!doc) {
    return {
      title: 'Document Not Found',
      robots: { index: false, follow: false },
    }
  }

  return pageMetadata({
    title: `${doc.title} | RayuCode docs`,
    description: docSummary(files.get(doc.slug) ?? '') || `${doc.title} in RayuCode.`,
    path: `/docs/${encodeURIComponent(doc.slug)}`,
    fullTitle: true,
  })
}

export default async function DocSlugPage({ params }: PageProps) {
  const { slug } = await params
  const { available, docs, files, manifest, source, searchFallback } = await getDocsState()

  if (!available) {
    if (!isDocsBuildPhase()) {
      throw new Error(`RayuCode-Docs snapshot unavailable while rendering /docs/${slug}`)
    }
    return (
      <DocsLayout docs={[]} activeSlug={slug} source="none">
        <p className={s.lede}>
          <LocalText
            en="Couldn’t load this document right now. You can read it directly on GitHub."
            km="មិនអាចផ្ទុកឯកសារនេះបានទេនៅពេលនេះ។ អ្នកអាចអានវាដោយផ្ទាល់នៅលើ GitHub។"
          />
        </p>
        <div className={s.startRow}>
          <a
            href={githubDocFileUrl(slug)}
            target="_blank"
            rel="noopener noreferrer"
            className={s.btnPrimary}
          >
            <LocalText en="Read on GitHub" km="អាននៅលើ GitHub" />
          </a>
          <Link href="/docs" className={s.btnSecondary}>
            <LocalText en="Docs home" km="ទំព័រដើមឯកសារ" />
          </Link>
        </div>
      </DocsLayout>
    )
  }

  const content = files.get(slug)
  if (!content) {
    notFound()
  }

  const contentKm = getKhmerDoc(slug)
  const enHeads = extractHeadings(content)
  const kmHeads = contentKm ? extractHeadings(contentKm) : []
  // Heading ids stay the English ones (matched by order) so anchors and
  // deep links keep working in both languages.
  const toc = enHeads
    .map((h, index) => ({ ...h, textKm: kmHeads[index]?.text }))
    .filter((h) => h.depth === 2 || h.depth === 3)

  return (
    <DocsLayout
      docs={docs}
      activeSlug={slug}
      content={content}
      contentKm={contentKm}
      toc={toc}
      manifest={manifest}
      source={source}
      searchFallback={searchFallback}
      flow={<ChapterFlows slug={slug} />}
    >
      {/* The page header shows the title, so the markdown's own H1 is hidden. */}
      <DocsRenderer content={content} contentKm={contentKm} hideTitle />
    </DocsLayout>
  )
}
