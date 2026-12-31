import { apiUrl } from './config'
import { isDevMockSessionEnabled } from './devMockSession'

/** Public shape served by GET /api/testimonials (active rows only, in display order). */
export interface PublicTestimonial {
  id: number
  quote: string
  authorName: string
  authorRole: string | null
  rating: number | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function parseTestimonial(value: unknown): PublicTestimonial | null {
  if (!isRecord(value)) return null
  if (!nonEmptyString(value.quote) || !nonEmptyString(value.authorName)) return null
  const id = Number(value.id)
  if (!Number.isFinite(id)) return null
  return {
    id,
    quote: value.quote,
    authorName: value.authorName,
    authorRole: nonEmptyString(value.authorRole) ? value.authorRole : null,
    rating: typeof value.rating === 'number' && Number.isInteger(value.rating) && value.rating >= 1 && value.rating <= 5
      ? value.rating
      : null,
  }
}

/**
 * Validate the public boundary and drop anything that cannot be rendered safely,
 * so a malformed row never breaks the landing page.
 */
export function parseTestimonials(value: unknown): PublicTestimonial[] {
  if (!Array.isArray(value)) throw new Error('Invalid testimonials response')
  return value.map(parseTestimonial).filter((t): t is PublicTestimonial => t !== null)
}

/**
 * Reject a promise that takes too long.
 *
 * Deliberately NOT an AbortSignal: the framework's fetch docs state that passing
 * a signal opts the request OUT of the data cache, which would silently drop the
 * `revalidate: 300` that keeps these indexable pages cheap. Racing the promise
 * bounds the RENDER without changing the caching behaviour.
 */
function withTimeout<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${what} timed out after ${ms}ms`)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

/**
 * Server-side testimonials for the landing page. Admin changes appear within
 * five minutes; the caller renders nothing when this rejects.
 */
export async function fetchTestimonialsCached(): Promise<PublicTestimonial[]> {
  // Synthetic previews have no real customer quotes; show the honest invite card.
  if (isDevMockSessionEnabled()) return []
  const response = await withTimeout(
    fetch(apiUrl('/testimonials'), { next: { revalidate: 300 } }),
    5_000,
    'Testimonials request',
  )
  if (!response.ok) throw new Error(`Testimonials request failed (${response.status})`)
  return parseTestimonials(await response.json())
}
