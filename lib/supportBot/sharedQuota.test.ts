import { describe } from '@jest/globals'
import Redis from 'ioredis'
import { consumeSharedQuota, closeSharedQuota } from './sharedQuota'

const url = process.env.RAYU_TEST_REDIS_URL
const integration = url ? describe : describe.skip
integration('shared support quota against isolated Redis', () => {
  const namespace = `rl:v1:support:test:${crypto.randomUUID()}`
  let redis: Redis
  beforeAll(() => {
    process.env.RAYU_BOT_REDIS_URL = url
    process.env.RAYU_BOT_QUOTA_NAMESPACE = namespace
    process.env.RAYU_BOT_GLOBAL_DAILY_LIMIT = '5'
    redis = new Redis(url!)
  })
  afterAll(async () => {
    const keys = await redis.keys(`${namespace}:*`)
    if (keys.length) await redis.del(...keys)
    await closeSharedQuota()
    await redis.quit()
    delete process.env.RAYU_BOT_REDIS_URL
    delete process.env.RAYU_BOT_QUOTA_NAMESPACE
    delete process.env.RAYU_BOT_GLOBAL_DAILY_LIMIT
  })
  it('atomically caps rotated IPs and avoids creating keys once the global budget is spent', async () => {
    const results = await Promise.all(Array.from({ length: 100 }, (_, i) => consumeSharedQuota(`203.0.113.${i}`)))
    expect(results.filter(r => r.ok)).toHaveLength(5)
    expect(results.filter(r => !r.ok)).toHaveLength(95)
    const keys = await redis.keys(`${namespace}:*`)
    expect(keys).toHaveLength(11)
    for (const key of keys) expect(await redis.ttl(key)).toBeGreaterThan(0)
  })
})
