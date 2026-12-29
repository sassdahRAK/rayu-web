import Link from 'next/link'
import LocalText from '../../components/LocalText'
import s from '../models.module.css'

/**
 * Branded 404 for an unknown model id. It renders inside the public site
 * layout; Next injects the noindex meta for notFound() routes.
 */
export default function ModelNotFound() {
  return (
    <main className={s.page}>
      <div className="c">
        <div className={s.nf}>
          <div className={s.nfPanel}>
            <h1><LocalText en="This model isn’t in the live catalog" km="ម៉ូដែលនេះមិនមាននៅក្នុងកាតាឡុកផ្ទាល់ទេ" /></h1>
            <p>
              <LocalText en="The id may be misspelled, or the model is not enabled right now. Browse every enabled model and its live rates, or pick a plan that includes hosted models." km="ID អាចសរសេរខុស ឬម៉ូដែលនេះមិនត្រូវបានបើកនៅពេលនេះ។ រុករកម៉ូដែលដែលបានបើកទាំងអស់ និងអត្រាផ្ទាល់របស់វា ឬជ្រើសរើសកញ្ចប់តម្លៃដែលរួមមានម៉ូដែលដែលបង្ហោះដោយ Rayu។" />
            </p>
            <div className={s.nfActs}>
              <Link className={s.btnPrimary} href="/models"><LocalText en="Browse all models" km="រកមើលម៉ូដែលទាំងអស់" /></Link>
              <Link className={s.btnSecondary} href="/plans"><LocalText en="View plans" km="មើលកញ្ចប់តម្លៃ" /></Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
