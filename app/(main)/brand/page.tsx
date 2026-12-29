import Image, { type ImageProps } from 'next/image'
import Link from 'next/link'
import { pageMetadata } from '@/lib/pageMetadata'
import LocalText from '../components/LocalText'
import ChapterIndex from './_components/ChapterIndex'
import CopyPath from './_components/CopyPath'
import MarkStage from './_components/MarkStage'
import s from './brand-home.module.css'

export const metadata = pageMetadata({
  title: 'Brand guide',
  description:
    'The Rayu Code brand in the open: the proposed fox mark, the guide cast, the type, product evidence and the licensing handoff, each shown with its real file.',
  path: '/brand',
})

function LocalImage({ enAlt, kmAlt, ...props }: Omit<ImageProps, 'alt'> & { enAlt: string; kmAlt: string }) {
  return (
    <LocalText
      en={<Image alt={enAlt} {...props} />}
      km={<Image alt={kmAlt} {...props} />}
    />
  )
}

const CHAPTERS = [
  { id: 'mark', n: '01', title: 'The mark', titleKm: 'សញ្ញាសម្គាល់' },
  { id: 'mascots', n: '02', title: 'Mascots', titleKm: 'តួអង្គម៉ាស្កូត' },
  { id: 'typography', n: '03', title: 'Typography', titleKm: 'ពុម្ពអក្សរ' },
  { id: 'in-product', n: '04', title: 'In product', titleKm: 'ក្នុងផលិតផល' },
  { id: 'handoff', n: '05', title: 'Licensing and handoff', titleKm: 'អាជ្ញាបណ្ណ និងការប្រគល់បន្ត' },
] as const

const PALETTE: { name: string; nameKm: string; hex: string; light?: boolean }[] = [
  { name: 'Base', nameKm: 'មូលដ្ឋាន', hex: '#050B1C' },
  { name: 'Surface', nameKm: 'ផ្ទៃ', hex: '#08112A' },
  { name: 'Raised', nameKm: 'ស្រទាប់លើក', hex: '#0B1433' },
  { name: 'Line', nameKm: 'បន្ទាត់', hex: '#1B315A' },
  { name: 'Primary', nameKm: 'ខៀវចម្បង', hex: '#006EFF' },
  { name: 'Accent', nameKm: 'ខៀវសកម្មភាព', hex: '#3B8BFF' },
  { name: 'White', nameKm: 'ពណ៌ស', hex: '#FFFFFF', light: true },
  { name: 'Text', nameKm: 'អត្ថបទ', hex: '#B9CFF0', light: true },
  { name: 'Muted', nameKm: 'ស្រអាប់', hex: '#8FA8D8', light: true },
]

const HANDOFF = [
  {
    status: 'open',
    title: 'Mascot cast in this room',
    titleKm: 'តួអង្គម៉ាស្កូតនៅក្នុងបន្ទប់នេះ',
    body: 'Open — includes whether the Blue Wolf pair joins the arctic fox.',
    bodyKm: 'កំពុងបើក — រួមទាំងការសម្រេចថាតើគូ Blue Wolf ចូលរួមជាមួយកញ្ជ្រោងអាកទិកឬអត់។',
  },
  {
    status: 'done',
    title: 'Header, favicon and AI icon move to brand/Fox.svg',
    titleKm: 'ក្បាលទំព័រ រូបតំណាង favicon និងរូបតំណាង AI ផ្លាស់ទៅ brand/Fox.svg',
    body: 'Done — the header mark and favicon serve brand/Fox.svg on every page.',
    bodyKm: 'រួចរាល់ — សញ្ញាសម្គាល់ក្បាលទំព័រ និង favicon ប្រើ brand/Fox.svg លើគ្រប់ទំព័រ។',
  },
  {
    status: 'open',
    title: 'Derived exports reviewed',
    titleKm: 'ការនាំចេញបន្ទាប់បន្សំត្រូវបានពិនិត្យ',
    body: 'Open — the transparent export and the mono print test.',
    bodyKm: 'កំពុងបើក — ឯកសារបង្ហាញថ្លា និងការសាកល្បងបោះពុម្ពពណ៌តែមួយ។',
  },
  {
    status: 'open',
    title: '3D rigs and clip libraries',
    titleKm: 'គ្រោងឆ្អឹង 3D និងបណ្ណាល័យវីដេអូ',
    body: 'Not published — licensing review is still pending.',
    bodyKm: 'មិនទាន់បង្ហាញ — ការពិនិត្យអាជ្ញាបណ្ណនៅតែកំពុងរង់ចាំ។',
  },
  {
    status: 'review',
    title: 'Rayu Custom Color and Rayu Custom Regular provenance',
    titleKm: 'ប្រភពដើមរបស់ Rayu Custom Color និង Rayu Custom Regular',
    body: 'Internal review — no licence file exists on disk for these cuts.',
    bodyKm: 'ការពិនិត្យផ្ទៃក្នុង — មិនទាន់មានឯកសារអាជ្ញាបណ្ណនៅលើឌីសសម្រាប់ពុម្ពអក្សរទាំងនេះទេ។',
  },
  {
    status: 'done',
    title: 'Kantumruy Pro and Rayu Khmer attribution',
    titleKm: 'ការផ្តល់កិត្តិនាម Kantumruy Pro និង Rayu Khmer',
    body: 'Documented — SIL OFL 1.1, recorded in text/khmer/OFL.txt.',
    bodyKm: 'បានកត់ត្រា — SIL OFL 1.1 ក្នុង text/khmer/OFL.txt។',
  },
  {
    status: 'wait',
    title: 'Footer link and sitemap entry',
    titleKm: 'តំណក្នុងបាតទំព័រ និងការបញ្ចូលក្នុងផែនទីគេហទំព័រ',
    body: 'Not yet — add one Brand link only after this review closes.',
    bodyKm: 'មិនទាន់ទេ — បន្ថែមតំណយីហោតែមួយ បន្ទាប់ពីការពិនិត្យនេះបញ្ចប់។',
  },
] as const

