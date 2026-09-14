import type { Metadata } from 'next'
import Link from 'next/link'
import { fetchPublicModelCatalogCached } from '@/lib/publicModels'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'AI Model APIs hosted by Rayu',
  description: 'Browse AI models available through the Rayu API, with live capabilities, context windows, and admin-configured credit charges.',
  alternates: { canonical: 'https://rayucode.com/models' },
  openGraph: { title: 'AI Model APIs hosted by Rayu', url: 'https://rayucode.com/models', description: 'Production-ready AI models through one Rayu API.' },
}

export default async function ModelsPage() {
  const catalog = await fetchPublicModelCatalogCached().catch(() => ({ models: [] }))
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-20">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#00d992]">Rayu model catalog</p>
      <h1 className="mt-3 text-4xl font-bold text-white sm:text-5xl">AI model APIs hosted by Rayu</h1>
      <p className="mt-5 max-w-3xl text-lg leading-8 text-[#bdbdbd]">Use one Rayu API and one credit balance across every enabled model. Catalog availability and prices are managed live by Rayu.</p>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {catalog.models.map((model) => (
          <article key={model.id} className="rounded-lg border border-[#3d3a39] bg-[#101010] p-6">
            <h2 className="text-xl font-semibold text-white"><Link className="hover:text-[#00d992]" href={`/models/${encodeURIComponent(model.id)}`}>{model.name} API</Link></h2>
            <p className="mt-2 font-mono text-xs text-[#8b949e]">{model.id}</p>
            <p className="mt-4 line-clamp-3 text-sm leading-6 text-[#bdbdbd]">{model.description ?? `${model.name} is available through the Rayu hosted API.`}</p>
            <Link className="mt-5 inline-block text-sm font-medium text-[#00d992] hover:underline" href={`/models/${encodeURIComponent(model.id)}`}>Model details →</Link>
          </article>
        ))}
      </div>
      {catalog.models.length === 0 && <p className="mt-12 rounded-lg border border-[#3d3a39] p-6 text-[#bdbdbd]">The live catalog is temporarily unavailable. Please try again shortly.</p>}
    </main>
  )
}
