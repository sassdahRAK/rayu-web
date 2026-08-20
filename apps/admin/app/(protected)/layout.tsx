import { AdminProvider } from '../AdminProvider'
import { AdminShell } from '../AdminShell'

export const dynamic = 'force-dynamic'

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  )
}
