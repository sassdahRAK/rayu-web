/**
 * Dashboard loading boundary.
 *
 * This Suspense fallback is what makes the dynamic dashboard routes instantly
 * navigable and partially prefetchable: `force-dynamic` pages cannot be
 * prefetched as full payloads, but the App Router can prefetch this shared
 * shell, so a dashboard link paints the skeleton immediately and streams the
 * page in behind it instead of leaving the old view frozen.
 *
 * Deliberately a Server Component with no 'use client': it only renders the
 * hairline primitives, so it never adds JS to the dashboard bundle. The
 * centered column comes from CustomerShell's `.rc-page`.
 */
import { Skeleton, Surface } from '@/components/app/ui'

export default function AppLoading() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="mb-7">
        <Skeleton h={10} w={64} className="mb-2" />
        <Skeleton h={26} w={220} />
        <div className="mt-2.5">
          <Skeleton h={14} w={420} className="max-w-full" />
        </div>
      </div>
      <Surface>
        <Skeleton h={140} />
      </Surface>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        {[0, 1, 2, 3].map((i) => (
          <Surface key={i}>
            <Skeleton h={72} />
          </Surface>
        ))}
      </div>
      <Surface>
        <Skeleton h={220} />
      </Surface>
    </div>
  )
}
