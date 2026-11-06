/**
 * URL policy shared by the backend admin validation and the public popup.
 *
 * Only two shapes are renderable: an absolute `https://…` URL, or a
 * site-relative path beginning with exactly one `/`. Everything that could
 * navigate off-origin or execute code is rejected, including protocol-relative
 * `//host`, `/\host`, and any value containing whitespace or a backslash.
 */
export function isSafePopMessageUrl(url: string | null | undefined): boolean {
  if (typeof url !== 'string') return false
  if (url === '') return false
  // Whitespace (leading, trailing, or embedded) and backslashes let a browser
  // reinterpret the target: `/\evil.com` and `https:/\evil.com` both become
  // `//evil.com` once the URL parser normalises them.
  if (/[\s\\]/.test(url)) return false
  // Control characters are never legal in a URL we render.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F]/.test(url)) return false

  if (/^https:\/\//i.test(url)) {
    // Require a non-empty host after the scheme.
    return url.length > 'https://'.length
  }

  if (url.startsWith('/')) {
    // `//host` is protocol-relative; `/\host` is normalised to it by browsers.
    return !url.startsWith('//') && !url.startsWith('/\\')
  }

  return false
}
