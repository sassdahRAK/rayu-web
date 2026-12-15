import { NextResponse } from 'next/server'
import { buildSearchEntries, getDocsSnapshot } from '@/lib/docsSource'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  const snapshot = await getDocsSnapshot()
  if (!snapshot) {
    return NextResponse.json({ error: 'docs_unavailable' }, { status: 503 })
  }
  return NextResponse.json(buildSearchEntries(snapshot))
}
