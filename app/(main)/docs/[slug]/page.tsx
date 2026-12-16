import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import DocsLayout from '../DocsLayout'
import DocsRenderer from '../DocsRenderer'
import { getDocs, getDocsState } from '../getDocs'
import { docTitle } from '../docsNav'
import { isDocsBuildPhase } from '@/lib/docsSource'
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
  const { available, docs, manifest } = await getDocsState()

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

  const url = `https://rayucode.com/docs/${encodeURIComponent(doc.slug)}`
  const description = `Read the ${doc.title} guide in the Rayu documentation.`

  return {
    title: doc.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${doc.title} | Rayu Documentation`,
      description,
      url,
    },
  }
}

export default async function DocSlugPage({ params }: PageProps) {
  const { slug } = await params
  const { available, docs, files, manifest } = await getDocsState()

  if (!available) {
    if (!isDocsBuildPhase()) {
      throw new Error(`RayuCode-Docs snapshot unavailable while rendering /docs/${slug}`)
    }
    return (
      <DocsLayout docs={[]} activeSlug={slug}>
        <p className={s.lede}>
          This documentation page could not be fetched from GitHub right now. Please refresh in a moment or view{' '}
          <a href="https://github.com/Rayu-Code/RayuCode-Docs" target="_blank" rel="noopener noreferrer" className={s.link}>
            Rayu-Code/RayuCode-Docs
          </a>
          .
        </p>
        <div className={s.startRow}>
          <Link href="/docs" className="hbtn hbtn-white">Back to docs home</Link>
        </div>
      </DocsLayout>
    )
  }

  const content = files.get(slug)
  if (!content) {
    notFound()
  }

  return (
    <DocsLayout docs={docs} activeSlug={slug} content={content} manifest={manifest}>
      {/* The page header shows the title, so the markdown's own H1 is hidden. */}
      <DocsRenderer content={content} hideTitle />
    </DocsLayout>
  )
}
