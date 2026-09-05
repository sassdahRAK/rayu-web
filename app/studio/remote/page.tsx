'use client';

import { Header } from '~/components/header/Header';
import { RemotePage } from '~/components/remote/RemotePage';
import BackgroundRays from '~/components/ui/BackgroundRays';
import { ClientOnly } from '~/shims/client-only';

/**
 * Remote control: /studio/remote
 *
 * Auth is already handled by app/studio/layout.tsx (which redirects to /sign-in and
 * also gates on NEXT_PUBLIC_STUDIO_ENABLED), so there is nothing to check here.
 *
 * `ClientOnly` because the page's first act is to open a WebSocket and read the access
 * token out of localStorage — neither exists during server rendering, and a
 * hydration-time mismatch on the session list would flash an empty machine list before
 * the real one arrives.
 */
export default function StudioRemotePage(): React.JSX.Element {
  return (
    <div className="flex flex-col h-full w-full bg-bolt-elements-background-depth-1">
      <BackgroundRays />
      <Header />
      <ClientOnly>{() => <RemotePage />}</ClientOnly>
    </div>
  );
}
