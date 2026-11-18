import { forwardedClientIp, readSmallJson, takeSupportSlot } from './requestProtection'

it('walks only configured trusted proxy hops', () => {
  const headers = new Headers({ 'x-forwarded-for': '1.1.1.1, 203.0.113.9, 172.64.1.2' })
  expect(forwardedClientIp(headers, '172.64.0.0/13')).toBe('203.0.113.9')
  expect(forwardedClientIp(new Headers({ 'cf-connecting-ip': '1.1.1.1' }))).toBe('unknown')
  expect(forwardedClientIp(new Headers({ 'x-forwarded-for': '::ffff:203.0.113.9' }))).toBe('203.0.113.9')
})

it('bounds chunked bodies without relying on Content-Length', async () => {
  let cancelled = false
  const body = new ReadableStream<Uint8Array>({
    pull(controller) { controller.enqueue(new Uint8Array(1024)) },
    cancel() { cancelled = true },
  })
  const req = new Request('http://localhost/api/support-chat', { method: 'POST', body, duplex: 'half' } as RequestInit)
  await expect(readSmallJson(req, 2048)).rejects.toThrow(RangeError)
  expect(cancelled).toBe(true)
})

it('keeps chat concurrency slots until released and makes release idempotent', () => {
  const release = Array.from({ length: 4 }, () => takeSupportSlot()!)
  expect(takeSupportSlot()).toBeNull()
  release[0](); release[0]()
  const next = takeSupportSlot()
  expect(next).not.toBeNull()
  expect(takeSupportSlot()).toBeNull()
  next!(); release.slice(1).forEach(r => r())
})
