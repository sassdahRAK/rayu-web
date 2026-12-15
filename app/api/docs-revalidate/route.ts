import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { clearDocsSourceCache } from '@/lib/docsSource'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function isAuthorized(authHeader: string | null, secret: string): boolean {
  if (!authHeader) return false
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim())
  if (!match) return false
  const expected = Buffer.from(secret, 'utf8')
  const provided = Buffer.from(match[1], 'utf8')
  if (expected.length !== provided.length) return false
  return crypto.timingSafeEqual(expected, provided)
}

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.DOCS_REVALIDATE_SECRET?.trim()
  if (!secret) {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 })
  }
  if (!isAuthorized(request.headers.get('authorization'), secret)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  clearDocsSourceCache()
  revalidatePath('/docs', 'layout')
  revalidatePath('/changelog')
  revalidatePath('/sitemap.xml')
  revalidatePath('/')

  return NextResponse.json({ ok: true })
}
