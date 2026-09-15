import { getLatestChangelogVersion } from './version'
import { GET } from '../app/api/version/route'

describe('Version resolution', () => {
  it('extracts the latest version from CHANGELOG.md', () => {
    const version = getLatestChangelogVersion()
    expect(version).toMatch(/^v\d+\.\d+\.\d+/)
    expect(version).toBe('v2.0.1')
  })

  it('GET /api/version returns 200 with dynamic version', async () => {
    const res = await GET()
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.version).toBe('v2.0.1')
  })
})

