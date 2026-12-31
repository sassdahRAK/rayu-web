/**
 * Dashboard route-group layout. The shared SiteChrome header/footer and the
 * centered `.rc-page` column come from app/(app)/layout.tsx + CustomerShell;
 * this segment adds nothing so no page nests a second header or sidebar.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
