'use client'

import { useRayuToken } from '@/lib/useRayuToken'
import ApiKeysManager from '@/components/ApiKeysManager'

export default function ApiKeysPage() {
  const { token, status } = useRayuToken()

  return (
    <main className="container">
      <span className="section-eyebrow">API KEYS</span>
      <h1 className="mt-2 mb-6">API Keys</h1>
      <ApiKeysManager token={token} status={status} />
    </main>
  )
}
