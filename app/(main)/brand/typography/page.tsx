import Image, { type ImageProps } from 'next/image'
import Link from 'next/link'
import { pageMetadata } from '@/lib/pageMetadata'
import LocalText from '../../components/LocalText'
import CopyPath from '../_components/CopyPath'
import TypeTester from '../_components/TypeTester'
import s from './typography.module.css'

export const metadata = pageMetadata({
  title: 'Typography specimen',
  description:
    'The Rayu Code type specimen: a live editable proof sheet in Rayu Custom Color and Rayu Khmer, a focus lens over whole character clusters, real proof sheets and verified font stacks.',
  path: '/brand/typography',
})

/* Stacks registered by the canonical brand stylesheet public/brand/brand.css. */
const STACK_CUSTOM = 'font-family: "Rayu Custom Color", "Rayu Khmer", "Kantumruy Pro", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;'
const STACK_HEADING = 'font-family: var(--rayu-heading);'
const STACK_KHMER_BRAND = 'font-family: "Rayu Khmer", "Kantumruy Pro", ui-sans-serif, system-ui, sans-serif;'
const STACK_KHMER_BODY = 'font-family: "Kantumruy Pro", ui-sans-serif, system-ui, sans-serif;'
const STACK_MONO = 'font-family: var(--font-mono), ui-monospace, "SF Mono", Menlo, Consolas, monospace;'

const ROLES = [
  {
    face: 'Rayu Custom Color',
    use: 'Headings and titles: wordmark, hero lines, short display and chapter numerals. Latin, Regular 400.',
    useKm: 'ចំណងជើង៖ ពាក្យសម្គាល់យីហោ បន្ទាត់ hero បង្ហាញខ្លីៗ និងលេខជំពូក។ ឡាតាំង Regular 400។',
    avoid: 'Body copy; never synthesise bold.',
    avoidKm: 'អត្ថបទធម្មតា; កុំបង្កើតអក្សរដិតសិប្បនិម្មិត។',
  },
  {
    face: 'Rayu Khmer',
    use: 'Headings and titles in Khmer, Regular only.',
    useKm: 'ចំណងជើងជាភាសាខ្មែរ Regular តែប៉ុណ្ណោះ។',
    avoid: 'Body text; never synthesise bold.',
    avoidKm: 'អត្ថបទធម្មតា; កុំបង្កើតអក្សរដិតសិប្បនិម្មិត។',
  },
  {
    face: 'Kantumruy Pro',
    use: 'Paragraphs, body copy, UI, navigation and buttons in Latin and Khmer; 16 px with 1.5 / 1.8 leading.',
    useKm: 'កថាខណ្ឌ អត្ថបទធម្មតា UI ម៉ឺនុយ និងប៊ូតុង ជាឡាតាំង និងខ្មែរ; 16 px ជាមួយចន្លោះបន្ទាត់ 1.5 / 1.8។',
    avoid: 'Uppercase or tracking on Khmer.',
    avoidKm: 'អក្សរធំ ឬចន្លោះអក្សរលើភាសាខ្មែរ។',
  },
  {
    face: 'JetBrains Mono',
    use: 'Code, commands, paths, model IDs and numeric columns with tabular numerals.',
    useKm: 'កូដ ពាក្យបញ្ជា ផ្លូវឯកសារ លេខសម្គាល់ម៉ូដែល និងជួរឈរលេខជាមួយលេខតារាង។',
    avoid: 'Headings, body copy or labels that are not data.',
    avoidKm: 'ចំណងជើង អត្ថបទធម្មតា ឬស្លាកដែលមិនមែនទិន្នន័យ។',
  },
] as const

function LocalImage({ enAlt, kmAlt, ...props }: Omit<ImageProps, 'alt'> & { enAlt: string; kmAlt: string }) {
  return (
    <LocalText
      en={<Image alt={enAlt} {...props} />}
      km={<Image alt={kmAlt} {...props} />}
    />
  )
}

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

