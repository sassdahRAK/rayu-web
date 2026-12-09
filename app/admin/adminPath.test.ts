import { normalizeAdminPathname, toAdminHref } from './adminPath'

describe('normalizeAdminPathname', () => {
  it('maps subdomain root and /admin to canonical /admin', () => {
    expect(normalizeAdminPathname('/')).toBe('/admin')
    expect(normalizeAdminPathname('/admin')).toBe('/admin')
    expect(normalizeAdminPathname('/admin/')).toBe('/admin')
    expect(normalizeAdminPathname('')).toBe('/admin')
    expect(normalizeAdminPathname(null)).toBe('/admin')
  })

  it('prefixes subdomain admin paths so guards & nav match identically', () => {
    expect(normalizeAdminPathname('/access-control')).toBe('/admin/access-control')
    expect(normalizeAdminPathname('/audio')).toBe('/admin/audio')
    expect(normalizeAdminPathname('/login-logs/')).toBe('/admin/login-logs')
    expect(normalizeAdminPathname('/users/42')).toBe('/admin/users/42')
  })

  it('preserves already-prefixed /admin/* paths', () => {
    expect(normalizeAdminPathname('/admin/access-control')).toBe('/admin/access-control')
    expect(normalizeAdminPathname('/admin/users/42/')).toBe('/admin/users/42')
  })
})

describe('toAdminHref', () => {
  it('keeps /admin prefix on main/localhost host', () => {
    expect(toAdminHref('/admin', false)).toBe('/admin')
    expect(toAdminHref('/admin/users', false)).toBe('/admin/users')
    expect(toAdminHref('/admin/audio', false)).toBe('/admin/audio')
  })

  it('strips /admin prefix on admin.* subdomain', () => {
    expect(toAdminHref('/admin', true)).toBe('/')
    expect(toAdminHref('/admin/users', true)).toBe('/users')
    expect(toAdminHref('/admin/audio', true)).toBe('/audio')
    expect(toAdminHref('/access-control', true)).toBe('/access-control')
  })
})
