import type { Metadata } from 'next'
import Link from 'next/link'
import { fetchPublicModelCatalogCached } from '@/lib/publicModels'
import Glyph from '../_home/Glyph'
import BrandMark from '../components/BrandMark'
import s from './models.module.css'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'AI Model APIs hosted by Rayu',
  description: 'Browse AI models available through the Rayu API, with live capabilities, context windows, and admin-configured credit charges.',
  alternates: { canonical: 'https://rayucode.com/models' },
  openGraph: { title: 'AI Model APIs hosted by Rayu', url: 'https://rayucode.com/models', description: 'Production-ready AI models through one Rayu API.' },
}

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })

function ctxLabel(ctx: number | null): string {
  if (!ctx) return '—'
  if (ctx >= 1_000_000) return `${+(ctx / 1_000_000).toFixed(1)}M`
  return `${Math.round(ctx / 1000)}K`
}

export default async function ModelsPage() {
  const catalog = await fetchPublicModelCatalogCached().catch(() => ({ models: [] }))
  const { models } = catalog
  // "Cheapest" = lowest input + output rate; ties all get the tag.
  const blended = models.map((m) => m.creditChargePer1M.input + m.creditChargePer1M.output)
  const min = blended.length ? Math.min(...blended) : null

  return (
    <main className={s.page}>
      <div className="c">
        <header className={s.head}>
          <span className="label"><Glyph />Model catalog</span>
          <h1 className="d-lg">AI model APIs <em className="s">hosted</em> by Rayu</h1>
          <p className="lead">Use one Rayu API and one credit balance across every enabled model. Catalog availability and prices are managed live by Rayu.</p>
        </header>

        {models.length > 0 ? (
          <>
            <div className={s.wrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    <th scope="col">Context</th>
                    <th scope="col">Capabilities</th>
                    <th scope="col" className={s.n}>Input</th>
                    <th scope="col" className={s.n}>Output</th>
                    <th scope="col" className={s.n}>Cache read</th>
                  </tr>
                </thead>
                <tbody>
                  {models.map((model, k) => {
                    const best = blended[k] === min && models.length > 1
                    const caps = [model.capabilities.reasoning && 'Reasoning', model.capabilities.image && 'Vision', model.capabilities.tools && 'Tools'].filter(Boolean) as string[]
                    const r = model.creditChargePer1M
                    return (
                      <tr key={model.id} className={best ? s.best : undefined}>
                        <td className={s.first}>
                          <span className={s.name}>
                            <BrandMark of={model.id} />
                            <Link href={`/models/${encodeURIComponent(model.id)}`}>{model.name}</Link>
                            {best && <span className="tag g">Cheapest</span>}
                          </span>
                          <code className={s.id}>{model.id}</code>
                        </td>
                        <td data-label="Context"><span className={s.ctx}>{ctxLabel(model.contextWindow)}</span></td>
                        <td data-label="Capabilities" className={s.wide}>
                          <span className={s.caps}>{caps.length ? caps.map((c) => <span className="tag" key={c}>{c}</span>) : <span className="small">Text</span>}</span>
                        </td>
                        <td data-label="Input / 1M" className={s.n}><span className={`${s.num} ${s.in}`}>{fmt(r.input)}</span></td>
                        <td data-label="Output / 1M" className={s.n}><span className={`${s.num} ${s.out}`}>{fmt(r.output)}</span></td>
                        <td data-label="Cache / 1M" className={s.n}><span className={s.num}>{fmt(r.cacheRead)}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className={s.note}>
              <span className="small">Credits per 1M tokens, live from the catalog. Cheapest is the lowest input plus output rate.</span>
              <Link className="small" href="/docs/20-how-token-credit-charge">How tokens are charged</Link>
            </div>
          </>
        ) : (
          <div className={s.empty}>
            <h2>The live catalog is temporarily unavailable.</h2>
            <p>Please try again shortly. Rates and models come straight from Rayu&rsquo;s catalog, so nothing is shown while it can&rsquo;t be reached.</p>
            <div className={s.emptyActs}>
              <Link className="hbtn hbtn-white" href="/docs/04-models">Read about models</Link>
              <Link className="hbtn hbtn-text" href="/plans">View plans →</Link>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