export default function TypographyPage() {
  return (
    <main className={s.page}>
      <div className={s.wrap}>
        <header className={s.head}>
          <h1 className={s.title}>
            <LocalText en="Rayu in letters" km="Rayu ក្នុងអក្សរ" />
          </h1>
          <p className={s.intro}>
            <LocalText
              en="Rayu Custom Color sets headings and titles in Latin and Rayu Khmer sets them in Khmer; Kantumruy Pro carries body copy, UI, navigation and buttons; JetBrains Mono stays on paths, code and numerals. Edit the proof sheet below, then open the focus lens to inspect one whole cluster at a time — Khmer vowels and coeng stacks stay together."
              km="Rayu Custom Color រៀបចំចំណងជើងជាអក្សរឡាតាំង ហើយ Rayu Khmer រៀបចំជាភាសាខ្មែរ។ Kantumruy Pro ទទួលបន្ទុកអត្ថបទធម្មតា UI ម៉ឺនុយ និងប៊ូតុង។ JetBrains Mono នៅតែប្រើសម្រាប់ផ្លូវឯកសារ កូដ និងលេខ។ កែសន្លឹកបង្ហាញខាងក្រោម បន្ទាប់មកបើកកញ្ចក់ផ្តោត ដើម្បីពិនិត្យមួយចង្រ្កុមពេញៗម្តង — ស្រៈខ្មែរ និងជួរជើងអក្សរនៅជាមួយគ្នា។"
            />
          </p>
        </header>

        <div className={s.testerWrap}>
          <TypeTester />
        </div>

        {/* 1 — Wordmark */}
        <section className={s.section} aria-labelledby="wordmark-title">
          <div className={s.sectionHead}>
            <h2 id="wordmark-title" className={s.h2}>
              <LocalText en="Wordmark" km="ពាក្យសម្គាល់យីហោ" />
            </h2>
            <p className={s.lead}>
              <LocalText
                en="Headings and titles use two cuts. Rayu Custom Color is a single Regular weight for Latin headings — the wordmark and short display lines; Rayu Khmer sets the Khmer companion. Neither is a body face, and no bold is synthesised."
                km="ចំណងជើងប្រើពុម្ពអក្សរពីរ។ Rayu Custom Color មានទម្ងន់ Regular តែមួយសម្រាប់ចំណងជើងឡាតាំង — ពាក្យសម្គាល់យីហោ និងបន្ទាត់បង្ហាញខ្លីៗ។ Rayu Khmer រៀបចំសម្រាប់ភាសាខ្មែរ។ ទាំងពីរមិនមែនពុម្ពអក្សរអត្ថបទធម្មតាទេ ហើយគ្មានការបង្កើតអក្សរដិតសិប្បនិម្មិតឡើយ។"
              />
            </p>
          </div>
          <div className={s.duo}>
            <figure className={s.markProof}>
              <span className={s.proofEn} lang="en">Rayu Code</span>
              <figcaption>
                <code>brand/RayuCustom-Color.woff</code>
                <span>
                  <LocalText
                    en="Rayu Custom Color Regular 400 — Latin headings and titles."
                    km="Rayu Custom Color Regular 400 — ចំណងជើងឡាតាំង។"
                  />
                </span>
              </figcaption>
            </figure>
            <figure className={s.markProof}>
              <span className={s.proofKm} lang="km">រាយុកូដ</span>
              <figcaption>
                <code>brand/RayuKhmer-Regular.woff</code>
                <span>
                  <LocalText
                    en="Rayu Khmer Regular 400 — Khmer brand moments. Latin in the same line falls to Kantumruy Pro."
                    km="Rayu Khmer Regular 400 — ឱកាសយីហោខ្មែរ។ អក្សរឡាតាំងក្នុងបន្ទាត់តែមួយប្រើ Kantumruy Pro។"
                  />
                </span>
              </figcaption>
            </figure>
          </div>
          <p className={s.note}>
            <LocalText
              en={<>The existing lockup in <code>public/rayucode-logo-horizontal.png</code> stays untouched until the mark decision is recorded. Rayu Custom Color is the heading face on every page — loaded from <code>public/brand/brand.css</code> and set with <code>var(--rayu-heading)</code>.</>}
              km={<>ការផ្គុំយីហោដែលមានស្រាប់ក្នុង <code>public/rayucode-logo-horizontal.png</code> នៅតែមិនប៉ះពាល់ រហូតដល់ការសម្រេចចិត្តអំពីសញ្ញាសម្គាល់ត្រូវបានកត់ត្រា។ Rayu Custom Color គឺជាពុម្ពអក្សរចំណងជើងលើគ្រប់ទំព័រ — ផ្ទុកពី <code>public/brand/brand.css</code> ហើយកំណត់ដោយ <code>var(--rayu-heading)</code>។</>}
            />
          </p>
          <div className={s.stackList}>
            <div className={s.stackItem}>
              <span className={s.stackLabel}>
                <LocalText en="Rayu Custom Color stack" km="ឈុតពុម្ពអក្សរ Rayu Custom Color" />
              </span>
              <CopyPath
                value={STACK_CUSTOM}
                name="Rayu Custom Color font stack"
                nameKm="ឈុតពុម្ពអក្សរ Rayu Custom Color"
              />
            </div>
            <div className={s.stackItem}>
              <span className={s.stackLabel}>
                <LocalText en="Heading role" km="តួនាទីចំណងជើង" />
              </span>
              <CopyPath
                value={STACK_HEADING}
                name="Heading role font stack"
                nameKm="ឈុតពុម្ពអក្សរសម្រាប់ចំណងជើង"
              />
            </div>
          </div>
        </section>

        {/* 2 — Latin text */}
        <section className={s.section} aria-labelledby="latin-title">
          <div className={s.sectionHead}>
            <h2 id="latin-title" className={s.h2}>
              <LocalText en="Latin text" km="អក្សរឡាតាំង" />
            </h2>
            <p className={s.lead}>
              <LocalText
                en="Rayu Custom Color is the heading cut: use it for titles and short display lines, never for paragraphs. Kantumruy Pro carries body copy, interface and navigation at 16 px with a 1.5 line height. Both proof sheets below come straight from the type build."
                km="Rayu Custom Color គឺជាពុម្ពអក្សរចំណងជើង៖ ប្រើសម្រាប់ចំណងជើង និងបន្ទាត់បង្ហាញខ្លីៗ មិនដែលប្រើសម្រាប់កថាខណ្ឌឡើយ។ Kantumruy Pro ទទួលបន្ទុកអត្ថបទធម្មតា ចំណុចប្រទាក់ និងម៉ឺនុយ នៅ 16 px ជាមួយកម្ពស់បន្ទាត់ 1.5។ សន្លឹកបង្ហាញទាំងពីរខាងក្រោមមកពីការបង្កើតពុម្ពអក្សរដោយផ្ទាល់។"
              />
            </p>
          </div>
          <div className={s.proofs}>
            <figure className={s.proofFigure}>
              <LocalImage
                src="/brand-showcase/contact-sheet-upper.png"
                enAlt="Proof sheet of Rayu Custom capital letters and symbols, white glyphs with blue tracer outlines on a dark ground."
                kmAlt="សន្លឹកបង្ហាញអក្សរធំ និងសញ្ញារបស់ Rayu Custom ជាអក្សរពណ៌សមានបន្ទាត់គូសពណ៌ខៀវលើផ្ទៃងងឹត។"
                width={3913}
                height={1640}
                sizes="(max-width: 640px) calc(100vw - 62px), (max-width: 1200px) calc(100vw - 90px), 1110px"
                loading="lazy"
              />
              <figcaption>
                <code>text/custom/contact_sheet_upper.png</code>
                <span>
                  <LocalText
                    en="Uppercase proof. The blue overlay is the tracer bound, not a shipping colour."
                    km="គំរូអក្សរធំ។ ស្រទាប់ពណ៌ខៀវជាព្រំដែនតាមដាន មិនមែនជាពណ៌ប្រើប្រាស់ពិតទេ។"
                  />
                </span>
              </figcaption>
            </figure>
            <figure className={s.proofFigure}>
              <LocalImage
                src="/brand-showcase/contact-sheet-lower.png"
                enAlt="Proof sheet of Rayu Custom lowercase letters with blue tracer outlines on a dark ground."
                kmAlt="សន្លឹកបង្ហាញអក្សរតូចរបស់ Rayu Custom មានបន្ទាត់គូសពណ៌ខៀវលើផ្ទៃងងឹត។"
                width={3524}
                height={1373}
                sizes="(max-width: 640px) calc(100vw - 62px), (max-width: 1200px) calc(100vw - 90px), 1110px"
                loading="lazy"
              />
              <figcaption>
                <code>text/custom/contact_sheet_lower.png</code>
                <span>
                  <LocalText
                    en="Lowercase proof from the same type build."
                    km="គំរូអក្សរតូចពីការបង្កើតពុម្ពអក្សរដូចគ្នា។"
                  />
                </span>
              </figcaption>
            </figure>
          </div>
          <div className={s.stackList}>
            <div className={s.stackItem}>
              <span className={s.stackLabel}>
                <LocalText en="Rayu Custom Color stack" km="ឈុតពុម្ពអក្សរ Rayu Custom Color" />
              </span>
              <CopyPath
                value={STACK_CUSTOM}
                name="Rayu Custom Color font stack"
                nameKm="ឈុតពុម្ពអក្សរ Rayu Custom Color"
              />
            </div>
            <div className={s.stackItem}>
              <span className={s.stackLabel}>
                <LocalText en="Kantumruy Pro stack" km="ឈុតពុម្ពអក្សរ Kantumruy Pro" />
              </span>
              <CopyPath
                value={STACK_KHMER_BODY}
                name="Kantumruy Pro font stack"
                nameKm="ឈុតពុម្ពអក្សរ Kantumruy Pro"
              />
            </div>
          </div>
        </section>

        {/* 3 — Khmer text */}
        <section className={s.section} aria-labelledby="khmer-title">
          <div className={s.sectionHead}>
            <h2 id="khmer-title" className={s.h2}>
              <LocalText en="Khmer text" km="អក្សរខ្មែរ" />
            </h2>
            <p className={s.lead}>
              <LocalText
                en={<>Set Khmer passages at 16 px with line height 1.8 and <code>lang=&quot;km&quot;</code>. Never track, uppercase or synthesise bold: Rayu Khmer ships Regular only, so weight comes from Kantumruy Pro Bold.</>}
                km={<>រៀបចំអត្ថបទខ្មែរនៅ 16 px ជាមួយកម្ពស់បន្ទាត់ 1.8 និង <code>lang=&quot;km&quot;</code>។ កុំបន្ថែមចន្លោះអក្សរ ធ្វើអក្សរធំ ឬបង្កើតអក្សរដិតសិប្បនិម្មិត៖ Rayu Khmer មានតែ Regular ដូច្នេះទម្ងន់មកពី Kantumruy Pro Bold។</>}
              />
            </p>
          </div>
          <div className={s.khmerRows}>
            <div className={s.khmerRow}>
              <span className={s.khmerBrand} lang="km">ភាសាខ្មែរ</span>
              <span className={s.khmerMeta}>
                <code>brand/RayuKhmer-Regular.woff</code>{' '}
                <LocalText
                  en="Brand moments, Regular 400, line height 1.8."
                  km="ឱកាសយីហោ Regular 400 កម្ពស់បន្ទាត់ 1.8។"
                />
              </span>
            </div>
            <div className={s.khmerRow}>
              <span className={s.khmerBody} lang="km">
                រាយុកូដ — ភាសាខ្មែរ ០១២៣៤៥៦៧៨៩
              </span>
              <span className={s.khmerMeta}>
                <code>brand/KantumruyPro-Khmer.woff2</code>{' '}
                <LocalText
                  en="Reading text, 16 px / 1.8, lang set to km."
                  km="អត្ថបទអាន 16 px / 1.8 កំណត់ lang ជា km។"
                />
              </span>
            </div>
          </div>
          <p className={s.attribution}>
            <LocalText
              en="Kantumruy Pro is © 2022 The Kantumruy Pro Project Authors, licensed under SIL OFL 1.1. Rayu Khmer is a modified OFL derivative built on its skeleton — attribution ships with it wherever its outlines appear."
              km="Kantumruy Pro គឺ © 2022 The Kantumruy Pro Project Authors ចេញអាជ្ញាបណ្ណក្រោម SIL OFL 1.1។ Rayu Khmer គឺជាកម្មវត្ថុបន្សាំ OFL ដែលកសាងលើគ្រោងឆ្អឹងរបស់វា — ការផ្តល់កិត្តិនាមភ្ជាប់ជាមួយវាគ្រប់កន្លែងដែលរូបអក្សររបស់វាលេចឡើង។"
            />{' '}
            <span className={s.smallPath}>text/khmer/OFL.txt</span>
          </p>
          <figure className={`${s.proofFigure} ${s.proofNarrow}`}>
            <LocalImage
              src="/brand-showcase/khmer-preview.png"
              enAlt="Proof of Rayu Khmer consonants, dependent vowels, numerals and punctuation in three rows on a dark ground."
              kmAlt="គំរូព្យញ្ជនៈ ស្រៈពឹងផ្អែក លេខ និងសញ្ញាវណ្ណយុត្តរបស់ Rayu Khmer បីជួរលើផ្ទៃងងឹត។"
              width={1500}
              height={420}
              sizes="(max-width: 640px) calc(100vw - 62px), (max-width: 1200px) calc(100vw - 90px), 1110px"
              loading="lazy"
            />
            <figcaption>
              <code>text/khmer/preview_text.png</code>
              <span>
                <LocalText
                  en="Khmer proof sheet: base consonants, dependent vowels and signs, numerals and punctuation."
                  km="សន្លឹកបង្ហាញខ្មែរ៖ ព្យញ្ជនៈមូលដ្ឋាន ស្រៈពឹងផ្អែក និងសញ្ញា លេខ និងវណ្ណយុត្ត។"
                />
              </span>
            </figcaption>
          </figure>
          <div className={s.stackList}>
            <div className={s.stackItem}>
              <span className={s.stackLabel}>
                <LocalText en="Rayu Khmer stack" km="ឈុតពុម្ពអក្សរ Rayu Khmer" />
              </span>
              <CopyPath
                value={STACK_KHMER_BRAND}
                name="Rayu Khmer font stack"
                nameKm="ឈុតពុម្ពអក្សរ Rayu Khmer"
              />
            </div>
            <div className={s.stackItem}>
              <span className={s.stackLabel}>
                <LocalText en="Kantumruy Pro stack" km="ឈុតពុម្ពអក្សរ Kantumruy Pro" />
              </span>
              <CopyPath
                value={STACK_KHMER_BODY}
                name="Kantumruy Pro font stack"
                nameKm="ឈុតពុម្ពអក្សរ Kantumruy Pro"
              />
            </div>
          </div>
        </section>

        {/* 4 — Numerals and symbols */}
        <section className={s.section} aria-labelledby="numerals-title">
          <div className={s.sectionHead}>
            <h2 id="numerals-title" className={s.h2}>
              <LocalText en="Numerals and symbols" km="លេខ និងសញ្ញា" />
            </h2>
            <p className={s.lead}>
              <LocalText
                en="Numerals keep their own line. Rayu Custom Color and Rayu Khmer each carry their digit sets, and JetBrains Mono holds tabular numerals for tables and readouts."
                km="លេខរក្សាបន្ទាត់រៀងខ្លួន។ Rayu Custom Color និង Rayu Khmer មានសំណុំលេខរៀងៗខ្លួន ហើយ JetBrains Mono ផ្ទុកលេខតារាងសម្រាប់តារាង និងការអានលេខ។"
              />
            </p>
          </div>
          <dl className={s.numeralList}>
            <div>
              <dt>
                <LocalText
                  en="Rayu Custom Color — Latin digits and symbols"
                  km="Rayu Custom Color — លេខ និងសញ្ញាឡាតាំង"
                />
              </dt>
              <dd className={s.numEn}>0123456789 !?&amp;@#%+=/()[]</dd>
            </div>
            <div>
              <dt>
                <LocalText
                  en="Rayu Khmer — Khmer digits and signs"
                  km="Rayu Khmer — លេខ និងសញ្ញាខ្មែរ"
                />
              </dt>
              <dd className={s.numKm} lang="km">០១២៣៤៥៦៧៨៩ ។ ៕ ៖</dd>
            </div>
            <div>
              <dt>
                <LocalText en="JetBrains Mono — tabular numerals" km="JetBrains Mono — លេខតារាង" />
              </dt>
              <dd className={s.numMono}>0123456789 · 4.04 MB · 27 clips</dd>
            </div>
          </dl>
          <figure className={`${s.proofFigure} ${s.proofNarrow}`}>
            <LocalImage
              src="/brand-showcase/contact-sheet-digits.png"
              enAlt="Proof sheet of Rayu Custom Color digits and punctuation with blue tracer outlines on a dark ground."
              kmAlt="សន្លឹកបង្ហាញលេខ និងវណ្ណយុត្តរបស់ Rayu Custom Color មានបន្ទាត់គូសពណ៌ខៀវលើផ្ទៃងងឹត។"
              width={3344}
              height={2222}
              sizes="(max-width: 640px) calc(100vw - 62px), (max-width: 1200px) calc(100vw - 90px), 1110px"
              loading="lazy"
            />
            <figcaption>
              <code>text/custom/contact_sheet_digits_symbols.png</code>
              <span>
                <LocalText
                  en="Digits and symbols proof from the Rayu Custom Color build."
                  km="គំរូលេខ និងសញ្ញាពីការបង្កើត Rayu Custom Color។"
                />
              </span>
            </figcaption>
          </figure>
          <div className={s.stackList}>
            <div className={s.stackItem}>
              <span className={s.stackLabel}>
                <LocalText en="JetBrains Mono stack" km="ឈុតពុម្ពអក្សរ JetBrains Mono" />
              </span>
              <CopyPath
                value={STACK_MONO}
                name="JetBrains Mono font stack"
                nameKm="ឈុតពុម្ពអក្សរ JetBrains Mono"
              />
            </div>
          </div>
        </section>

        {/* 5 — In product */}
        <section className={s.section} aria-labelledby="product-type-title">
          <div className={s.sectionHead}>
            <h2 id="product-type-title" className={s.h2}>
              <LocalText en="In product" km="ក្នុងផលិតផល" />
            </h2>
            <p className={s.lead}>
              <LocalText
                en="Four faces, each with one job. When a font fails to load, the page falls back to system stacks and the status line above the proof sheet says so — the sample text never changes."
                km="ពុម្ពអក្សរបួន នីមួយៗមានតួនាទីតែមួយ។ នៅពេលពុម្ពអក្សរផ្ទុកមិនបាន ទំព័រប្រើឈុតប្រព័ន្ធជំនួស ហើយបន្ទាត់ស្ថានភាពខាងលើសន្លឹកបង្ហាញនឹងប្រាប់ — អត្ថបទគំរូមិនដែលផ្លាស់ប្តូរឡើយ។"
              />
            </p>
          </div>
          <dl className={s.roles}>
            {ROLES.map((role) => (
              <div key={role.face} className={s.roleRow}>
                <dt className={s.roleFace}>{role.face}</dt>
                <dd className={s.roleUse}>
                  <LocalText en={role.use} km={role.useKm} />
                </dd>
                <dd className={s.roleAvoid}>
                  <LocalText en={<><span>Keep off:</span> {role.avoid}</>} km={<><span>កុំប្រើលើ៖</span> {role.avoidKm}</>} />
                </dd>
              </div>
            ))}
          </dl>
          <div className={s.licensing}>
            <div className={s.licBlock}>
              <h3><LocalText en="Documented" km="បានកត់ត្រា" /></h3>
              <ul>
                <li>
                  <LocalText
                    en="Kantumruy Pro — SIL OFL 1.1, © 2022 The Kantumruy Pro Project Authors."
                    km="Kantumruy Pro — SIL OFL 1.1 © 2022 The Kantumruy Pro Project Authors។"
                  />
                </li>
                <li>
                  <LocalText
                    en={<>Rayu Khmer — OFL 1.1 derivative; see <code>text/khmer/OFL.txt</code> and <code>text/khmer/README.md</code>.</>}
                    km={<>Rayu Khmer — កម្មវត្ថុបន្សាំ OFL 1.1; សូមមើល <code>text/khmer/OFL.txt</code> និង <code>text/khmer/README.md</code>។</>}
                  />
                </li>
              </ul>
            </div>
            <div className={s.licBlock}>
              <h3><LocalText en="Internal review" km="ការពិនិត្យផ្ទៃក្នុង" /></h3>
              <ul>
                <li>
                  <LocalText
                    en="Rayu Custom, Rayu Custom Color and Rayu-Regular have no licence file on disk yet."
                    km="Rayu Custom, Rayu Custom Color និង Rayu-Regular មិនទាន់មានឯកសារអាជ្ញាបណ្ណនៅលើឌីសនៅឡើយទេ។"
                  />
                </li>
                <li>
                  <LocalText
                    en="This page offers no font downloads. Public webfont releases wait until provenance is written and approved."
                    km="ទំព័រនេះមិនផ្តល់ការទាញយកពុម្ពអក្សរទេ។ ការចេញផ្សាយពុម្ពអក្សរសម្រាប់គេហទំព័រជាសាធារណៈរង់ចាំរហូតដល់ប្រភពដើមត្រូវបានសរសេរ និងអនុម័ត។"
                  />
                </li>
              </ul>
            </div>
          </div>
        </section>

        <nav className={s.continue} aria-labelledby="typography-continue-title">
          <span id="typography-continue-title" style={HIDDEN_LABEL}>
            <LocalText en="Continue the brand tour" km="បន្តដំណើរកម្សាន្តយីហោ" />
          </span>
          <Link href="/brand/mascot" className={s.nextRow}>
            <span className={s.nextKicker}>
              <LocalText en="Mascot room" km="បន្ទប់ម៉ាស្កូត" />
            </span>
            <span className={s.nextTitle}>
              <LocalText
                en="The cast, the reference shelf and the fox sticker"
                km="តួអង្គ ធ្នើឯកសារយោង និងស្ទីករកញ្ជ្រោង"
              />
            </span>
          </Link>
          <Link href="/brand" className={s.nextRow}>
            <span className={s.nextKicker}>
              <LocalText en="Brand guide" km="ការណែនាំយីហោ" />
            </span>
            <span className={s.nextTitle}>
              <LocalText en="Back to the five chapters" km="ត្រឡប់ទៅជំពូកទាំងប្រាំវិញ" />
            </span>
          </Link>
        </nav>
      </div>
    </main>
  )
}
