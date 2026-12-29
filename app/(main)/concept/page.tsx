import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, BookOpen, CreditCard, MapPin, Terminal } from 'lucide-react'
import { loadPublicPlans } from '@/lib/publicFacts'
import type { Plan } from '@/lib/plans'
import { fetchTestimonialsCached, type PublicTestimonial } from '@/lib/testimonials'
import LocalText from '../components/LocalText'
import SubscriptionSpotlight from '../components/SubscriptionSpotlight'
import MomentsFromTheRoad from '../components/road/MomentsFromTheRoad'
import CommunityFeedback from '../components/road/CommunityFeedback'
import styles from './concept.module.css'

export const revalidate = 300

export const metadata: Metadata = {
  title: { absolute: 'Blue Aurora — Expanded concept preview · RayuCode' },
  description:
    'Expanded Blue Aurora concept preview for RayuCode: landing hero, Free / Student / Pro subscription spotlight, moments from the road and community feedback.',
  robots: { index: false, follow: false },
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

export default async function ConceptPage() {
  let plans: Plan[] | null = null
  try {
    plans = await loadPublicPlans()
  } catch {
    plans = null
  }

  let testimonials: PublicTestimonial[] = []
  try {
    testimonials = await fetchTestimonialsCached()
  } catch {
    testimonials = []
  }

  const year = new Date().getFullYear()

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <section className={styles.hero} aria-labelledby="concept-hero-title">
          <svg
            className={styles.aurora}
            viewBox="0 0 1248 560"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <linearGradient id="concept-aurora-blue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#006EFF" stopOpacity="0" />
                <stop offset="0.45" stopColor="#006EFF" stopOpacity="0.42" />
                <stop offset="1" stopColor="#4D83DB" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="concept-aurora-teal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#00E6CB" stopOpacity="0" />
                <stop offset="0.55" stopColor="#00E6CB" stopOpacity="0.3" />
                <stop offset="1" stopColor="#4EF0D8" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="concept-aurora-deep" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#3B8BFF" stopOpacity="0.35" />
                <stop offset="1" stopColor="#006EFF" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="concept-aurora-glow" cx="0.78" cy="0.42" r="0.62">
                <stop offset="0" stopColor="#006EFF" stopOpacity="0.3" />
                <stop offset="0.55" stopColor="#006EFF" stopOpacity="0.08" />
                <stop offset="1" stopColor="#006EFF" stopOpacity="0" />
              </radialGradient>
              <filter id="concept-aurora-blur" x="-15%" y="-25%" width="130%" height="150%">
                <feGaussianBlur stdDeviation="24" />
              </filter>
            </defs>
            <rect width="1248" height="560" fill="url(#concept-aurora-glow)" />
            <g filter="url(#concept-aurora-blur)">
              <path
                d="M742 -80 C 812 72 838 206 962 318 C 1042 388 1096 474 1148 640 L 878 640 C 842 512 774 408 712 296 C 654 192 674 54 742 -80 Z"
                fill="url(#concept-aurora-blue)"
              />
              <path
                d="M986 -70 C 1032 96 1074 226 1158 344 C 1196 398 1222 510 1236 640 L 1092 640 C 1062 478 1006 356 946 222 C 914 152 930 42 986 -70 Z"
                fill="url(#concept-aurora-teal)"
                opacity="0.85"
              />
              <path
                d="M1120 -60 C 1150 120 1184 262 1248 388 L 1300 388 L 1300 -60 Z"
                fill="url(#concept-aurora-deep)"
              />
            </g>
            <g fill="#B9CFF0">
              <circle cx="120" cy="58" r="1.1" opacity="0.3" />
              <circle cx="230" cy="96" r="1" opacity="0.25" />
              <circle cx="420" cy="52" r="1.2" opacity="0.3" />
              <circle cx="540" cy="120" r="1" opacity="0.25" />
              <circle cx="600" cy="90" r="1.2" opacity="0.35" />
              <circle cx="640" cy="190" r="1" opacity="0.35" />
              <circle cx="660" cy="58" r="1.2" opacity="0.5" />
              <circle cx="712" cy="112" r="1" opacity="0.4" />
              <circle cx="760" cy="44" r="1.4" opacity="0.55" />
              <circle cx="828" cy="92" r="1" opacity="0.45" />
              <circle cx="884" cy="38" r="1.2" opacity="0.5" />
              <circle cx="700" cy="260" r="1" opacity="0.3" />
              <circle cx="934" cy="128" r="1" opacity="0.4" />
              <circle cx="1006" cy="70" r="1.3" opacity="0.55" />
              <circle cx="1064" cy="116" r="1" opacity="0.4" />
              <circle cx="1128" cy="52" r="1.2" opacity="0.5" />
              <circle cx="1186" cy="102" r="1" opacity="0.45" />
              <circle cx="1218" cy="180" r="1.1" opacity="0.4" />
            </g>
            <g fill="#7EC2FF">
              <circle cx="790" cy="150" r="1.2" opacity="0.45" />
              <circle cx="966" cy="56" r="1.1" opacity="0.4" />
              <circle cx="1098" cy="164" r="1.2" opacity="0.45" />
              <circle cx="1172" cy="240" r="1" opacity="0.35" />
            </g>
          </svg>

          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <div className={styles.lockup}>
                <Image
                  className={styles.fox}
                  src="/brand/Fox.svg"
                  width={46}
                  height={46}
                  alt=""
                  preload
                  unoptimized
                />
                <span className={styles.wordmark}>RayuCode</span>
                <span lang="km" className={styles.khmerChip}>
                  រាយុកូដ
                </span>
              </div>

              <h1 id="concept-hero-title" className={styles.heroTitle}>
                <LocalText
                  en={
                    <>
                      Bringing AI within everyone&rsquo;s reach.
                      <span className={styles.heroAccent}>Built in Cambodia.</span>
                    </>
                  }
                  km={
                    <>
                      នាំ AI ឱ្យអ្នកគ្រប់គ្នាអាចប្រើបាន។
                      <span className={styles.heroAccent}>សាងសង់នៅកម្ពុជា។</span>
                    </>
                  }
                />
              </h1>

              <p className={styles.lede}>
                <LocalText
                  en="RayuCode is an open-source coding agent for terminal, VS Code and desktop — with plans that fit students and independent builders, and a community you can meet in person."
                  km="RayuCode គឺជាភ្នាក់ងារសរសេរកូដប្រភពបើកចំហសម្រាប់ terminal, VS Code និង desktop — ជាមួយកញ្ចប់តម្លៃសមស្របសម្រាប់និស្សិត និងអ្នកបង្កើតឯករាជ្យ និងសហគមន៍ដែលអ្នកអាចជួបផ្ទាល់។"
                />
              </p>

              <div className={styles.heroCtas}>
                <Link href="/download" className={`${styles.btn} ${styles.btnPrimary}`}>
                  <LocalText en="Download Rayu Code" km="ទាញយក Rayu Code" />
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a href="#subscription" className={`${styles.btn} ${styles.btnSecondary}`}>
                  <LocalText en="See the subscription model" km="មើលគំរូការជាវ" />
                </a>
              </div>
            </div>

            <aside className={styles.heroStage} aria-labelledby="concept-stage-label">
              <span id="concept-stage-label" style={HIDDEN_LABEL}>
                <LocalText en="RayuCode at a glance" km="RayuCode សង្ខេបៗ" />
              </span>
              <div className={styles.stageCard}>
                <span className={styles.stageIcon} aria-hidden="true">
                  <Terminal size={18} strokeWidth={1.7} />
                </span>
                <div className={styles.stageText}>
                  <p className={styles.stageTitle}>
                    <LocalText en="Open source agent" km="ភ្នាក់ងារប្រភពបើកចំហ" />
                  </p>
                  <p className={styles.stageMeta}>CLI · VS Code · Desktop</p>
                </div>
              </div>
              <div className={styles.stageCard}>
                <span className={styles.stageIcon} aria-hidden="true">
                  <MapPin size={18} strokeWidth={1.7} />
                </span>
                <div className={styles.stageText}>
                  <p className={styles.stageTitle}>
                    <LocalText en="Made in Cambodia" km="ផលិតនៅកម្ពុជា" />
                  </p>
                  <p className={styles.stageMeta}>
                    <LocalText en="Phnom Penh community" km="សហគមន៍ភ្នំពេញ" />
                  </p>
                </div>
              </div>
              <div className={styles.stageCard}>
                <span className={styles.stageIcon} aria-hidden="true">
                  <CreditCard size={18} strokeWidth={1.7} />
                </span>
                <div className={styles.stageText}>
                  <p className={styles.stageTitle}>
                    <LocalText en="KHQR & card payments" km="ការទូទាត់ KHQR និងកាត" />
                  </p>
                  <p className={styles.stageMeta}>
                    <LocalText en="No automatic renewal" km="គ្មានការបន្តស្វ័យប្រវត្តិ" />
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>

      <section id="subscription" className={styles.band} aria-labelledby="concept-subscription-label">
        <span id="concept-subscription-label" style={HIDDEN_LABEL}>
          <LocalText en="Subscription model" km="គំរូការជាវ" />
        </span>
        <div className={styles.shell}>
          <LocalText
            en={
              <SubscriptionSpotlight
                plans={plans}
                heading="Plans that meet you where you are."
                intro="Start free with your own API keys, grow with an affordable student-friendly plan, or scale up to Pro. Prices and credits load live from billing."
              />
            }
            km={
              <SubscriptionSpotlight
                plans={plans}
                heading="កញ្ចប់តម្លៃដែលសមនឹងកន្លែងដែលអ្នកនៅ។"
                intro="ចាប់ផ្តើមដោយឥតគិតថ្លៃជាមួយកូនសោ API របស់អ្នក រីកចម្រើនជាមួយកញ្ចប់តម្លៃសមរម្យសម្រាប់និស្សិត ឬឈានឡើងដល់ Pro។ តម្លៃ និងឥណទានផ្ទុកផ្ទាល់ពីប្រព័ន្ធគិតប្រាក់។"
              />
            }
          />
        </div>
      </section>

      <div id="memory" className={styles.roadBand}>
        <LocalText
          en={<MomentsFromTheRoad heading="About us — moments from the road." />}
          km={
            <MomentsFromTheRoad
              heading="អំពីយើង — ពេលវេលាពីដំណើរផ្លូវ។"
              intro="RayuCode ត្រូវបានសាងសង់នៅកម្ពុជា ដោយមនុស្សដែលអ្នកអាចជួបបាន។ នៅ Franco tech ក្នុងរាជធានីភ្នំពេញ យើងបានដាក់ភ្នាក់ងារនេះនៅមុខអ្នកអភិវឌ្ឍន៍ និងនិស្សិត ហើយទុកឱ្យការបង្ហាញបង្ហាញខ្លួនវា។"
            />
          }
        />
      </div>

      <div id="community" className={`${styles.roadBand} ${styles.roadJoin}`}>
        <LocalText
          en={
            <CommunityFeedback
              testimonials={testimonials}
              heading="Community feedback, straight from the people who use it."
              notice="Concept preview · quotes are loaded from the API source for this environment. Only admin-approved quotes appear in production."
            />
          }
          km={
            <CommunityFeedback
              testimonials={testimonials}
              heading="មតិសហគមន៍ ផ្ទាល់ពីអ្នកដែលប្រើវា។"
              intro="ចំណាំពីមនុស្សដែលកំពុងប្រើ RayuCode។ មានតែមតិសហគមន៍ដែលក្រុមការងារយើងបានបង្ហាញប៉ុណ្ណោះដែលលេចឡើងនៅទីនេះ។"
              notice="មើលគំនិតផ្តួចផ្តើម · សម្តីឧទាហរណ៍ផ្ទុកពីប្រភព API សម្រាប់បរិស្ថាននេះ។ មានតែសម្តីដែលអ្នកគ្រប់គ្រងបានអនុម័តប៉ុណ្ណោះដែលបង្ហាញក្នុងបរិស្ថានផលិតកម្ម។"
            />
          }
        />
      </div>

      <section className={styles.closing} aria-labelledby="concept-closing-title">
        <div className={styles.shell}>
          <div className={styles.closingCard}>
            <h2 id="concept-closing-title" className={styles.closingTitle}>
              <LocalText
                en="Your next commit could use a companion."
                km="commit បន្ទាប់របស់អ្នកអាចមានគូរួមដំណើរម្នាក់។"
              />
            </h2>
            <div className={styles.closingCtas}>
              <Link href="/download" className={`${styles.btn} ${styles.btnPrimary}`}>
                <LocalText en="Install Rayu Code" km="ដំឡើង Rayu Code" />
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="/docs" className={`${styles.btn} ${styles.btnSecondary}`}>
                <BookOpen size={16} strokeWidth={1.8} aria-hidden="true" />
                <LocalText en="Read the docs" km="អានឯកសារ" />
              </Link>
            </div>
            <p className={styles.copyright}>
              &copy; {year} RayuCode &middot;{' '}
              <span lang="km" className={styles.khmerInline}>
                រាយុកូដ
              </span>
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
