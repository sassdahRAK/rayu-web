import Redis from 'ioredis'
import { createHash } from 'node:crypto'
import type { LimitResult } from './rateLimit'
import { consumeGlobal } from './rateLimit'

let client: Redis | undefined
let connecting: Promise<void> | undefined
export const SUPPORT_QUOTA_SCRIPT = `
local t=redis.call('TIME')
local now=tonumber(t[1])*1000+math.floor(tonumber(t[2])/1000)
local day=math.floor(now/86400000)
local midnight=(day+1)*86400000
local global=KEYS[1]..':'..day
local daily=KEYS[2]..':'..day
local win=KEYS[3]
local limit=tonumber(ARGV[1])
local window=tonumber(ARGV[2])
local dailycap=tonumber(ARGV[3])
local globalcap=tonumber(ARGV[4])
local g=tonumber(redis.call('GET',global) or '0')
local d=tonumber(redis.call('GET',daily) or '0')
if g>=globalcap or d>=dailycap then return {0,0,math.ceil((midnight-now)/1000),midnight} end
redis.call('ZREMRANGEBYSCORE',win,'-inf',now-window)
local count=redis.call('ZCARD',win)
if count>=limit then
 local first=redis.call('ZRANGE',win,0,0,'WITHSCORES')
 local reset=tonumber(first[2])+window
 return {0,0,math.max(1,math.ceil((reset-now)/1000)),reset}
end
redis.call('ZADD',win,now,ARGV[5])
redis.call('PEXPIRE',win,window)
redis.call('INCR',global);redis.call('PEXPIREAT',global,midnight)
redis.call('INCR',daily);redis.call('PEXPIREAT',daily,midnight)
return {1,math.min(limit-count-1,dailycap-d-1,globalcap-g-1),0,now+window}
`
function int(name: string, fallback: number): number {
  const n = Number(process.env[name]); return Number.isSafeInteger(n) && n > 0 ? n : fallback
}
async function ensureRedisClient(url: string): Promise<Redis> {
  if (!client || client.status === 'end') {
    client = new Redis(url, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 0,
      connectTimeout: int('RAYU_BOT_REDIS_CONNECT_TIMEOUT_MS', 1500),
      commandTimeout: int('RAYU_BOT_REDIS_COMMAND_TIMEOUT_MS', 1000),
      retryStrategy: () => null,
    })
    client.on('error', () => {})
    connecting = client.connect().finally(() => { connecting = undefined })
  }
  if (connecting) await connecting
  return client
}
export async function consumeSharedQuota(ip: string): Promise<LimitResult> {
  const url = process.env.RAYU_BOT_REDIS_URL || process.env.REDIS_URL
  if (!url) {
    if (process.env.NODE_ENV === 'production') throw new Error('Support quota Redis is required')
    return consumeGlobal()
  }
  const active = await ensureRedisClient(url)
  const namespace = process.env.RAYU_BOT_QUOTA_NAMESPACE || 'rl:v1:support'
  const hash = createHash('sha256').update(ip).digest('hex')
  const result = await active.eval(SUPPORT_QUOTA_SCRIPT, 3, `${namespace}:global`, `${namespace}:daily:${hash}`, `${namespace}:window:${hash}`,
    int('RAYU_BOT_IP_WINDOW_LIMIT',6), int('RAYU_BOT_IP_WINDOW_MINUTES',10)*60_000,
    int('RAYU_BOT_IP_DAILY_LIMIT',50), int('RAYU_BOT_GLOBAL_DAILY_LIMIT',int('RAYU_BOT_DAILY_LIMIT',500)), crypto.randomUUID()) as number[]
  return { ok: result[0] === 1, remaining: result[1], retryAfterSec: result[2], resetAt: result[3] }
}

export async function closeSharedQuota(): Promise<void> {
  const active = client; client = undefined; connecting = undefined
  if (active && active.status !== 'end') await active.quit().catch(() => { active.disconnect() })
}
