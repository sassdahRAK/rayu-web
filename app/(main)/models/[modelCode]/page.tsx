import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { autoCompactTokens, fetchPublicModelCatalogCached, type PublicHostedModel } from '@/lib/publicModels'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import BrandMark from '../../components/BrandMark'
import LocalText from '../../components/LocalText'
import ModelApiExample, { CommandCopy, ModelIdCopy } from '../../components/ModelApiExample'
import { capabilityKm, modelDescriptionKm, modelFallbackDescriptionKm } from '../modelTextKm'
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
  const RATES: { key: string; value: number; en: string; km: string; enHint: string; kmHint: string }[] = [
    { key: 'input', value: r.input, en: 'Input', km: 'បញ្ចូល', enHint: 'Fresh prompt tokens', kmHint: 'token prompt ថ្មី' },
    { key: 'output', value: r.output, en: 'Output', km: 'បញ្ចេញ', enHint: 'Tokens the model generates', kmHint: 'token ដែលម៉ូដែលបង្កើត' },
    { key: 'cacheRead', value: r.cacheRead, en: 'Cache read', km: 'អានឃ្លាំងសម្ងាត់', enHint: 'Prompt tokens served from cache', kmHint: 'token prompt ដែលបានពីឃ្លាំងសម្ងាត់' },
    { key: 'cacheWrite', value: r.cacheWrite, en: 'Cache write', km: 'សរសេរទៅឃ្លាំងសម្ងាត់', enHint: 'Prompt tokens written to cache', kmHint: 'token prompt ដែលបានសរសេរទៅឃ្លាំងសម្ងាត់' },
  ]
  const descEn = model.description ?? `Build with ${model.name} through Rayu's OpenAI-compatible hosted API.`
  const descKm = modelDescriptionKm(model.description) ?? modelFallbackDescriptionKm(model.name)
  return (
    <main className={s.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumb) }} />
      <div className="c">
        <nav aria-label="Breadcrumb" className={s.crumb}><Link href="/">Rayu</Link><span aria-hidden="true">/</span><Link href="/models"><LocalText en="Models" km="ម៉ូដែល" /></Link><span aria-hidden="true">/</span><span aria-current="page">{model.name}</span></nav>
        <header className={s.detailHead}>
          <h1 className={`d-lg ${s.detailTitle}`}>
            <BrandMark of={model.id} size={34} />
            {model.name} API
            <ModelDiscountBadge discountPercent={model.discountPercent} variant="site" />
          </h1>
          <p className={s.idLine}><LocalText en="Rayu model ID" km="ID ម៉ូដែល Rayu" /> <code><ModelIdCopy id={model.id} /></code></p>
          <p className="lead"><LocalText en={descEn} km={descKm} /></p>
        </header>

        <div className={s.grid}>
          <section className={s.panel} aria-labelledby="m-rates">
            <h2 id="m-rates"><LocalText en="Rayu credit charge per 1M tokens" km="ថ្លៃឥណទានរបស់ Rayu ក្នុង 1M token" /></h2>
            <p className="small"><LocalText en="Each bucket is priced on its own and charged from actual usage." km="ប្រភេទនីមួយៗមានតម្លៃដាច់ដោយឡែក ហើយគិតថ្លៃតាមការប្រើប្រាស់ជាក់ស្តែង។" /></p>
            <dl className={s.rates}>
              {RATES.map(({ key, value, en, km, enHint, kmHint }) => (
                <div className={s.rate} key={key}>
                  <dt><LocalText en={en} km={km} /></dt>
                  <dd>{fmt(value)}<small><LocalText en={enHint} km={kmHint} /></small></dd>
                </div>
              ))}
            </dl>

            <div className={s.receiptBlock}>
              <h2><LocalText en="Worked example" km="ឧទាហរណ៍គណនា" /></h2>
              <p className="small"><LocalText en={<>A request with {fmt(EX_IN)} input and {fmt(EX_OUT)} output tokens, before cache discounts.</>} km={<>សំណើមួយដែលមាន token បញ្ចូល {fmt(EX_IN)} និង token បញ្ចេញ {fmt(EX_OUT)} មុនពេលបញ្ចុះតម្លៃឃ្លាំងសម្ងាត់។</>} /></p>
              <div className={s.receipt}>
                <div className={s.rl}><span><LocalText en={`${fmt(EX_IN)} input × ${fmt(r.input)} / 1M`} km={`${fmt(EX_IN)} បញ្ចូល × ${fmt(r.input)} / 1M`} /></span><span><LocalText en={`${fmtCr(exIn)} cr`} km={`${fmtCr(exIn)} ឥណទាន`} /></span></div>
                <div className={s.rl}><span><LocalText en={`${fmt(EX_OUT)} output × ${fmt(r.output)} / 1M`} km={`${fmt(EX_OUT)} បញ្ចេញ × ${fmt(r.output)} / 1M`} /></span><span><LocalText en={`${fmtCr(exOut)} cr`} km={`${fmtCr(exOut)} ឥណទាន`} /></span></div>
                <div className={`${s.rl} ${s.tot}`}><span><LocalText en="Total" km="សរុប" /></span><span><LocalText en={`${fmtCr(exIn + exOut)} credits`} km={`${fmtCr(exIn + exOut)} ឥណទាន`} /></span></div>
              </div>
              <div className={s.guideNote}>
                <Image src="/rayu-fox.png" width={24} height={24} alt="" aria-hidden="true" />
                <p>
                  <LocalText en="Cache reads bill at their own rate — same tokens, smaller line." km="ការអានឃ្លាំងសម្ងាត់គិតថ្លៃតាមអត្រាដោយឡែក — token ដូចគ្នា តែថ្លៃតិចជាង។" />{' '}
                  <Link href="/docs/20-how-token-credit-charge"><LocalText en="How tokens are charged" km="របៀបគិតថ្លៃ token" /></Link>
                </p>
              </div>
            </div>

            <div className={s.traceFoot}>
              <span className={s.traceLine} aria-hidden="true" />
              <Link className={s.traceCta} href="/plans"><LocalText en="See plans and credits →" km="មើលកញ្ចប់តម្លៃ និងឥណទាន →" /></Link>
            </div>
          </section>

          <div className={s.sideCol}>
            <section className={s.panel} aria-labelledby="m-caps">
              <h2 id="m-caps"><LocalText en="Capabilities" km="សមត្ថភាព" /></h2>
              <div className={s.facts}>
                <div className={s.fact}><span><LocalText en="Context window" km="បង្អួចបរិបទ" /></span><b>{model.contextWindow ? <LocalText en={`${model.contextWindow.toLocaleString()} tokens`} km={`${model.contextWindow.toLocaleString()} token`} /> : <LocalText en="Unspecified" km="មិនបានបញ្ជាក់" />}</b></div>
                {model.maxInputTokens != null && model.maxInputTokens !== model.contextWindow && (
                  <div className={s.fact}><span><LocalText en="Max input" km="បញ្ចូលអតិបរមា" /></span><b><LocalText en={`${model.maxInputTokens.toLocaleString()} tokens`} km={`${model.maxInputTokens.toLocaleString()} token`} /></b></div>
                )}
                {model.maxOutputTokens != null && (
                  <div className={s.fact}><span><LocalText en="Max output" km="បញ្ចេញអតិបរមា" /></span><b><LocalText en={`${model.maxOutputTokens.toLocaleString()} tokens`} km={`${model.maxOutputTokens.toLocaleString()} token`} /></b></div>
                )}
                {compactsAt != null && (
                  <div className={s.fact} title="At this size, Rayu summarizes the older part of a chat by itself. You can choose another size with /autocompact.">
                    <span><LocalText en="Auto-compact" km="បង្រួមស្វ័យប្រវត្តិ" /></span><b><LocalText en={`${Math.round(compactsAt).toLocaleString()} tokens`} km={`${Math.round(compactsAt).toLocaleString()} token`} /></b>
                  </div>
                )}
                <div className={s.fact}>
                  <span><LocalText en="Supports" km="គាំទ្រ" /></span>
                  <span className={s.capList}>{capabilities.length ? capabilities.map((c) => <span className="tag" key={c as string}><LocalText en={c as string} km={capabilityKm(c as string)} /></span>) : <span className="tag"><LocalText en="Text generation" km="បង្កើតអត្ថបទ" /></span>}</span>
                </div>
              </div>
            </section>

            <section className={s.panel} aria-labelledby="m-use">
              <h2 id="m-use"><LocalText en="Use it in Rayu Code" km="ប្រើវាក្នុង Rayu Code" /></h2>
              <p className="small"><LocalText en="Signed in on a paid plan, select it in the CLI or VS Code with:" km="ចូលគណនីដោយមានកញ្ចប់តម្លៃបង់ប្រាក់ រួចជ្រើសរើសវាក្នុង CLI ឬ VS Code ដោយប្រើ៖" /></p>
              <div className={s.sel}>
                <div className={s.cmdRow}>
                  <span className={s.cmdPrompt} aria-hidden="true">›</span>
                  <code className={s.cmdCode}>/model {model.id}</code>
                  <CommandCopy command={`/model ${model.id}`} />
                </div>
              </div>
              <p className="small" style={{ marginTop: 12 }}><LocalText en="Or run" km="ឬដំណើរការ" /> <code>/model</code> <LocalText en="and type to filter the picker." km="ហើយវាយបញ្ចូលដើម្បីច្រាញបញ្ជីជម្រើស។" /></p>
            </section>
          </div>
        </div>

        <section className={s.apiSection} aria-labelledby="m-api">
          <h2 id="m-api"><LocalText en={<>Call {model.name} with the Rayu API</>} km={<>ហៅ {model.name} ជាមួយ API របស់ Rayu</>} /></h2>
          <ModelApiExample modelId={model.id} />
          <div className={s.ctas}>
            <Link className={s.btnPrimary} href="/plans"><LocalText en="View plans" km="មើលកញ្ចប់តម្លៃ" /></Link>
            <Link className={s.btnSecondary} href="/docs"><LocalText en="Read API docs" km="អានឯកសារ API" /></Link>
            <Link className={s.btnText} href="/models"><LocalText en="All models →" km="ម៉ូដែលទាំងអស់ →" /></Link>
          </div>
        </section>
      </div>
    </main>
  )
}
