import { NextResponse } from 'next/server'
import { buildSearchEntries, getDocsSnapshot } from '@/lib/docsSource'
import { getDocsState } from '@/app/(main)/docs/getDocs'
import { buildKhmerSearchEntries } from '@/app/(main)/docs/kmSearch'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request): Promise<Response> {
  const lang = new URL(request.url).searchParams.get('lang')
  if (lang === 'km') {
    const { available, docs, files, manifest } = await getDocsState()
    if (!available) {
      return NextResponse.json({ error: 'docs_unavailable' }, { status: 503 })
    }
    return NextResponse.json(buildKhmerSearchEntries(files, docs, manifest))
  }

  const snapshot = await getDocsSnapshot()
  if (!snapshot) {
    return NextResponse.json({ error: 'docs_unavailable' }, { status: 503 })
  }
  return NextResponse.json(buildSearchEntries(snapshot))
}
