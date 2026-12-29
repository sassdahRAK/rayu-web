import { pageMetadata } from '@/lib/pageMetadata'
import Link from 'next/link'
import { fetchPublicModelCatalogCached } from '@/lib/publicModels'
import LocalText from '../components/LocalText'
import ModelCatalogTable from './ModelCatalogTable'
import s from './models.module.css'

export const revalidate = 300

export const metadata = pageMetadata({
  title: 'AI models and their rates',
  description:
    'Every AI model on RayuCode today, with its credits for 1M tokens, its context window and what it can do. For the coding agent and for the Rayu API.',
  path: '/models',
})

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
          <h1 className="d-lg"><LocalText en="AI model APIs hosted by Rayu" km="API ម៉ូដែល AI ដែលបង្ហោះដោយ Rayu" /></h1>
          <p className="lead"><LocalText en="Use one Rayu API and one credit balance across every enabled model. Catalog availability and prices are managed live by Rayu." km="ប្រើ API Rayu តែមួយ និងសមតុល្យឥណទានតែមួយ សម្រាប់គ្រប់ម៉ូដែលដែលបានបើក។ ភាពអាចប្រើបាន និងតម្លៃក្នុងកាតាឡុកត្រូវបានគ្រប់គ្រងផ្ទាល់ដោយ Rayu។" /></p>
        </header>

        {models.length > 0 ? (
          <>
            <ModelCatalogTable models={models} minBlended={min} />
            <div className={s.note}>
              <span className="small"><LocalText en="Credits per 1M tokens, live from the catalog. Cheapest is the lowest input plus output rate." km="ឥណទានក្នុង 1M token ផ្ទាល់ពីកាតាឡុក។ ថោកបំផុត គឺអត្រាបញ្ចូលបូកអត្រាបញ្ចេញទាបបំផុត។" /></span>
              <Link className="small" href="/docs/20-how-token-credit-charge"><LocalText en="How tokens are charged" km="របៀបគិតថ្លៃ token" /></Link>
            </div>
          </>
        ) : (
          <div className={s.empty}>
            <h2><LocalText en="The live catalog is temporarily unavailable." km="កាតាឡុកផ្ទាល់មិនអាចប្រើបានជាបណ្តោះអាសន្ន។" /></h2>
            <p><LocalText en="Please try again shortly. Rates and models come straight from Rayu’s catalog, so nothing is shown while it can’t be reached." km="សូមព្យាយាមម្តងទៀតក្នុងពេលឆាប់ៗ។ អត្រា និងម៉ូដែលមកពីកាតាឡុករបស់ Rayu ដោយផ្ទាល់ ដូច្នេះគ្មានអ្វីបង្ហាញទេ ពេលមិនអាចភ្ជាប់ទៅវាបាន។" /></p>
            <div className={s.emptyActs}>
              <Link className={s.btnSecondary} href="/docs/04-models"><LocalText en="Read about models" km="អានអំពីម៉ូដែល" /></Link>
              <Link className={s.btnText} href="/plans"><LocalText en="View plans →" km="មើលកញ្ចប់តម្លៃ →" /></Link>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
