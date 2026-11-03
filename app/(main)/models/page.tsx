import type { Metadata } from 'next'
import Link from 'next/link'
import { fetchPublicModelCatalogCached } from '@/lib/publicModels'
import Glyph from '../_home/Glyph'
import ModelCatalogTable from './ModelCatalogTable'
import s from './models.module.css'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'AI Model APIs hosted by Rayu',
  description: 'Browse AI models available through the Rayu API, with live capabilities, context windows, and admin-configured credit charges.',
  alternates: { canonical: 'https://rayucode.com/models' },
  openGraph: { title: 'AI Model APIs hosted by Rayu', url: 'https://rayucode.com/models', description: 'Production-ready AI models through one Rayu API.' },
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
            <ModelCatalogTable models={models} minBlended={min} />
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
