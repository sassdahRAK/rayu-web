import { NextResponse } from 'next/server'
import { getLatestChangelogVersion } from '@/lib/version'

export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  const version = await getLatestChangelogVersion()
  return NextResponse.json(
    { version },
    {
      headers: {
        'cache-control': 'public, max-age=60, s-maxage=300',
      },
    },
  )
}
