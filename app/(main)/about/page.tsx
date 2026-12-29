import { pageMetadata } from '@/lib/pageMetadata'
import Link from 'next/link'
import { Accessibility, ArrowRight, Compass, Eye, HandCoins, Lightbulb, MapPin, Mail, Sparkles, UserRound, Users } from 'lucide-react'
import MemoryGallery from './MemoryGallery'
import LocalText from '../components/LocalText'
import MomentsFromTheRoad from '../components/road/MomentsFromTheRoad'
import CommunityFeedback from '../components/road/CommunityFeedback'
import { fetchTestimonialsCached, type PublicTestimonial } from '@/lib/testimonials'
import s from './about.module.css'

export const metadata = pageMetadata({
  title: 'About RayuCode',
  description:
    'RayuCode is built so the latest AI is accessible and affordable for everyone. Read the vision, mission, and five values behind Rayu.',
  path: '/about',
  fullTitle: true,
})

/** The five commitments, in the order they appear in the connected ledger. */
const VALUES_EN = [
  { name: 'Accessibility', body: 'The latest AI should be within reach of everyone, everywhere.', Icon: Accessibility },
  { name: 'Affordability', body: 'Powerful tools should not carry enterprise prices.', Icon: HandCoins },
  { name: 'Innovation', body: 'Keep making AI more capable, more useful, and simpler to use.', Icon: Lightbulb },
  { name: 'Empowerment', body: 'Give developers, students, and businesses what they need to build faster.', Icon: Sparkles },
  { name: 'Community First', body: 'Grow with the people who use Rayu, and for the people who need it.', Icon: Users },
] as const

const VALUES_KM = [
  { name: 'ភាពអាចប្រើបាន', body: 'AI ថ្មីបំផុតគួរតែអាចចូលដល់បានសម្រាប់គ្រប់គ្នា គ្រប់ទីកន្លែង។', Icon: Accessibility },
  { name: 'តម្លៃសមរម្យ', body: 'ឧបករណ៍ដ៏មានឥទ្ធិពលមិនគួរមានតម្លៃបែបសហគ្រាសធំៗទេ។', Icon: HandCoins },
  { name: 'ការច្នៃប្រឌិត', body: 'បន្តធ្វើឲ្យ AI មានសមត្ថភាពជាង មានប្រយោជន៍ជាង និងងាយស្រួលប្រើជាង។', Icon: Lightbulb },
  { name: 'ការបង្កើនសមត្ថភាព', body: 'ផ្តល់ឲ្យអ្នកអភិវឌ្ឍន៍ និស្សិត និងអាជីវកម្មនូវអ្វីដែលពួកគេត្រូវការដើម្បីបង្កើតបានលឿនជាង។', Icon: Sparkles },
  { name: 'សហគមន៍មុនគេ', body: 'រីកចម្រើនជាមួយមនុស្សដែលប្រើ Rayu ហើយសម្រាប់មនុស្សដែលត្រូវការវា។', Icon: Users },
] as const

/** The same five words, repeated twice around the closing ring. */
const RING_WORDS_EN = [...VALUES_EN.map((v) => v.name), ...VALUES_EN.map((v) => v.name)]
const RING_WORDS_KM = [...VALUES_KM.map((v) => v.name), ...VALUES_KM.map((v) => v.name)]