const HIDDEN_LABEL = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const

export default function BrandHomePage() {
  return (
    <main className={s.page}>
      <div className={s.wrap}>
        <header className={s.hero}>
          <div className={s.heroCopy}>
            <h1 className={s.wordmark}>Rayu Code</h1>
            <p className={s.statement}>
              <LocalText
                en="Rayu Code is a relay: a request enters, scoped work goes out, and a reviewable diff comes back. The brand says the same thing in one line — Blue Aurora: deep blue surfaces to read on, raised panels for evidence, and one action blue for whatever comes next."
                km={<span lang="km">Rayu Code គឺជាបណ្តាញបញ្ជូន៖ សំណើមួយចូល ការងារដែលមានវិសាលភាពច្បាស់លាស់ចេញទៅ ហើយភាពខុសគ្នានៃកូដដែលអាចពិនិត្យបានត្រឡប់មកវិញ។ យីហោនិយាយរឿងដូចគ្នានេះក្នុងមួយបន្ទាត់ — Blue Aurora៖ ផ្ទៃពណ៌ខៀវជ្រៅសម្រាប់អាន ស្រទាប់លើកសម្រាប់ភស្តុតាង និងខៀវសកម្មភាពមួយសម្រាប់ជំហានបន្ទាប់។</span>}
              />
            </p>
            <div className={s.actions}>
              <Link className={s.primary} href="/download">
                <LocalText en="Install Rayu" km="ដំឡើង Rayu" />
              </Link>
              <a className={s.secondary} href="#chapters">
                <LocalText en="Read the field guide" km="អានមគ្គុទ្ទេសក៍យីហោ" />
              </a>
            </div>
          </div>

          <figure className={s.heroMark}>
            <div className={s.markPlate}>
              <LocalImage
                src="/brand/Fox.svg"
                enAlt="Proposed Rayu Code fox mark: a blue and cyan fox silhouette on a square tile split into white and deep navy."
                kmAlt="សញ្ញាកញ្ជ្រោង Rayu Code ដែលស្នើឡើង៖ រូបស្រមោលកញ្ជ្រោងពណ៌ខៀវ និងខៀវខ្ចី លើក្បឿងការេបែងចែកជាពណ៌ស និងខៀវជ្រៅ។"
                width={1024}
                height={1024}
                sizes="(max-width: 460px) calc(100vw - 78px), (max-width: 720px) 382px, (max-width: 960px) calc(36vw - 42px), (max-width: 1200px) calc(32vw - 27px), 356px"
                loading="eager"
                unoptimized
              />
            </div>
            <figcaption>
              <span className={s.plateLabel}>
                <LocalText en="Proposed mark — original tile" km="សញ្ញាសម្គាល់ដែលស្នើឡើង — ក្បឿងដើម" />
              </span>
              <CopyPath
                value="brand/Fox.svg"
                name="file path brand/Fox.svg"
                nameKm="ផ្លូវឯកសារ brand/Fox.svg"
              />
              <span className={s.plateNote}>
                <LocalText
                  en={<>Served at <code>/brand/Fox.svg</code>. The favicon, the header mark and every brand lockup use it.</>}
                  km={<>បម្រើនៅ <code>/brand/Fox.svg</code>។ favicon សញ្ញាសម្គាល់ក្បាលទំព័រ និងគ្រប់ការផ្គុំយីហោប្រើវា។</>}
                />
              </span>
            </figcaption>
          </figure>
        </header>
      </div>

      <MarkStage />

      <div className={s.wrap}>
        <section id="chapters" className={s.chapters} aria-labelledby="chapters-title">
          <header className={s.chaptersHead}>
            <h2 id="chapters-title" className={s.h2}>
              <LocalText en="Five chapters, one bench" km="ជំពូកប្រាំ លើវេទិកាតែមួយ" />
            </h2>
            <p className={s.lead}>
              <LocalText
                en="Every chapter shows the file it talks about and lets you copy its path. Decisions still open are marked as open, not as approved."
                km="ជំពូកនីមួយៗបង្ហាញឯកសារដែលវានិយាយអំពី ហើយអនុញ្ញាតឱ្យអ្នកចម្លងផ្លូវរបស់វា។ ការសម្រេចចិត្តដែលនៅបើក ត្រូវសម្គាល់ថាបើក មិនមែនថាបានអនុម័តទេ។"
              />
            </p>
          </header>

          <div className={s.chapterGrid}>
            <ChapterIndex items={CHAPTERS} />

            <div className={s.chapterList}>
              {/* 01 — The mark */}
              <section id="mark" className={s.chapter} aria-labelledby="mark-title">
                <div className={s.chapterHead}>
                  <span className={s.chapterNum} aria-hidden="true">01</span>
                  <h3 id="mark-title" className={s.chapterTitle}>
                    <LocalText en="The mark" km="សញ្ញាសម្គាល់" />
                  </h3>
                </div>
                <p className={s.prose}>
                  <LocalText
                    en={<>The proposed mark is the blue and cyan fox in <code>brand/Fox.svg</code>. It appears in three forms: the original tile for icons and link previews, a transparent export derived from the same file for UI, and the single-colour <code>fox/Black.svg</code> for print tests. The originals stay untouched — the export is derived, never redrawn.</>}
                    km={<>សញ្ញាសម្គាល់ដែលស្នើឡើងគឺកញ្ជ្រោងពណ៌ខៀវ និងខៀវខ្ចីក្នុង <code>brand/Fox.svg</code>។ វាលេចឡើងជាបីទម្រង់៖ ក្បឿងដើមសម្រាប់រូបតំណាង និងមើលតំណជាមុន ឯកសារបង្ហាញថ្លាដែលកកើតពីឯកសារតែមួយសម្រាប់ UI និង <code>fox/Black.svg</code> ពណ៌តែមួយសម្រាប់ការសាកល្បងបោះពុម្ព។ ឯកសារដើមនៅតែមិនប៉ះពាល់ — ឯកសារបង្ហាញថ្លាកកើតមកពីវា មិនដែលគូរឡើងវិញឡើយ។</>}
                  />
                </p>
                <ul className={s.markForms}>
                  <li>
                    <span className={s.formPlate}><Image src="/brand/Fox.svg" alt="" width={1024} height={1024} sizes="(max-width: 640px) 66px, 110px" loading="lazy" unoptimized /></span>
                    <span className={s.formName}><LocalText en="Tile" km="ក្បឿង" /></span>
                    <code>brand/Fox.svg</code>
                  </li>
                  <li>
                    <span className={`${s.formPlate} ${s.formPlatePaper}`}><Image src="/brand-showcase/fox-transparent.svg" alt="" width={1024} height={1024} sizes="(max-width: 640px) 66px, 110px" loading="lazy" unoptimized /></span>
                    <span className={s.formName}><LocalText en="Transparent export" km="ឯកសារបង្ហាញថ្លា" /></span>
                    <code>public/brand-showcase/fox-transparent.svg</code>
                  </li>
                  <li>
                    <span className={`${s.formPlate} ${s.formPlatePaper}`}><Image src="/brand-showcase/fox-mono.svg" alt="" width={1024} height={1024} sizes="(max-width: 640px) 66px, 110px" loading="lazy" unoptimized /></span>
                    <span className={s.formName}><LocalText en="Mono print test" km="ការសាកល្បងបោះពុម្ពពណ៌តែមួយ" /></span>
                    <code>fox/Black.svg</code>
                  </li>
                </ul>
                <div className={s.paths}>
                  <CopyPath value="brand/Fox.svg" name="file path brand/Fox.svg" nameKm="ផ្លូវឯកសារ brand/Fox.svg" />
                  <CopyPath value="public/brand-showcase/fox-transparent.svg" name="file path public/brand-showcase/fox-transparent.svg" nameKm="ផ្លូវឯកសារ public/brand-showcase/fox-transparent.svg" />
                  <CopyPath value="fox/Black.svg" name="file path fox/Black.svg" nameKm="ផ្លូវឯកសារ fox/Black.svg" />
                </div>
                <div className={s.note}>
                  <p>
                    <LocalText
                      en={<> <strong>Enforced.</strong> The fox mark in <code>brand/Fox.svg</code> is the header and favicon mark on every page; <code>public/rayu-fox.png</code> no longer serves the brand lockup. <code>fox/Colors.html</code> is an internal recolour bench and changes no source file.</>}
                      km={<> <strong>អនុវត្តជាកាតព្វកិច្ច។</strong> សញ្ញាកញ្ជ្រោងក្នុង <code>brand/Fox.svg</code> គឺជាសញ្ញាសម្គាល់ក្បាលទំព័រ និង favicon លើគ្រប់ទំព័រ។ <code>public/rayu-fox.png</code> លែងបម្រើការផ្គុំយីហោទៀតហើយ។ <code>fox/Colors.html</code> គឺជាវេទិកាប្តូរពណ៌ផ្ទៃក្នុង ហើយមិនផ្លាស់ប្តូរឯកសារប្រភពណាមួយឡើយ។</>}
                    />
                  </p>
                </div>
              </section>

              {/* 02 — Mascots */}
              <section id="mascots" className={s.chapter} aria-labelledby="mascots-title">
                <div className={s.chapterHead}>
                  <span className={s.chapterNum} aria-hidden="true">02</span>
                  <h3 id="mascots-title" className={s.chapterTitle}>
                    <LocalText en="Mascots" km="តួអង្គម៉ាស្កូត" />
                  </h3>
                </div>
                <p className={s.prose}>
                  <LocalText
                    en={<>The fox is a guide, not wallpaper: it appears where a page teaches or helps a first run. Mascot art lives apart from the logo mark — the companion illustration in <code>fox/fox.svg</code> and the stills under <code>mascot/</code> — while the Blue Wolf pair and the other studies stay in the mascot room.</>}
                    km={<>កញ្ជ្រោងគឺជាអ្នកនាំផ្លូវ មិនមែនជាផ្ទាំងលម្អទេ៖ វាលេចឡើងនៅកន្លែងដែលទំព័របង្រៀន ឬជួយដល់ការចាប់ផ្តើមដំបូង។ រូបសិល្បៈម៉ាស្កូតស្ថិតដាច់ដោយឡែកពីសញ្ញាសម្គាល់យីហោ — រូបភាពមិត្តរួមដំណើរក្នុង <code>fox/fox.svg</code> និងរូបនៅក្រោម <code>mascot/</code> — រីឯគូ Blue Wolf និងការសិក្សាផ្សេងទៀតនៅក្នុងបន្ទប់ម៉ាស្កូត។</>}
                  />
                </p>
                <div className={s.mascotRow}>
                  <figure className={s.companionFigure}>
                    <LocalImage
                      src="/brand-showcase/fox-companion.svg"
                      enAlt="Rayu Companion illustration: a white arctic fox character with long dark-blue hair and a large blue-tipped tail, waving, dressed in a navy and white cropped jacket, pleated skirt and blue sneakers."
                      kmAlt="រូបភាព Rayu Companion៖ តួអង្គកញ្ជ្រោងអាកទិកពណ៌ស សក់ខៀវចាស់វែង និងកន្ទុយធំចុងពណ៌ខៀវ កំពុងគ្រវីដៃ ស្លៀកអាវខ្លីពណ៌ខៀវជ្រៅ និងស សំពត់ជ្រុង និងស្បែកជើងពណ៌ខៀវ។"
                      width={1000}
                      height={1600}
                      sizes="(max-width: 640px) calc(100vw - 78px), (max-width: 720px) calc(100vw - 102px), (max-width: 960px) calc(44vw - 67px), (max-width: 1200px) calc(41vw - 161px), 336px"
                      loading="lazy"
                      unoptimized
                    />
                    <figcaption>
                      <code>fox/fox.svg</code>
                      <span>
                        <LocalText
                          en="Rayu Companion — 1000 × 1600. Mascot art for teaching moments, not the logo mark."
                          km="Rayu Companion — 1000 × 1600។ រូបសិល្បៈម៉ាស្កូតសម្រាប់ឱកាសបង្រៀន មិនមែនសញ្ញាសម្គាល់យីហោទេ។"
                        />
                      </span>
                    </figcaption>
                  </figure>
                  <div className={s.mascotSide}>
                    <figure className={s.stillFigure}>
                      <LocalImage
                        src="/brand-showcase/rayu-mascot.png"
                        enAlt="The Rayu fox mascot waving, wearing a navy and blue zip hoodie with a fox shield on the chest, white shorts and blue trainers."
                        kmAlt="ម៉ាស្កូតកញ្ជ្រោង Rayu កំពុងគ្រវីដៃ ស្លៀកអាវស៊ីបពណ៌ខៀវជ្រៅ និងខៀវ មានខែលកញ្ជ្រោងនៅលើទ្រូង ខោខ្លីពណ៌ស និងស្បែកជើងពណ៌ខៀវ។"
                        width={864}
                        height={1152}
                        sizes="(max-width: 640px) calc(100vw - 70px), (max-width: 720px) calc(100vw - 94px), (max-width: 960px) calc(53vw - 65px), (max-width: 1200px) calc(51vw - 181px), 425px"
                        loading="lazy"
                      />
                      <figcaption>
                        <code>mascot/rayu-mascot.png</code>
                        <span>
                          <LocalText
                            en="The fox guide used on product surfaces."
                            km="កញ្ជ្រោងអ្នកនាំផ្លូវដែលប្រើលើផ្ទៃផលិតផល។"
                          />
                        </span>
                      </figcaption>
                    </figure>
                    <div className={s.sideNote}>
                      <p>
                        <LocalText
                          en="Show the fox when it teaches, and keep it off auth, checkout, billing, policy and admin tables."
                          km="បង្ហាញកញ្ជ្រោងនៅពេលវាបង្រៀន ហើយកុំដាក់វាលើទំព័រចូលគណនី ការទូទាត់ ការគិតថ្លៃ គោលការណ៍ និងតារាងគ្រប់គ្រង។"
                        />
                      </p>
                      <Link className={s.textLink} href="/brand/mascot">
                        <LocalText en="Open the mascot room" km="បើកបន្ទប់ម៉ាស្កូត" />
                      </Link>
                    </div>
                  </div>
                </div>
                <div className={s.paths}>
                  <CopyPath value="fox/fox.svg" name="file path fox/fox.svg" nameKm="ផ្លូវឯកសារ fox/fox.svg" />
                  <CopyPath value="mascot/rayu-mascot.png" name="file path mascot/rayu-mascot.png" nameKm="ផ្លូវឯកសារ mascot/rayu-mascot.png" />
                </div>
              </section>

              {/* 03 — Typography */}
              <section id="typography" className={s.chapter} aria-labelledby="typography-title">
                <div className={s.chapterHead}>
                  <span className={s.chapterNum} aria-hidden="true">03</span>
                  <h3 id="typography-title" className={s.chapterTitle}>
                    <LocalText en="Typography" km="ពុម្ពអក្សរ" />
                  </h3>
                </div>
                <p className={s.prose}>
                  <LocalText
                    en="Rayu Custom Color sets headings and titles — the wordmark and short display lines, including the chapter numerals on this page — and never body copy. Rayu Khmer sets them in Khmer. Kantumruy Pro carries body copy, UI, navigation and buttons, and JetBrains Mono stays on paths, commands and numerals."
                    km="Rayu Custom Color រៀបចំចំណងជើង — ពាក្យសម្គាល់យីហោ និងបន្ទាត់បង្ហាញខ្លីៗ រួមទាំងលេខជំពូកនៅទំព័រនេះ — ហើយមិនដែលប្រើសម្រាប់អត្ថបទធម្មតាឡើយ។ Rayu Khmer រៀបចំពួកវាជាភាសាខ្មែរ។ Kantumruy Pro ទទួលបន្ទុកអត្ថបទធម្មតា UI ម៉ឺនុយ និងប៊ូតុង រីឯ JetBrains Mono នៅតែប្រើសម្រាប់ផ្លូវឯកសារ ពាក្យបញ្ជា និងលេខ។"
                  />
                </p>
                <div className={s.typeSpecimen}>
                  <div className={s.typeRow}>
                    <span className={s.typeEn}>Rayu Code</span>
                    <span className={s.typeMeta}>
                      <code>brand/RayuCustom-Color.woff</code>{' '}
                      <LocalText en="Headings and titles, Regular 400." km="ចំណងជើង ទម្ងន់ Regular 400។" />
                    </span>
                  </div>
                  <div className={s.typeRow}>
                    <span className={s.typeKm} lang="km">រាយុកូដ</span>
                    <span className={s.typeMeta}>
                      <code>brand/RayuKhmer-Regular.woff</code>{' '}
                      <LocalText en="Khmer brand moments, Regular only." km="ឱកាសយីហោខ្មែរ មានតែ Regular។" />
                    </span>
                  </div>
                  <div className={s.typeRow}>
                    <span className={s.typeBody}>One request enters; the reviewed diff comes back.</span>
                    <span className={s.typeMeta}>
                      <code>brand/KantumruyPro-Latin.woff2</code>{' '}
                      <LocalText en="Body and UI, 16 px." km="អត្ថបទ និង UI 16 px។" />
                    </span>
                  </div>
                </div>
                <div className={s.paths}>
                  <CopyPath value="brand/RayuCustom-Color.woff" name="file path brand/RayuCustom-Color.woff" nameKm="ផ្លូវឯកសារ brand/RayuCustom-Color.woff" />
                  <CopyPath value="brand/RayuKhmer-Regular.woff" name="file path brand/RayuKhmer-Regular.woff" nameKm="ផ្លូវឯកសារ brand/RayuKhmer-Regular.woff" />
                  <CopyPath value="brand/KantumruyPro-Latin.woff2" name="file path brand/KantumruyPro-Latin.woff2" nameKm="ផ្លូវឯកសារ brand/KantumruyPro-Latin.woff2" />
                </div>
                <p className={s.afterNote}>
                  <LocalText
                    en={<>Rayu Custom Color is the heading and title face on every page, loaded through <code>brand/brand.css</code> and set with <code>var(--rayu-heading)</code>.{' '}<Link className={s.textLink} href="/brand/typography">Open the type specimen and live tester</Link></>}
                    km={<>Rayu Custom Color គឺជាពុម្ពអក្សរចំណងជើងលើគ្រប់ទំព័រ ផ្ទុកតាម <code>brand/brand.css</code> និងកំណត់ដោយ <code>var(--rayu-heading)</code>។{' '}<Link className={s.textLink} href="/brand/typography">បើកគំរូពុម្ពអក្សរ និងកម្មវិធីសាកប្រើផ្ទាល់</Link></>}
                  />
                </p>
              </section>

              {/* 04 — In product */}
              <section id="in-product" className={s.chapter} aria-labelledby="in-product-title">
                <div className={s.chapterHead}>
                  <span className={s.chapterNum} aria-hidden="true">04</span>
                  <h3 id="in-product-title" className={s.chapterTitle}>
                    <LocalText en="In product" km="ក្នុងផលិតផល" />
                  </h3>
                </div>
                <p className={s.prose}>
                  <LocalText
                    en="Reading pages sit on the Blue Aurora base; product evidence sits on an inset base stage inside a raised card with a hairline border and a restrained shadow. Action blue marks the next action, body links and the active relay trace; primary blue is reserved for focus rings, icons, borders and large display fills — never normal-size text or body copy."
                    km="ទំព័រអានអង្គុយលើមូលដ្ឋាន Blue Aurora; ភស្តុតាងផលិតផលអង្គុយលើឆាកមូលដ្ឋានស្រុតចូលក្នុងកាតលើក ជាមួយបន្ទាត់ស៊ុមស្តើង និងស្រមោលថ្មម៉ម។ ខៀវសកម្មភាពសម្គាល់សកម្មភាពបន្ទាប់ តំណអត្ថបទ និងរលកបណ្តាញសកម្ម។ ខៀវចម្បងបម្រុងទុកសម្រាប់ចិញ្ចៀនផ្តោត រូបតំណាង ស៊ុម និងផ្ទាំងបង្ហាញធំៗ — មិនដែលប្រើលើអក្សរទំហំធម្មតា ឬអត្ថបទធម្មតាឡើយ។"
                  />
                </p>
                <figure className={s.evidence}>
                  <div className={s.evidenceFrame}>
                    <LocalImage
                      src="/media/agent-to-workers.webp"
                      enAlt="Existing RayuCode illustration: a glowing agent core sending light routes to three smaller worker nodes on a dark violet stage."
                      kmAlt="រូបភាព RayuCode ដែលមានស្រាប់៖ ស្នូលភ្នាក់ងារភ្លឺចាំងបញ្ជូនផ្លូវពន្លឺទៅកាន់ថ្នាំងកម្មករតូចជាងបី លើឆាកពណ៌ស្វាយងងឹត។"
                      width={1774}
                      height={887}
                      sizes="(max-width: 640px) calc(100vw - 62px), (max-width: 960px) calc(100vw - 86px), (max-width: 1200px) calc(95vw - 296px), 832px"
                      loading="lazy"
                    />
                  </div>
                  <figcaption>
                    <code>public/media/agent-to-workers.webp</code>
                    <span>
                      <LocalText
                        en="Existing product capture, kept for continuity. It belongs to the earlier swarm visual; the Relay trace takes over on rebuilt pages."
                        km="រូបថតផលិតផលដែលមានស្រាប់ រក្សាទុកដើម្បីភាពបន្ត។ វាជារបស់រូបភាព swarm មុនៗ; រលក Relay ជំនួសនៅលើទំព័រដែលបានសាងសង់ឡើងវិញ។"
                      />
                    </span>
                  </figcaption>
                </figure>

                <div className={s.palette}>
                  <h4 className={s.miniHead}>
                    <LocalText en="The Blue Aurora palette" km="ក្តារពណ៌ Blue Aurora" />
                  </h4>
                  <ul className={s.swatches}>
                    {PALETTE.map((color) => (
                      <li key={color.name}>
                        <span
                          className={s.chip}
                          style={{ background: color.hex }}
                          data-light={color.light ? 'true' : undefined}
                          aria-hidden="true"
                        />
                        <span className={s.chipName}>
                          <LocalText en={color.name} km={color.nameKm} />
                        </span>
                        <code>{color.hex}</code>
                      </li>
                    ))}
                  </ul>
                  <p className={s.paletteNote}>
                    <LocalText
                      en={<>Measured pairs: <code>#FFFFFF</code> on <code>#050B1C</code> 19.61:1, <code>#B9CFF0</code> on <code>#050B1C</code> 12.37:1, <code>#8FA8D8</code> on <code>#050B1C</code> 8.18:1, <code>#3B8BFF</code> on <code>#050B1C</code> 5.90:1; <code>#006EFF</code> on <code>#050B1C</code> is 4.36:1, UI only. Primary button <code>#050B1C</code> on <code>#3B8BFF</code> 5.90:1; inverse <code>#050B1C</code> on <code>#FFFFFF</code> 19.61:1. <code>#FFFFFF</code> on <code>#006EFF</code> is 4.49:1 and on <code>#3B8BFF</code> 3.32:1 — neither carries 16 px text; <code>#006EFF</code> is for focus rings, icons and large display text only. <code>#3B8BFF</code> on <code>#1B315A</code> is 3.87:1 (large text or UI only) and <code>#006EFF</code> on <code>#1B315A</code> is 2.86:1, so <code>#1B315A</code> is never a control boundary or focus ring. Fox blue and cyan live inside the artwork only — never in UI text or actions.</>}
                      km={<>គូពណ៌ដែលបានវាស់៖ <code>#FFFFFF</code> លើ <code>#050B1C</code> 19.61:1, <code>#B9CFF0</code> លើ <code>#050B1C</code> 12.37:1, <code>#8FA8D8</code> លើ <code>#050B1C</code> 8.18:1, <code>#3B8BFF</code> លើ <code>#050B1C</code> 5.90:1; <code>#006EFF</code> លើ <code>#050B1C</code> គឺ 4.36:1 សម្រាប់តែ UI។ ប៊ូតុងចម្បង <code>#050B1C</code> លើ <code>#3B8BFF</code> 5.90:1; ប៊ូតុងបញ្ច្រាស <code>#050B1C</code> លើ <code>#FFFFFF</code> 19.61:1។ <code>#FFFFFF</code> លើ <code>#006EFF</code> គឺ 4.49:1 ហើយលើ <code>#3B8BFF</code> គឺ 3.32:1 — ទាំងពីរមិនមែនសម្រាប់អក្សរ 16 px ឡើយ; <code>#006EFF</code> សម្រាប់តែចិញ្ចៀនផ្តោត រូបតំណាង និងអក្សរបង្ហាញធំៗប៉ុណ្ណោះ។ <code>#3B8BFF</code> លើ <code>#1B315A</code> គឺ 3.87:1 (អក្សរធំ ឬ UI ប៉ុណ្ណោះ) ហើយ <code>#006EFF</code> លើ <code>#1B315A</code> គឺ 2.86:1 ដូច្នេះ <code>#1B315A</code> មិនដែលជាព្រំប្រទល់គ្រប់គ្រង ឬចិញ្ចៀនផ្តោតឡើយ។ ខៀវ និងខៀវខ្ចីរបស់កញ្ជ្រោងស្ថិតនៅក្នុងរូបតែប៉ុណ្ណោះ — មិនដែលប្រើលើអក្សរ UI ឬសកម្មភាពឡើយ។</>}
                    />
                  </p>
                </div>
              </section>

              {/* 05 — Licensing and handoff */}
              <section id="handoff" className={s.chapter} aria-labelledby="handoff-title">
                <div className={s.chapterHead}>
                  <span className={s.chapterNum} aria-hidden="true">05</span>
                  <h3 id="handoff-title" className={s.chapterTitle}>
                    <LocalText en="Licensing and handoff" km="អាជ្ញាបណ្ណ និងការប្រគល់បន្ត" />
                  </h3>
                </div>
                <p className={s.prose}>
                  <LocalText
                    en="Kantumruy Pro is SIL OFL 1.1, and Rayu Khmer is a modified OFL derivative, so its attribution ships wherever its outlines appear. Rayu Custom Color and Rayu Custom Regular have no licence file on disk yet: they are marked internal review, with no font downloads and no public release until provenance is written and approved."
                    km="Kantumruy Pro មានអាជ្ញាបណ្ណ SIL OFL 1.1 ហើយ Rayu Khmer គឺជាកម្មវត្ថុបន្សាំ OFL ដូច្នេះការផ្តល់កិត្តិនាមរបស់វាត្រូវភ្ជាប់ជាមួយគ្រប់កន្លែងដែលរូបអក្សររបស់វាលេចឡើង។ Rayu Custom Color និង Rayu Custom Regular មិនទាន់មានឯកសារអាជ្ញាបណ្ណនៅលើឌីសនៅឡើយទេ៖ ពួកវាត្រូវសម្គាល់ថាកំពុងពិនិត្យផ្ទៃក្នុង គ្មានការទាញយកពុម្ពអក្សរ និងគ្មានការបង្ហាញជាសាធារណៈ រហូតដល់ប្រភពដើមត្រូវបានសរសេរ និងអនុម័ត។"
                  />
                </p>
                <ul className={s.handoffList}>
                  {HANDOFF.map((item) => (
                    <li key={item.title} data-status={item.status}>
                      <span className={s.handoffDot} aria-hidden="true" />
                      <div>
                        <b><LocalText en={item.title} km={item.titleKm} /></b>
                        <span><LocalText en={item.body} km={item.bodyKm} /></span>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className={s.paths}>
                  <CopyPath value="text/khmer/OFL.txt" name="file path text/khmer/OFL.txt" nameKm="ផ្លូវឯកសារ text/khmer/OFL.txt" />
                  <CopyPath value="text/khmer/README.md" name="file path text/khmer/README.md" nameKm="ផ្លូវឯកសារ text/khmer/README.md" />
                </div>
              </section>
            </div>
          </div>
        </section>

        <nav className={s.continue} aria-labelledby="brand-continue-title">
          <span id="brand-continue-title" style={HIDDEN_LABEL}>
            <LocalText en="Continue the brand tour" km="បន្តដំណើរកម្សាន្តយីហោ" />
          </span>
          <Link href="/brand/mascot" className={s.nextRow}>
            <span className={s.nextKicker}>
              <LocalText en="Mascot room" km="បន្ទប់ម៉ាស្កូត" />
            </span>
            <span className={s.nextTitle}>
              <LocalText
                en="The guide, the Blue Wolf pair and the reference shelf"
                km="អ្នកនាំផ្លូវ គូ Blue Wolf និងធ្នើឯកសារយោង"
              />
            </span>
          </Link>
          <Link href="/brand/typography" className={s.nextRow}>
            <span className={s.nextKicker}>
              <LocalText en="Typography" km="ពុម្ពអក្សរ" />
            </span>
            <span className={s.nextTitle}>
              <LocalText
                en="Type specimen, live tester and focus lens"
                km="គំរូពុម្ពអក្សរ កម្មវិធីសាកប្រើផ្ទាល់ និងកញ្ចក់ផ្តោត"
              />
            </span>
          </Link>
        </nav>
      </div>
    </main>
  )
}
