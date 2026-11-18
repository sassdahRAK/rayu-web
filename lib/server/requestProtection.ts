import { BlockList, isIP } from 'node:net'

let trustCache: { cidrs: string; list: BlockList } | undefined

/** App ports must be private: Traefik appends the actual peer to X-Forwarded-For. */
export function forwardedClientIp(headers: Headers, cidrs = process.env.RAYU_TRUSTED_PROXY_CIDRS ?? ''): string {
  const trusted = trustCache?.cidrs === cidrs ? trustCache.list : new BlockList()
  if (trustCache?.cidrs !== cidrs) for (const entry of cidrs.split(',').map(s => s.trim()).filter(Boolean)) {
    const [ip, prefix] = entry.split('/')
    const family = isIP(ip)
    if (!family) throw new Error('Invalid RAYU_TRUSTED_PROXY_CIDRS')
    trusted.addSubnet(ip, prefix === undefined ? (family === 4 ? 32 : 128) : Number(prefix), family === 4 ? 'ipv4' : 'ipv6')
  }
  trustCache = { cidrs, list: trusted }
  const chain = headers.get('x-forwarded-for')?.split(',').slice(-32).map(v => v.trim()) ?? []
  let current = 'unknown'
  for (let i = chain.length - 1; i >= 0; i -= 1) {
    let ip = chain[i]
    if (ip.toLowerCase().startsWith('::ffff:')) ip = ip.slice(7)
    const family = isIP(ip)
    if (!family) break
    current = ip
    if (!trusted.check(ip, family === 4 ? 'ipv4' : 'ipv6')) break
  }
  if (isIP(current) === 6) {
    const parts = new URL(`http://[${current}]/`).hostname.slice(1, -1).split('::')
    const left = parts[0].split(':').filter(Boolean)
    const right = (parts[1] ?? '').split(':').filter(Boolean)
    const full = parts.length === 2 ? [...left, ...Array(8-left.length-right.length).fill('0'), ...right] : left
    return full.slice(0,4).map(x => Number.parseInt(x,16).toString(16)).join(':') + '::/64'
  }
  return current
}

interface Bucket { tokens: number; at: number }
const buckets = new Map<string, Bucket>()
let aggregate: Bucket = { tokens: 500, at: Date.now() }
function take(b: Bucket, rate: number, burst: number, now: number): boolean {
  b.tokens = Math.min(burst, b.tokens + Math.max(0, now-b.at)*rate/1000); b.at = now
  if (b.tokens < 1) return false
  b.tokens -= 1; return true
}
export function allowWebsiteRequest(headers: Headers, now = Date.now()): boolean {
  if (!take(aggregate, 500, 500, now)) return false
  const ip = forwardedClientIp(headers)
  let b = buckets.get(ip)
  if (!b) {
    if (buckets.size >= 10_000) buckets.delete(buckets.keys().next().value!)
    b = { tokens: 100, at: now }; buckets.set(ip,b)
  }
  return take(b,20,100,now)
}

let supportInFlight = 0
export function takeSupportSlot(): (() => void) | null {
  if (supportInFlight >= 4) return null
  supportInFlight += 1
  let released = false
  return () => { if (!released) { released = true; supportInFlight -= 1 } }
}

export async function readSmallJson(request: Request, maxBytes = 64 * 1024): Promise<unknown> {
  if (Number(request.headers.get('content-length')) > maxBytes) throw new RangeError('body too large')
  const reader = request.body?.getReader()
  if (!reader) throw new SyntaxError('missing body')
  const chunks: Uint8Array[] = []
  let total = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const timedOut = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('body timeout')), 5000) })
    for (;;) {
      const { value, done } = await Promise.race([reader.read(), timedOut])
      if (done) break
      total += value.byteLength
      if (total > maxBytes) throw new RangeError('body too large')
      chunks.push(value)
    }
    const joined = new Uint8Array(total)
    let at = 0
    for (const chunk of chunks) { joined.set(chunk,at); at += chunk.byteLength }
    return JSON.parse(new TextDecoder().decode(joined))
  } finally {
    clearTimeout(timer)
    void reader.cancel().catch(() => {})
  }
}
