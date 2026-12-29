import Image, { type ImageProps } from 'next/image'
import Link from 'next/link'
import { pageMetadata } from '@/lib/pageMetadata'
import LocalText from '../../components/LocalText'
import MascotStage from '../_components/MascotStage'
import s from './mascot.module.css'

export const metadata = pageMetadata({
  title: 'Mascot room',
  description:
    'The Rayu mascot room: poster-first cast tabs for the arctic fox guide and the Blue Wolf pair, the reference shelf, and the rules for where the fox appears.',
  path: '/brand/mascot',
})

function LocalImage({ enAlt, kmAlt, ...props }: Omit<ImageProps, 'alt'> & { enAlt: string; kmAlt: string }) {
  return (
    <LocalText
      en={<Image alt={enAlt} {...props} />}
      km={<Image alt={kmAlt} {...props} />}
    />
  )
}

const RIG_FILES = [
  {
    path: 'mascot/avatar-3d/assets/rayu.glb',
    size: 'about 4 MB',
    sizeKm: 'ប្រហែល 4 MB',
    who: 'Arctic fox rig',
    whoKm: 'គ្រោងឆ្អឹងកញ្ជ្រោងអាកទិក',
  },
  {
    path: 'mascot/blue-wolf-3d/assets/blue-wolf.glb',
    size: 'about 13 MB',
    sizeKm: 'ប្រហែល 13 MB',
    who: 'Blue Wolf female rig',
    whoKm: 'គ្រោងឆ្អឹង Blue Wolf ស្រី',
  },
  {
    path: 'mascot/blue-wolf-3d/assets/blue-wolf-male.glb',
    size: 'about 11 MB',
    sizeKm: 'ប្រហែល 11 MB',
    who: 'Blue Wolf male rig',
    whoKm: 'គ្រោងឆ្អឹង Blue Wolf ប្រុស',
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

export default function MascotRoomPage() {
  return (
    <main className={s.page}>
      <div className={s.wrap}>
        <header className={s.head}>
          <h1 className={s.title}>
            <LocalText
              en="The guide, and the rest of the cast"
              km="អ្នកនាំផ្លូវ និងតួអង្គផ្សេងទៀត"
            />
          </h1>
          <p className={s.intro}>
            <LocalText
              en="The arctic fox is the one character that appears on product pages, and only where a page teaches or helps a first run. Everyone else — the Blue Wolf pair and the modelling studies — stays in this room, off every product and service surface."
              km="កញ្ជ្រោងអាកទិកគឺជាតួអង្គតែមួយគត់ដែលលេចឡើងលើទំព័រផលិតផល ហើយមានតែនៅកន្លែងដែលទំព័របង្រៀន ឬជួយដល់ការចាប់ផ្តើមដំបូងប៉ុណ្ណោះ។ តួអង្គផ្សេងទៀតទាំងអស់ — គូ Blue Wolf និងការសិក្សាម៉ូដែល — នៅក្នុងបន្ទប់នេះ ហើយមិនលេចឡើងលើផ្ទៃផលិតផល ឬសេវាកម្មណាមួយឡើយ។"
            />
          </p>
        </header>
      </div>

      <MascotStage />

      <div className={s.wrap}>
        <section className={s.section} aria-labelledby="shelf-title">
          <div className={s.sectionHead}>
            <h2 id="shelf-title" className={s.h2}>
              <LocalText en="Reference shelf" km="ធ្នើឯកសារយោង" />
            </h2>
            <p className={s.lead}>
              <LocalText
                en="Studies that inform the cast, shown as they exist in the studio folders. They are reference art, not product assets, and two of them stay off the public site altogether."
                km="ការសិក្សាដែលជួយបង្កើតតួអង្គ បង្ហាញតាមស្ថានភាពដើមក្នុងថតស្ទូឌីយោ។ ទាំងនេះជារូបសិល្បៈយោង មិនមែនជាទ្រព្យសម្បត្តិផលិតផលទេ ហើយពីរក្នុងចំណោមនោះមិនបង្ហាញលើគេហទំព័រសាធារណៈទាល់តែសោះ។"
              />
            </p>
          </div>

          <div className={s.shelf}>
            <figure className={`${s.plate} ${s.plateWide}`}>
              <LocalImage
                src="/brand-showcase/study-women-sheet.png"
                enAlt="Blue Wolf female modelling sheet with five turnaround poses: front, three-quarter front, side, three-quarter back and back."
                kmAlt="សន្លឹកម៉ូដែល Blue Wolf ស្រី មានប្រាំឥរិយាបថបង្វិល៖ ខាងមុខ ខាងមុខបីភាគបួន ចំហៀង ខាងក្រោយបីភាគបួន និងខាងក្រោយ។"
                width={1152}
                height={864}
                sizes="(max-width: 640px) calc(100vw - 70px), (max-width: 900px) calc(100vw - 94px), (max-width: 1200px) calc(58vw - 77px), 620px"
                loading="lazy"
              />
              <figcaption>
                <span className={s.plateName}>
                  <LocalText en="Blue Wolf female modelling sheet" km="សន្លឹកម៉ូដែល Blue Wolf ស្រី" />
                </span>
                <code>mascot/women-mascot-all-engle.png</code>
                <span>
                  <LocalText
                    en="Five turnaround views. Studio study, not used on product pages."
                    km="ប្រាំទិសបង្វិល។ ការសិក្សាក្នុងស្ទូឌីយោ មិនប្រើលើទំព័រផលិតផលទេ។"
                  />
                </span>
              </figcaption>
            </figure>

            <figure className={s.plate}>
              <LocalImage
                src="/brand-showcase/study-man.png"
                enAlt="Blue Wolf male modelling sheet showing front, three-quarter, side and back views of the athlete."
                kmAlt="សន្លឹកម៉ូដែល Blue Wolf ប្រុស បង្ហាញទិសខាងមុខ បីភាគបួន ចំហៀង និងខាងក្រោយរបស់អត្តពលិកា។"
                width={864}
                height={1152}
                sizes="(max-width: 640px) calc(100vw - 70px), (max-width: 900px) calc(50vw - 73px), (max-width: 1200px) calc(33vw - 66px), 334px"
                loading="lazy"
              />
              <figcaption>
                <span className={s.plateName}>
                  <LocalText en="Blue Wolf male modelling sheet" km="សន្លឹកម៉ូដែល Blue Wolf ប្រុស" />
                </span>
                <code>mascot/man-mascot.png</code>
                <span>
                  <LocalText
                    en="Turnaround sheet for the male athlete."
                    km="សន្លឹកបង្វិលទិសសម្រាប់អត្តពលិកាប្រុស។"
                  />
                </span>
              </figcaption>
            </figure>

            <figure className={`${s.plate} ${s.plateTall}`}>
              <LocalImage
                src="/brand-showcase/study-woman.png"
                enAlt="Full-body study of the female Blue Wolf athlete standing in a cropped jacket, black top, pleated skirt and trainers."
                kmAlt="ការសិក្សាពេញខ្លួនរបស់អត្តពលិកាស្រី Blue Wolf ឈរក្នុងអាវខ្លី អាវខ្មៅ សំពត់ជ្រុង និងស្បែកជើងប៉ាតា។"
                width={640}
                height={1595}
                sizes="(max-width: 640px) calc(100vw - 70px), (max-width: 900px) calc(50vw - 73px), (max-width: 1200px) calc(42vw - 70px), 430px"
                loading="lazy"
              />
              <figcaption>
                <span className={s.plateName}>
                  <LocalText en="Blue Wolf female study" km="ការសិក្សា Blue Wolf ស្រី" />
                </span>
                <code>mascot/women-mascot.png</code>
                <span>
                  <LocalText
                    en="Character study before the 3D build."
                    km="ការសិក្សាតួអង្គមុនពេលបង្កើត 3D។"
                  />
                </span>
              </figcaption>
            </figure>

            <figure className={`${s.plate} ${s.plateFox}`}>
              <LocalImage
                src="/brand-showcase/fox-companion.svg"
                enAlt="Rayu Companion illustration: a white arctic fox character with long dark-blue hair and a large blue-tipped tail, waving, in a navy and white cropped jacket, pleated skirt and blue sneakers."
                kmAlt="រូបភាព Rayu Companion៖ តួអង្គកញ្ជ្រោងអាកទិកពណ៌ស សក់ខៀវចាស់វែង និងកន្ទុយធំចុងពណ៌ខៀវ កំពុងគ្រវីដៃ ស្លៀកអាវខ្លីពណ៌ខៀវជ្រៅ និងស សំពត់ជ្រុង និងស្បែកជើងពណ៌ខៀវ។"
                width={1000}
                height={1600}
                sizes="(max-width: 640px) calc(100vw - 70px), (max-width: 900px) calc(50vw - 73px), (max-width: 1200px) calc(42vw - 70px), 430px"
                loading="lazy"
                unoptimized
              />
              <figcaption>
                <span className={s.plateName}>Rayu Companion</span>
                <code>fox/fox.svg</code>
                <span>
                  <LocalText
                    en="The 2D companion illustration (1000 × 1600). Mascot art for teaching moments, not the logo mark."
                    km="រូបភាពមិត្តរួមដំណើរ 2D (1000 × 1600)។ រូបសិល្បៈម៉ាស្កូតសម្រាប់ឱកាសបង្រៀន មិនមែនសញ្ញាសម្គាល់យីហោទេ។"
                  />
                </span>
              </figcaption>
            </figure>

            <div className={`${s.noteCard} ${s.noteWide}`}>
              <p className={s.noteKicker}>
                <LocalText en="Not published" km="មិនទាន់បង្ហាញ" />
              </p>
              <h3 className={s.noteTitle}>
                <LocalText en="Live-action motion reference" km="ឯកសារយោងចលនាថតពីជីវិតពិត" />
              </h3>
              <code className={s.notePath}>mascot/girl-mascot-fox.mp4</code>
              <p className={s.noteBody}>
                <LocalText
                  en="A real-person clip kept as a motion study for the studio. It is not Rayu character art, so it stays out of the public room."
                  km="ឃ្លିପវីដេអូមនុស្សពិត រក្សាទុកជាការសិក្សាចលនាសម្រាប់ស្ទូឌីយោ។ វាមិនមែនជារូបសិល្បៈតួអង្គ Rayu ទេ ដូច្នេះវាមិនបង្ហាញក្នុងបន្ទប់សាធារណៈឡើយ។"
                />
              </p>
            </div>

            <div className={`${s.noteCard} ${s.noteHalf}`}>
              <p className={s.noteKicker}>
                <LocalText en="Internal" km="ផ្ទៃក្នុង" />
              </p>
              <h3 className={s.noteTitle}>
                <LocalText en="Sub-agent studies" km="ការសិក្សាភ្នាក់ងាររង" />
              </h3>
              <code className={s.notePath}>text/sub-agent-mascot/</code>
              <p className={s.noteBody}>
                <LocalText
                  en="Earlier Khmer zodiac mascot sheets — image.png and its two siblings. Internal studies only; not published here."
                  km="សន្លឹកម៉ាស្កូតរាសីខ្មែរមុនៗ — image.png និងឯកសារបងប្អូនពីរទៀត។ ជាការសិក្សាផ្ទៃក្នុងតែប៉ុណ្ណោះ មិនទាន់បង្ហាញនៅទីនេះទេ។"
                />
              </p>
            </div>
          </div>
        </section>

        <section className={s.section} aria-labelledby="vocab-title">
          <div className={s.sectionHead}>
            <h2 id="vocab-title" className={s.h2}>
              <LocalText en="Action vocabulary" km="វាក្យសព្ទសកម្មភាព" />
            </h2>
            <p className={s.lead}>
              <LocalText
                en="Both studios document a 27-clip library. The clips are not yet published: nothing plays on this page, no clip is offered for download, and the full list stays in the studio folders until licensing review clears it."
                km="ស្ទូឌីយោទាំងពីរកត់ត្រាបណ្ណាល័យវីដេអូ 27 ឃ្លିପ។ ឃ្លିପទាំងនោះមិនទាន់បានបង្ហាញនៅឡើយទេ៖ គ្មានអ្វីចាក់នៅទំព័រនេះ គ្មានឃ្លିପណាត្រូវផ្តល់ឱ្យទាញយក ហើយបញ្ជីពេញលេញនៅក្នុងថតស្ទូឌីយោ រហូតដល់ការពិនិត្យអាជ្ញាបណ្ណបញ្ចប់។"
              />
            </p>
          </div>
          <div className={s.vocab}>
            <div className={s.flowLine} aria-hidden="true">
              <span className={s.flowNode} />
              <span className={s.flowStep}>
                <LocalText en="27 clips documented" km="បានកត់ត្រា 27 ឃ្លିପ" />
              </span>
              <span className={s.flowSeg} />
              <span className={s.flowNode} />
              <span className={s.flowStep}>
                <LocalText en="Friendly · Motion · Mood" km="រួសរាយ · ចលនា · អារម្មណ៍" />
              </span>
              <span className={s.flowSeg} />
              <span className={s.flowNode} />
              <span className={s.flowStepMuted}>
                <LocalText en="Not yet published" km="មិនទាន់បង្ហាញ" />
              </span>
            </div>
            <ul className={s.groups}>
              <li>
                <b><LocalText en="Friendly" km="រួសរាយ" /></b>
                <span>
                  <LocalText
                    en="Greeting and encouragement group in the studio clips."
                    km="ក្រុមស្វាគមន៍ និងលើកទឹកចិត្តក្នុងឃ្លିପស្ទូឌីយោ។"
                  />
                </span>
              </li>
              <li>
                <b><LocalText en="Motion" km="ចលនា" /></b>
                <span>
                  <LocalText
                    en="Movement and gesture group in the studio clips."
                    km="ក្រុមចលនា និងកាយវិការក្នុងឃ្លିପស្ទូឌីយោ។"
                  />
                </span>
              </li>
              <li>
                <b><LocalText en="Mood" km="អារម្មណ៍" /></b>
                <span>
                  <LocalText
                    en="Reaction and feeling group in the studio clips."
                    km="ក្រុមប្រតិកម្ម និងអារម្មណ៍ក្នុងឃ្លିପស្ទូឌីយោ។"
                  />
                </span>
              </li>
            </ul>
            <p className={s.finePrint}>
              <LocalText
                en="Clip titles, previews and files stay internal until the library is licensed and reviewed. Poster art and text descriptions carry the room until then."
                km="ចំណងជើងឃ្លିପ ការមើលជាមុន និងឯកសារនៅតែផ្ទៃក្នុង រហូតដល់បណ្ណាល័យត្រូវបានផ្តល់អាជ្ញាបណ្ណ និងពិនិត្យ។ រូបផ្ទាំង និងការពិពណ៌នាជាអក្សរទទួលបន្ទុកបន្ទប់រហូតដល់ពេលនោះ។"
              />
            </p>
          </div>
        </section>

        <section className={s.section} aria-labelledby="rig-title">
          <div className={s.sectionHead}>
            <h2 id="rig-title" className={s.h2}>
              <LocalText en="How a rig works" km="គ្រោងឆ្អឹង 3D ដំណើរការយ៉ាងដូចម្តេច" />
            </h2>
            <p className={s.lead}>
              <LocalText
                en="The stage is built to stay readable before any 3D arrives, and to keep the cast when WebGL cannot run. These are the rules the studio already documents."
                km="ឆាកនេះត្រូវបានសាងសង់ឱ្យអានបានច្បាស់ មុនពេល 3D ណាមួយមកដល់ ហើយរក្សាតួអង្គនៅដដែល នៅពេល WebGL មិនអាចដំណើរការបាន។ ទាំងនេះជាច្បាប់ដែលស្ទូឌីយោបានកត់ត្រារួចហើយ។"
              />
            </p>
          </div>
          <ol className={s.steps}>
            <li>
              <span className={s.stepNum} aria-hidden="true">1</span>
              <div>
                <h3><LocalText en="Poster first" km="ផ្ទាំងរូបមុនគេ" /></h3>
                <p>
                  <LocalText
                    en={<>Each character has a still, so the room reads without WebGL or JavaScript. The arctic fox poster is <code>mascot/avatar-3d/assets/rayu-still.webp</code>.</>}
                    km={<>តួអង្គនីមួយៗមានរូបនៅស្ងៀម ដូច្នេះបន្ទប់អាចអានបានដោយគ្មាន WebGL ឬ JavaScript។ ផ្ទាំងរូបកញ្ជ្រោងអាកទិកគឺ <code>mascot/avatar-3d/assets/rayu-still.webp</code>។</>}
                  />
                </p>
              </div>
            </li>
            <li>
              <span className={s.stepNum} aria-hidden="true">2</span>
              <div>
                <h3><LocalText en="Explicit load only" km="ផ្ទុកតែពេលស្នើសុំច្បាស់លាស់" /></h3>
                <p>
                  <LocalText
                    en="The GLB files stay off first load and are requested only when a visitor asks. This room requests none of them while review is open."
                    km="ឯកសារ GLB មិនផ្ទុកពេលបើកដំបូងទេ ហើយត្រូវស្នើសុំតែពេលអ្នកទស្សនាស្នើប៉ុណ្ណោះ។ បន្ទប់នេះមិនស្នើសុំឯកសារណាមួយក្នុងចំណោមនោះទេ ខណៈការពិនិត្យនៅបើក។"
                  />
                </p>
                <ul className={s.rigList}>
                  {RIG_FILES.map((file) => (
                    <li key={file.path}>
                      <span className={s.rigWho}>
                        <LocalText en={file.who} km={file.whoKm} />
                      </span>
                      <code>{file.path}</code>
                      <span className={s.rigSize}>
                        <LocalText en={file.size} km={file.sizeKm} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
            <li>
              <span className={s.stepNum} aria-hidden="true">3</span>
              <div>
                <h3><LocalText en="Controls once admitted" km="ការគ្រប់គ្រងនៅពេលត្រូវបានអនុញ្ញាត" /></h3>
                <p>
                  <LocalText
                    en="Play and pause, a clip list, camera presets (Hero, Front, three-quarter, Back, Close-up) and Reset. Drag-orbit is optional and never the only control. Nothing autoplays; every stage starts paused."
                    km="លេង និងផ្អាក បញ្ជីឃ្លିପ ការកំណត់កាមេរ៉ាជាមុន (វីរបុរស ខាងមុខ បីភាគបួន ខាងក្រោយ និងជិត) និងការកំណត់ឡើងវិញ។ ការអូសដើម្បីបង្វិលជាជម្រើស ហើយមិនដែលជាការគ្រប់គ្រងតែមួយគត់ទេ។ គ្មានអ្វីចាក់ស្វ័យប្រវត្តិទេ ឆាកនីមួយៗចាប់ផ្តើមដោយផ្អាក។"
                  />
                </p>
              </div>
            </li>
            <li>
              <span className={s.stepNum} aria-hidden="true">4</span>
              <div>
                <h3><LocalText en="Failure keeps the cast" km="ពេលបរាជ័យ តួអង្គនៅដដែល" /></h3>
                <p>
                  <LocalText
                    en="If WebGL is unavailable, the poster and its written description stay. Under reduced motion the room shows the poster and text only, with the same information."
                    km="ប្រសិនបើ WebGL មិនមាន ផ្ទាំងរូប និងការពិពណ៌នាជាអក្សរនៅតែមាន។ នៅពេលបើករបៀបកាត់បន្ថយចលនា បន្ទប់បង្ហាញតែផ្ទាំងរូប និងអក្សរប៉ុណ្ណោះ ដោយមានព័ត៌មានដូចគ្នា។"
                  />
                </p>
              </div>
            </li>
          </ol>
        </section>

        <section className={s.section} aria-labelledby="rules-title">
          <div className={s.sectionHead}>
            <h2 id="rules-title" className={s.h2}>
              <LocalText en="Usage rules" km="ច្បាប់ប្រើប្រាស់" />
            </h2>
            <p className={s.lead}>
              <LocalText
                en="The fox guides; it never decorates a transaction. These rules keep the single guide character consistent across the site."
                km="កញ្ជ្រោងដឹកនាំផ្លូវ វាមិនដែលតុបតែងប្រតិបត្តិការឡើយ។ ច្បាប់ទាំងនេះរក្សាតួអង្គអ្នកនាំផ្លូវតែមួយឱ្យមានភាពស៊ីសង្វាក់លើគេហទំព័រ។"
              />
            </p>
          </div>
          <div className={s.rules}>
            <div className={s.ruleCol}>
              <h3><LocalText en="Show the fox when it teaches" km="បង្ហាញកញ្ជ្រោងនៅពេលវាបង្រៀន" /></h3>
              <ul>
                <li>
                  <LocalText
                    en="First runs, the relay explainer and lesson openings or recaps."
                    km="ការចាប់ផ្តើមដំបូង ការពន្យល់អំពីបណ្តាញបញ្ជូន និងការបើក ឬសង្ខេបមេរៀន។"
                  />
                </li>
                <li>
                  <LocalText
                    en="Empty states and error help that name the next action."
                    km="ស្ថានភាពទទេ និងជំនួយកំហុសដែលបញ្ជាក់សកម្មភាពបន្ទាប់។"
                  />
                </li>
                <li>
                  <LocalText
                    en="The support greeting, the API-key safety note and the About memory story."
                    km="ប្រយោគស្វាគមន៍របស់ផ្នែកជំនួយ ចំណាំសុវត្ថិភាពកូនសោ API និងរឿងអំពីការចងចាំនៅទំព័រ About។"
                  />
                </li>
              </ul>
            </div>
            <div className={s.ruleCol}>
              <h3><LocalText en="Keep service surfaces clean" km="រក្សាផ្ទៃសេវាកម្មឱ្យស្អាត" /></h3>
              <ul>
                <li>
                  <LocalText
                    en="No fox or mascot on auth, device hand-off, checkout, payment states, billing or invoices."
                    km="គ្មានកញ្ជ្រោង ឬម៉ាស្កូតលើការចូលគណនី ការផ្ទេរឧបករណ៍ ការទូទាត់ ស្ថានភាពបង់ប្រាក់ ការគិតថ្លៃ ឬវិក្កយបត្រទេ។"
                  />
                </li>
                <li>
                  <LocalText
                    en="No mascot on pricing tables, policy pages, access control, login logs or admin data tables."
                    km="គ្មានម៉ាស្កូតលើតារាងតម្លៃ ទំព័រគោលការណ៍ ការគ្រប់គ្រងសិទ្ធិចូល កំណត់ហេតុការចូល ឬតារាងទិន្នន័យរដ្ឋបាល។"
                  />
                </li>
                <li>
                  <LocalText
                    en="Blue Wolf and the human-style studies never leave this room."
                    km="Blue Wolf និងការសិក្សាបែបមនុស្សមិនដែលចាកចេញពីបន្ទប់នេះឡើយ។"
                  />
                </li>
              </ul>
            </div>
          </div>
          <p className={s.finePrint}>
            <LocalText
              en="Never recolour an original mark — derive a separate export instead. Do not use third-party sticker packs. Do not present the studio reference clips as published Rayu animations."
              km="មិនដែលប្តូរពណ៌សញ្ញាសម្គាល់ដើមឡើយ — សូមបង្កើតឯកសារដាច់ដោយឡែកពីវាជំនួសវិញ។ កុំប្រើកញ្ចប់ស្ទីករពីភាគីទីបី។ កុំបង្ហាញឃ្លିପយោងរបស់ស្ទូឌីយោថាជាចលនា Rayu ដែលបានបង្ហាញ។"
            />
          </p>
        </section>

        <nav className={s.continue} aria-labelledby="mascot-continue-title">
          <span id="mascot-continue-title" style={HIDDEN_LABEL}>
            <LocalText en="Continue the brand tour" km="បន្តដំណើរកម្សាន្តយីហោ" />
          </span>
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
