import BrandNav from './_components/BrandNav'
import LocalText from '../components/LocalText'
import s from './layout.module.css'

/**
 * Shared frame for the three proposed brand rooms. The public site chrome
 * (SiteNav, footer) stays untouched; this layout only adds the local token
 * scope and the room-to-room navigation.
 */
export default function BrandLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={s.brand}>
      <BrandNav />
      {children}
      <p className={s.review}>
        <LocalText
          en="Brand rooms are in review. Nothing here is linked from the site navigation or the sitemap yet."
          km="បន្ទប់យីហោកំពុងស្ថិតក្នុងការពិនិត្យ។ មិនទាន់មានតំណភ្ជាប់ទៅកាន់ទីនេះពីម៉ឺនុយគេហទំព័រ ឬផែនទីគេហទំព័រនៅឡើយទេ។"
        />
      </p>
    </div>
  )
}