export default async function AboutPage() {
  // Testimonials are optional: if the backend is offline the feedback section
  // falls back to its honest invite card instead of failing the page.
  let testimonials: PublicTestimonial[] = []
  try {
    testimonials = await fetchTestimonialsCached()
  } catch {
    testimonials = []
  }

  return (
    <main className={s.page}>
      <div className="c">
        <header className={s.hero}>
          <div className={s.heroGrid}>
            <div className={s.heroCopy}>
              <h1 className={s.heroTitle}>
                <LocalText
                  en={
                    <>
                      Bringing AI within <span className={s.brandAccent}>everyone&rsquo;s reach.</span>
                    </>
                  }
                  km={
                    <>
                      ធ្វើឱ្យមនុស្សគ្រប់គ្នា <span className={s.brandAccent}>អាចប្រើ AI បាន។</span>
                    </>
                  }
                />
              </h1>
              <p className={s.heroKhmer}>
                <span lang="km" className={s.heroKhmerText}>{'\u179A\u17C9\u17B6\u1799\u17BC \u1780\u17BC\u178A'}</span>
                <span className={s.heroKhmerEn}>Rayu Code</span>
              </p>
              <p className={s.heroLead}>
                <LocalText
                  en="A purpose beyond profit: practical AI for developers, students, and businesses, without financial barriers."
                  km="គោលបំណងលើសពីប្រាក់ចំណេញ៖ AI ជាក់ស្តែងសម្រាប់អ្នកអភិវឌ្ឍន៍ និស្សិត និងអាជីវកម្ម ដោយគ្មានឧបសគ្គហិរញ្ញវត្ថុ។"
                />
              </p>
              <div className={s.ctas}>
                <Link className="hbtn hbtn-primary" href="/download">
                  <LocalText en="Install Rayu Code" km="ដំឡើង រាយុកូដ" />{' '}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link className="hbtn hbtn-white" href="/plans">
                  <LocalText en="See plans" km="មើលកញ្ចប់តម្លៃ" />
                </Link>
              </div>
            </div>

            {/* One thin Relay orbit: four audience stops and one trace, violet
                only at "Everyone". Static in every theme and motion setting. */}
            <div className={s.heroArt} aria-hidden="true">
              <svg className={s.heroSvg} viewBox="0 0 420 420" focusable="false">
                <circle className={s.orbitDashed} cx="210" cy="210" r="178" />
                <circle className={s.orbitInner} cx="210" cy="210" r="112" />
                <path className={s.orbitTrace} d="M80.1 135 A 150 150 0 1 1 210 360" />
                <circle className={s.orbitNode} cx="80.1" cy="135" r="5" />
                <circle className={s.orbitNode} cx="210" cy="60" r="5" />
                <circle className={s.orbitNode} cx="339.9" cy="135" r="5" />
                <circle className={s.orbitRing} cx="210" cy="360" r="12" />
                <circle className={s.orbitEvery} cx="210" cy="360" r="5.5" />
                <path className={s.orbitCross} d="M204 210 H216 M210 204 V216" />
              </svg>
              <span className={`${s.chip} ${s.chipDev}`}>
                <LocalText en="Developers" km="អ្នកអភិវឌ្ឍន៍" />
              </span>
              <span className={`${s.chip} ${s.chipStu}`}>
                <LocalText en="Students" km="និស្សិត" />
              </span>
              <span className={`${s.chip} ${s.chipBiz}`}>
                <LocalText en="Businesses" km="អាជីវកម្ម" />
              </span>
              <span className={s.chipAll}>
                <span className={s.chipDot} />
                <LocalText en="Everyone" km="អ្នកទាំងអស់គ្នា" />
              </span>
            </div>
          </div>
        </header>
        <div className={s.accessLine} aria-hidden="true" />
      </div>

      <section className={s.section} aria-labelledby="about-vision">
        <div className={`c ${s.pair}`}>
          <div className={s.statement}>
            <p className={s.kicker}>
              <Eye size={14} strokeWidth={1.6} aria-hidden="true" />
              <LocalText en="Vision" km="ចក្ខុវិស័យ" />
            </p>
            <h2 id="about-vision" className={s.h2}>
              <LocalText
                en="Making the latest technology and AI accessible and affordable for everyone."
                km="ធ្វើឲ្យបច្ចេកវិទ្យា និង AI ថ្មីបំផុតអាចចូលដល់ និងមានតម្លៃសមរម្យសម្រាប់គ្រប់គ្នា។"
              />
            </h2>
            <p className={s.body}>
              <LocalText
                en="A world where access to advanced AI is not a privilege reserved for large companies or those who can afford expensive tools, but an opportunity available to everyone."
                km="ពិភពលោកដែលការចូលដល់ AI កម្រិតខ្ពស់មិនមែនជាឯកសិទ្ធិសម្រាប់តែក្រុមហ៊ុនធំៗ ឬអ្នកដែលអាចបង់ប្រាក់ឧបករណ៍ថ្លៃៗនោះទេ ប៉ុន្តែជាឱកាសដែលអាចប្រើបានសម្រាប់គ្រប់គ្នា។"
              />
            </p>
          </div>
          <div className={s.statement}>
            <p className={s.kicker}>
              <Compass size={14} strokeWidth={1.6} aria-hidden="true" />
              <LocalText en="Mission" km="បេសកកម្ម" />
            </p>
            <h2 className={s.h2}>
              <LocalText
                en="To design, develop, and deliver innovative AI technologies that empower everyone."
                km="រចនា អភិវឌ្ឍ និងផ្តល់បច្ចេកវិទ្យា AI ប្រកបដោយភាពច្នៃប្រឌិត ដែលផ្តល់អានុភាពដល់គ្រប់គ្នា។"
              />
            </h2>
            <p className={s.body}>
              <LocalText
                en="Practical AI solutions — through accessibility, affordability, and simplicity — that help developers, students, and businesses unlock their potential, build faster, and achieve more without financial barriers."
                km="ដំណោះស្រាយ AI ជាក់ស្តែង — តាមរយៈភាពអាចប្រើបាន តម្លៃសមរម្យ និងភាពងាយស្រួល — ដែលជួយអ្នកអភិវឌ្ឍន៍ និស្សិត និងអាជីវកម្មឲ្យដោះលែងសក្តានុពល បង្កើតលឿនជាង និងសម្រេចបានច្រើនជាង ដោយគ្មានឧបសគ្គហិរញ្ញវត្ថុ។"
              />
            </p>
          </div>
        </div>
      </section>

      <section className={s.band} aria-labelledby="about-why">
        <div className="c">
          <div className={s.bandInner}>
            <p className={s.kicker}>
              <LocalText en="Why we exist" km="ហេតុអ្វីយើងមានវត្តមាន" />
            </p>
            <h2 id="about-why" className={s.bandStatement}>
              <LocalText
                en="Technology should empower everyone, not depend on how much they can afford."
                km="បច្ចេកវិទ្យាគួរផ្តល់អានុភាពដល់គ្រប់គ្នា មិនមែនអាស្រ័យលើថាពួកគេអាចចំណាយបានប៉ុន្មាន។"
              />
            </h2>
            <p className={s.bandBody}>
              <LocalText
                en="RayuCode is built with a purpose beyond profit. Everyone deserves access to the latest AI technology regardless of financial background. We continuously innovate to make powerful AI tools more accessible, affordable, and useful — so you can build like industry leaders without enterprise prices."
                km="រាយុកូដ ត្រូវបានបង្កើតឡើងដោយគោលបំណងលើសពីប្រាក់ចំណេញ។ គ្រប់គ្នាសមនឹងទទួលបានការចូលដល់បច្ចេកវិទ្យា AI ថ្មីបំផុត ដោយមិនគិតពីស្ថានភាពហិរញ្ញវត្ថុ។ យើងបន្តច្នៃប្រឌិតដើម្បីធ្វើឲ្យឧបករណ៍ AI ដ៏មានឥទ្ធិពលអាចចូលដល់បានជាង មានតម្លៃសមរម្យជាង និងមានប្រយោជន៍ជាង — ដូច្នេះអ្នកអាចបង្កើតបានដូចអ្នកដឹកនាំឧស្សាហកម្ម ដោយគ្មានតម្លៃសហគ្រាស។"
              />
            </p>
          </div>
        </div>
      </section>

      <section className={s.section} aria-labelledby="about-values">
        <div className="c">
          <div className={s.sectionHead}>
            <p className={s.kicker}>
              <LocalText en="Core values" km="គុណតម្លៃស្នូល" />
            </p>
            <h2 id="about-values" className={s.h2}>
              <LocalText
                en="Five commitments, one connected promise."
                km="ការប្តេជ្ញាប្រាំ សន្យាតែមួយភ្ជាប់គ្នា។"
              />
            </h2>
            <p className={s.sectionLead}>
              <LocalText
                en="Each value is part of the same idea: AI that belongs to everyone, not just those who can pay for it."
                km="គុណតម្លៃនីមួយៗជាផ្នែកនៃគំនិតតែមួយ៖ AI ដែលជារបស់គ្រប់គ្នា មិនមែនសម្រាប់តែអ្នកដែលអាចបង់ប្រាក់បានទេ។"
              />
            </p>
          </div>
          <div className={s.ledgerWrap}>
            <ul className={s.ledger}>
              {VALUES_EN.map(({ Icon }, index) => {
                const kmValue = VALUES_KM[index]
                return (
                  <li className={s.row} key={kmValue.name}>
                    <span className={s.node} aria-hidden="true">
                      <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                    </span>
                    <div className={s.rowText}>
                      <h3>
                        <LocalText en={VALUES_EN[index].name} km={kmValue.name} />
                      </h3>
                      <p>
                        <LocalText en={VALUES_EN[index].body} km={kmValue.body} />
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </section>

      <section className={s.section} aria-labelledby="about-origin">
        <div className="c">
          <div className={s.sectionHead}>
            <p className={s.kicker}>
              <LocalText en="Origins" km="ប្រភពដើម" />
            </p>
            <h2 id="about-origin" className={s.h2}>
              <LocalText en="Where RayuCode comes from." km="រាយុកូដ មកពីណា។" />
            </h2>
          </div>
          <dl className={s.origin}>
            <div className={s.originItem}>
              <dt>
                <UserRound size={13} strokeWidth={1.6} aria-hidden="true" />
                <LocalText en="Founder" km="ស្ថាបនិក" />
              </dt>
              <dd>
                <LocalText en="Choeng Rayu, Founder & CEO" km="Choeng Rayu ស្ថាបនិក និងអគ្គនាយក" />
              </dd>
            </div>
            <div className={s.originItem}>
              <dt>
                <MapPin size={13} strokeWidth={1.6} aria-hidden="true" />
                <LocalText en="Made in" km="ផលិតនៅ" />
              </dt>
              <dd>
                <LocalText en="Cambodia" km="កម្ពុជា" />
              </dd>
            </div>
            <div className={s.originItem}>
              <dt>
                <Mail size={13} strokeWidth={1.6} aria-hidden="true" />
                <LocalText en="Contact" km="ទំនាក់ទំនង" />
              </dt>
              <dd>
                <a href="mailto:rayucode@gmail.com">rayucode@gmail.com</a>
                <br />
                <a href="https://t.me/rayucode" target="_blank" rel="noopener noreferrer">t.me/rayucode</a>
                <br />
                <a href="https://t.me/rayu_code" target="_blank" rel="noopener noreferrer">t.me/rayu_code</a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <MomentsFromTheRoad id="moments" />

      <section className={s.section} aria-labelledby="about-memory">
        <div className="c">
          <div className={s.sectionHead}>
            <p className={s.kicker}>
              <LocalText en="Memory" km="ការចងចាំ" />
            </p>
            <h2 id="about-memory" className={s.h2}>
              <LocalText en="The Rayu plates." km="ផ្លាករូបភាព Rayu។" />
            </h2>
            <p className={s.sectionLead}>
              <LocalText
                en="Five original plates from the making of Rayu Code — the relay, the letterforms, the language, the place and the promise. Each is a drawing made for this page."
                km="ផ្លាកដើមប្រាំពីការបង្កើត រាយុកូដ — relay រូបអក្សរ ភាសា ទីកន្លែង និងសន្យា។ នីមួយៗជាគំនូរដែលធ្វើសម្រាប់ទំព័រនេះ។"
              />
            </p>
          </div>
          <MemoryGallery />
        </div>
      </section>

      <CommunityFeedback testimonials={testimonials} />

      <section className={`${s.section} ${s.close}`} aria-labelledby="about-belief">
        <div className="c">
          <div className={s.orbit}>
            <svg className={s.ring} viewBox="0 0 640 640" aria-hidden="true" focusable="false">
              <defs>
                <path id="about-orbit-path" d="M320,320 m-280,0 a280,280 0 1,1 560,0 a280,280 0 1,1 -560,0" />
              </defs>
              <text className={s.ringText}>
                <textPath href="#about-orbit-path" textLength="1750" lengthAdjust="spacing">
                  <LocalText
                    en={RING_WORDS_EN.map((word, i) => (
                      <tspan key={`en-${i}`}>
                        {word}{' · '}
                      </tspan>
                    ))}
                    km={RING_WORDS_KM.map((word, i) => (
                      <tspan key={`km-${i}`}>
                        {word}{' · '}
                      </tspan>
                    ))}
                  />
                </textPath>
              </text>
            </svg>
            <div className={s.orbitInner}>
              <h2 id="about-belief" className={s.belief}>
                <LocalText
                  en="The future of AI should belong to everyone."
                  km="អនាគតនៃ AI គួរតែជារបស់គ្រប់គ្នា។"
                />
              </h2>
              <p className={s.tagline}>
                <LocalText
                  en="RayuCode — bringing AI within everyone’s reach."
                  km="រាយុកូដ — នាំ AI ឲ្យគ្រប់គ្នាអាចចូលដល់បាន។"
                />
              </p>
              <div className={s.ctas}>
                <Link className="hbtn hbtn-primary" href="/download">
                  <LocalText en="Install Rayu Code" km="ដំឡើង រាយុកូដ" />{' '}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link className="hbtn hbtn-white" href="/plans">
                  <LocalText en="See plans" km="មើលកញ្ចប់តម្លៃ" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
