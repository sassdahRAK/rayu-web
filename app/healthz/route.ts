export const dynamic = 'force-dynamic'
export function GET(): Response {
  return Response.json({ status: 'ok', service: 'rayu-web' }, { headers: { 'cache-control': 'no-store' } })
}
