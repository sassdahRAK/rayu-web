import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { autoCompactTokens, fetchPublicModelCatalogCached, type PublicHostedModel } from '@/lib/publicModels'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import Glyph from '../../_home/Glyph'
import BrandMark from '../../components/BrandMark'
import ModelApiExample, { ModelIdCopy } from '../../components/ModelApiExample'
import { pageMetadata } from '@/lib/pageMetadata'
import s from '../models.module.css'

export const revalidate = 300
export const dynamicParams = true

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })
/** Credits keep sub-credit precision (docs/20), so small requests show decimals. */
const fmtCr = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: n < 10 ? 3 : 2 })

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
  const { input, output } = model.creditChargePer1M
  const window = model.contextWindow ? ` It reads up to ${fmt(model.contextWindow)} tokens.` : ''
  return pageMetadata({
    title: model.name,
    description: `Use ${model.name} in the RayuCode coding agent or through the Rayu API: ${fmt(input)} credits for 1M input tokens and ${fmt(output)} for 1M output tokens.${window}`,
    path: `/models/${encodeURIComponent(model.id)}`,
  })
}

export default async function ModelPage({ params }: Props) {
  const { modelCode } = await params
  const model = await modelFor(modelCode)
  if (!model) notFound()
  const url = `https://rayucode.com/models/${encodeURIComponent(model.id)}`
  const capabilities = [model.capabilities.reasoning && 'Reasoning', model.capabilities.image && 'Vision', model.capabilities.tools && 'Tool calling'].filter(Boolean)
  const schema = {
    '@context': 'https://schema.org', '@type': 'Service', name: `${model.name} API`,
    serviceType: 'Artificial Intelligence API', provider: { '@type': 'Organization', name: 'RayuCode', url: 'https://rayucode.com' },
    url, description: model.description ?? `${model.name} hosted by RayuCode`,
  }
  const breadcrumb = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'RayuCode', item: 'https://rayucode.com' },
    { '@type': 'ListItem', position: 2, name: 'Models', item: 'https://rayucode.com/models' },
    { '@type': 'ListItem', position: 3, name: model.name, item: url },
  ] }
  const safeJsonLd = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')
  const compactsAt = autoCompactTokens(model)
  const r = model.creditChargePer1M
  const EX_IN = 8_000
  const EX_OUT = 2_000
  const exIn = (EX_IN * r.input) / 1e6
  const exOut = (EX_OUT * r.output) / 1e6
  const RATES: [string, number, string][] = [
    ['Input', r.input, 'Fresh prompt tokens'],
    ['Output', r.output, 'Tokens the model generates'],
    ['Cache read', r.cacheRead, 'Prompt tokens served from cache'],
    ['Cache write', r.cacheWrite, 'Prompt tokens written to cache'],
  ]
  return (
    <main className={s.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumb) }} />
      <div className="c">
        <nav aria-label="Breadcrumb" className={s.crumb}><Link href="/">Rayu</Link><span aria-hidden="true">/</span><Link href="/models">Models</Link><span aria-hidden="true">/</span><span aria-current="page">{model.name}</span></nav>
        <header className={s.detailHead}>
          <span className="label"><Glyph />Hosted by Rayu</span>
          <h1 className={`d-lg ${s.detailTitle}`}>
            <BrandMark of={model.id} size={34} />
            {model.name} API
            <ModelDiscountBadge discountPercent={model.discountPercent} variant="site" />
          </h1>
          <p className={s.idLine}>Rayu model ID <code><ModelIdCopy id={model.id} /></code></p>
          <p className="lead">{model.description ?? `Build with ${model.name} through Rayu's OpenAI-compatible hosted API.`}</p>
        </header>

        <div className={s.grid}>
          <section className={s.panel} aria-labelledby="m-rates">
            <h2 id="m-rates">Rayu credit charge per 1M tokens</h2>
            <p className="small">Each bucket is priced on its own and charged from actual usage.</p>
            <dl className={s.rates}>
              {RATES.map(([label, v, hint]) => (
                <div className={s.rate} key={label}>
                  <dt>{label}</dt>
                  <dd>{fmt(v)}<small>{hint}</small></dd>
                </div>
              ))}
            </dl>

            <h2 style={{ marginTop: 28 }}>Worked example</h2>
            <p className="small">A request with {fmt(EX_IN)} input and {fmt(EX_OUT)} output tokens, before cache discounts.</p>
            <div className={s.receipt}>
              <div className={s.rl}><span>{fmt(EX_IN)} input × {fmt(r.input)} / 1M</span><span>{fmtCr(exIn)} cr</span></div>
              <div className={s.rl}><span>{fmt(EX_OUT)} output × {fmt(r.output)} / 1M</span><span>{fmtCr(exOut)} cr</span></div>
              <div className={`${s.rl} ${s.tot}`}><span>Total</span><span>{fmtCr(exIn + exOut)} credits</span></div>
            </div>
            <p className="small" style={{ marginTop: 10 }}>
              Prompt tokens served from cache are billed at the cache-read rate instead. <Link href="/docs/20-how-token-credit-charge" style={{ textDecoration: 'underline' }}>How tokens are charged</Link>
            </p>
          </section>

          <div style={{ display: 'grid', gap: 16 }}>
            <section className={s.panel} aria-labelledby="m-caps">
              <h2 id="m-caps">Capabilities</h2>
              <div className={s.facts}>
                <div className={s.fact}><span>Context window</span><b>{model.contextWindow ? `${model.contextWindow.toLocaleString()} tokens` : 'Unspecified'}</b></div>
                {model.maxInputTokens != null && model.maxInputTokens !== model.contextWindow && (
                  <div className={s.fact}><span>Max input</span><b>{model.maxInputTokens.toLocaleString()} tokens</b></div>
                )}
                {model.maxOutputTokens != null && (
                  <div className={s.fact}><span>Max output</span><b>{model.maxOutputTokens.toLocaleString()} tokens</b></div>
                )}
                {compactsAt != null && (
                  <div className={s.fact} title="At this size, Rayu summarizes the older part of a chat by itself. You can choose another size with /autocompact.">
                    <span>Auto-compact</span><b>{Math.round(compactsAt).toLocaleString()} tokens</b>
                  </div>
                )}
                <div className={s.fact}>
                  <span>Supports</span>
                  <span className={s.capList}>{capabilities.length ? capabilities.map((c) => <span className="tag" key={c as string}>{c}</span>) : <span className="tag">Text generation</span>}</span>
                </div>
              </div>
            </section>

            <section className={s.panel} aria-labelledby="m-use">
              <h2 id="m-use">Use it in Rayu Code</h2>
              <p className="small">Signed in on a paid plan, select it in the CLI or VS Code with:</p>
              <div className={s.sel}>
                <span className="cmd"><span><span className="p">›</span> <code>/model {model.id}</code></span></span>
              </div>
              <p className="small" style={{ marginTop: 12 }}>Or run <code>/model</code> and type to filter the picker.</p>
            </section>
          </div>
        </div>

        <section className="sec" style={{ paddingTop: 80 }} aria-labelledby="m-api">
          <h2 className="d-sm" id="m-api">Call {model.name} with the Rayu API</h2>
          <ModelApiExample modelId={model.id} />
          <div className={s.ctas}>
            <Link className="hbtn hbtn-primary" href="/plans">View plans</Link>
            <Link className="hbtn hbtn-white" href="/docs">Read API docs</Link>
            <Link className="hbtn hbtn-text" href="/models">All models →</Link>
          </div>
        </section>
      </div>
    </main>
  )
}
