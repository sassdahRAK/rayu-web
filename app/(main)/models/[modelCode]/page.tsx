import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { fetchPublicModelCatalogCached, type PublicHostedModel } from '@/lib/publicModels'

export const revalidate = 300
export const dynamicParams = true

type Props = { params: Promise<{ modelCode: string }> }

async function modelFor(code: string): Promise<PublicHostedModel | null> {
  const catalog = await fetchPublicModelCatalogCached().catch(() => null)
  // App Router params are already URL-decoded. Decoding a second time breaks
  // otherwise valid model IDs containing a literal percent sign.
  return catalog?.models.find((model) => model.id === code) ?? null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { modelCode } = await params
  const model = await modelFor(modelCode)
  if (!model) return { title: 'Model not found', robots: { index: false, follow: false } }
  const title = `${model.name} API`
  const description = model.description ?? `Use ${model.name} through the Rayu hosted API.`
  const url = `https://rayucode.com/models/${encodeURIComponent(model.id)}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: 'Rayu', title, description, url, images: ['/og-image.png'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
  }
}

export default async function ModelPage({ params }: Props) {
  const { modelCode } = await params
  const model = await modelFor(modelCode)
  if (!model) notFound()
  const url = `https://rayucode.com/models/${encodeURIComponent(model.id)}`
  const capabilities = [model.capabilities.reasoning && 'Reasoning', model.capabilities.image && 'Vision', model.capabilities.tools && 'Tool calling'].filter(Boolean)
  const schema = {
    '@context': 'https://schema.org', '@type': 'Service', name: `${model.name} API`,
    serviceType: 'Artificial Intelligence API', provider: { '@type': 'Organization', name: 'Rayu', url: 'https://rayucode.com' },
    url, description: model.description ?? `${model.name} hosted by Rayu`,
  }
  const breadcrumb = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Rayu', item: 'https://rayucode.com' },
    { '@type': 'ListItem', position: 2, name: 'Models', item: 'https://rayucode.com/models' },
    { '@type': 'ListItem', position: 3, name: model.name, item: url },
  ] }
  const safeJsonLd = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumb) }} />
      <nav aria-label="Breadcrumb" className="text-sm text-[#8b949e]"><Link href="/">Rayu</Link> / <Link href="/models">Models</Link> / {model.name}</nav>
      <p className="mt-10 font-mono text-xs uppercase tracking-[0.2em] text-[#00d992]">Hosted by Rayu</p>
      <h1 className="mt-3 text-4xl font-bold text-white sm:text-6xl">{model.name} API</h1>
      <p className="mt-3 font-mono text-sm text-[#8b949e]">Rayu model ID: <code className="text-white">{model.id}</code></p>
      <p className="mt-7 max-w-3xl text-lg leading-8 text-[#bdbdbd]">{model.description ?? `Build with ${model.name} through Rayu's OpenAI-compatible hosted API.`}</p>
      <section className="mt-12 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-[#3d3a39] bg-[#101010] p-6"><h2 className="text-lg font-semibold text-white">Capabilities</h2><p className="mt-3 text-[#bdbdbd]">{capabilities.join(' · ') || 'Text generation'} · {model.contextWindow?.toLocaleString() ?? 'Unspecified'} token context</p></div>
        <div className="rounded-lg border border-[#3d3a39] bg-[#101010] p-6"><h2 className="text-lg font-semibold text-white">Rayu credit charge per 1M tokens</h2><p className="mt-3 text-[#bdbdbd]">Input {model.creditChargePer1M.input.toLocaleString()} · Output {model.creditChargePer1M.output.toLocaleString()} · Cache read {model.creditChargePer1M.cacheRead.toLocaleString()}</p></div>
      </section>
      <section className="mt-12"><h2 className="text-2xl font-semibold text-white">Call {model.name} with the Rayu API</h2><pre className="mt-5 overflow-x-auto rounded-lg border border-[#3d3a39] bg-black p-5 text-sm text-[#d1f7ea]"><code>{`curl https://api.rayucode.com/v1/chat/completions \\\n  -H "Authorization: Bearer $RAYU_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"model":"${model.id}","messages":[{"role":"user","content":"Hello"}]}'`}</code></pre></section>
      <div className="mt-12 flex gap-4"><Link className="btn-primary" href="/plans">View plans</Link><Link className="btn-ghost" href="/docs">Read API docs</Link></div>
    </main>
  )
}
