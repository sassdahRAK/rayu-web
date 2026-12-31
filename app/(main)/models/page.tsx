import { pageMetadata } from '@/lib/pageMetadata'
import { fetchPublicModelCatalogCached } from '@/lib/publicModels'
import LocalText from '../components/LocalText'
import ModelsCatalogExperience from './ModelsCatalogExperience'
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

        <ModelsCatalogExperience models={models} minBlended={min} />
      </div>
    </main>
  )
}
