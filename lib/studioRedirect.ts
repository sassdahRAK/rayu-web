const STUDIO_ORIGIN = 'https://studio.rayucode.com'
const STUDIO_PREFIX = '/studio'

/** Keep legacy Studio links on the standalone Studio origin, even for // paths. */
export function studioRedirectTarget(pathname: string, search: string): URL {
  const target = new URL(STUDIO_ORIGIN)
  target.pathname = pathname.slice(STUDIO_PREFIX.length) || '/'
  target.search = search
  return target
}
