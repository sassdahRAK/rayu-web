'use client'

import type { ReactNode } from 'react'
import LocalText from '../components/LocalText'
import { useRelayLang } from '../components/relayLang'
import LegalToc from '../terms/LegalToc'
import s from '../terms/terms.module.css'

const EFFECTIVE_DATE = '13 November 2026'

const K = (node: ReactNode) => <span lang="km">{node}</span>

const SECTIONS = [
  'Overview',
  'Information We Collect',
  'How We Use Your Information',
  'Payments and Payment Providers',
  'AI Inputs and Outputs',
  'How Information Is Shared',
  'Data Retention and Security',
  'Cookies and Sessions',
  'Your Rights and Choices',
  'Changes to This Policy',
  'Contact Us',
]

const SECTIONS_KM = [
  'ទិដ្ឋភាពទូទៅ',
  'ព័ត៌មានដែលយើងប្រមូល',
  'របៀបដែលយើងប្រើព័ត៌មានរបស់អ្នក',
  'ការទូទាត់ និងអ្នកផ្តល់សេវាទូទាត់',
  'ធាតុបញ្ចូល និងលទ្ធផល AI',
  'របៀបដែលព័ត៌មានត្រូវបានចែករំលែក',
  'ការរក្សាទុក និងសុវត្ថិភាពទិន្នន័យ',
  'ខូគី និងសេសសិន',
  'សិទ្ធិ និងជម្រើសរបស់អ្នក',
  'ការផ្លាស់ប្តូរគោលការណ៍នេះ',
  'ទាក់ទងយើង',
]

// Theme-grouped TOC: anchors stay #section-1 … #section-11.
const TOC_GROUPS = ['Data', 'Data', 'Use', 'Use', 'Use', 'Sharing', 'Sharing', 'Sharing', 'Rights', 'Rights', 'Rights']
const TOC_GROUPS_KM: Record<string, string> = {
  Data: 'ទិន្នន័យ',
  Use: 'ការប្រើប្រាស់',
  Sharing: 'ការចែករំលែក',
  Rights: 'សិទ្ធិ',
}
const TOC = SECTIONS.map((label, i) => ({
  id: `section-${i + 1}`,
  number: i + 1,
  label,
  labelKm: SECTIONS_KM[i],
  group: TOC_GROUPS[i],
  groupKm: TOC_GROUPS_KM[TOC_GROUPS[i]],
}))

export default function PrivacyPage() {
  const [lang] = useRelayLang()
  const km = lang === 'km'

  return (
    <div className={`c ${s.page}`} data-legal-page="">
      <header className={s.head}>
        <h1 className="d-lg">
          <LocalText
            en="RayuCode — Privacy Policy"
            km={K('RayuCode — គោលការណ៍ឯកជនភាព')}
          />
        </h1>
        <p className={s.meta}>
          <span>
            <strong>
              <LocalText en="Effective date:" km={K('កាលបរិច្ឆេទចូលជាធរមាន៖')} />
            </strong>{' '}
            {EFFECTIVE_DATE}
          </span>
          <a href="#section-9" className={s.headLink}>
            <LocalText
              en="Jump to your rights →"
              km={K('រំលងទៅកាន់សិទ្ធិរបស់អ្នក →')}
            />
          </a>
        </p>
      </header>

      <div className={s.layout}>
        <LegalToc items={TOC} />

        <article className={s.body}>
          <div className={s.summary}>
            <p>
              <LocalText
                en={<>We collect only what the service needs to run your account, process your purchases, and meter usage.</>}
                km={K(
                  'យើងប្រមូលតែព័ត៌មានដែលសេវាត្រូវការ ដើម្បីដំណើរការគណនីរបស់អ្នក ដំណើរការការទិញរបស់អ្នក និងវាស់ស្ទង់ការប្រើប្រាស់។',
                )}
              />
            </p>
            <p>
              <LocalText
                en={<>We do not sell your personal information, and we do not share it with advertisers.</>}
                km={K(
                  'យើងមិនលក់ព័ត៌មានផ្ទាល់ខ្លួនរបស់អ្នកទេ ហើយយើងមិនចែករំលែកវាជាមួយអ្នកផ្សាយពាណិជ្ជកម្មទេ។',
                )}
              />
            </p>
          </div>
          <p className={s.intro}>
            <LocalText
              en={
                <>
                  This policy explains what information RayuCode collects when you use
                  rayucode.com and the RayuCode CLI, how we use it, and the choices you
                  have. It applies to all RayuCode plans, credit purchases, and
                  payment methods.
                </>
              }
              km={K(
                'គោលការណ៍នេះពន្យល់អំពីព័ត៌មានដែល RayuCode ប្រមូល នៅពេលអ្នកប្រើ rayucode.com និង RayuCode CLI របៀបដែលយើងប្រើព័ត៌មាននោះ និងជម្រើសដែលអ្នកមាន។ វាអនុវត្តចំពោះគ្រប់កញ្ចប់ RayuCode ការទិញឥណទាន និងវិធីទូទាត់ទាំងអស់។',
              )}
            />
          </p>

          <section data-reveal="pending" id="section-1" className={s.section} aria-labelledby="section-1-title">
            <h2 id="section-1-title">
              <span className={s.num}>1.</span>
              <span>
                <LocalText en="Overview" km={K('ទិដ្ឋភាពទូទៅ')} />
              </span>
            </h2>
            <p>
              <LocalText
                en={
                  <>
                    RayuCode provides AI coding tools and model access through
                    subscriptions and pay-as-you-go credits. To operate the service we
                    need a small amount of account information, records of your
                    purchases, and usage measurements for billing. We collect only what
                    the service needs, and we do not sell your personal information.
                  </>
                }
                km={K(
                  'RayuCode ផ្តល់ឧបករណ៍សរសេរកូដ AI និងការចូលប្រើម៉ូដែល តាមរយៈការជាវ និងឥណទានបង់តាមការប្រើប្រាស់។ ដើម្បីដំណើរការសេវា យើងត្រូវការព័ត៌មានគណនីបន្តិចបន្តួច កំណត់ត្រានៃការទិញរបស់អ្នក និងការវាស់ស្ទង់ការប្រើប្រាស់សម្រាប់វិក្កយបត្រ។ យើងប្រមូលតែអ្វីដែលសេវាត្រូវការ ហើយយើងមិនលក់ព័ត៌មានផ្ទាល់ខ្លួនរបស់អ្នកទេ។',
                )}
              />
            </p>
          </section>

          <section data-reveal="pending" id="section-2" className={s.section} aria-labelledby="section-2-title">
            <h2 id="section-2-title">
              <span className={s.num}>2.</span>
              <span>
                <LocalText en="Information We Collect" km={K('ព័ត៌មានដែលយើងប្រមូល')} />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Account information.</strong> When you sign in with
                      Google, we receive your name, email address, and profile picture
                      from Google, plus a Google account identifier used to recognize
                      you on return visits.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ព័ត៌មានគណនី។</strong> នៅពេលអ្នកចូលដោយប្រើ Google យើងទទួលបានឈ្មោះ អាសយដ្ឋានអ៊ីមែល និងរូបថតប្រវត្តិរូបរបស់អ្នកពី Google ព្រមទាំងអត្តសញ្ញាណគណនី Google ដែលប្រើសម្គាល់អ្នកនៅពេលអ្នកត្រឡប់មកវិញ។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Purchase records.</strong> Plan and credit purchases,
                      amounts, discounts, payment method, payment references, receipts,
                      and subscription periods. Card details are handled by our payment
                      providers, not by RayuCode (see section 4).
                    </>
                  }
                  km={K(
                    <>
                      <strong>កំណត់ត្រាការទិញ។</strong> ការទិញកញ្ចប់ និងឥណទាន ចំនួនទឹកប្រាក់ ការបញ្ចុះតម្លៃ វិធីទូទាត់ លេខយោងនៃការទូទាត់ បង្កាន់ដៃ និងរយៈពេលជាវ។ ព័ត៌មានលម្អិតកាតត្រូវបានដោះស្រាយដោយអ្នកផ្តល់សេវាទូទាត់របស់យើង មិនមែនដោយ RayuCode ទេ (សូមមើលផ្នែកទី 4)។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Usage data.</strong> Credit consumption and model usage
                      measurements needed to meter pay-as-you-go billing and enforce
                      plan limits.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ទិន្នន័យប្រើប្រាស់។</strong> ការប្រើប្រាស់ឥណទាន និងការវាស់ស្ទង់ការប្រើប្រាស់ម៉ូដែល ដែលចាំបាច់សម្រាប់វាស់វិក្កយបត្របង់តាមការប្រើប្រាស់ និងអនុវត្តដែនកំណត់កញ្ចប់។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Technical data.</strong> Session tokens and basic
                      device/browser information needed to keep you signed in and to
                      protect the service against abuse.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ទិន្នន័យបច្ចេកទេស។</strong> ថូខឹនសេសសិន និងព័ត៌មានមូលដ្ឋានអំពីឧបករណ៍/កម្មវិធីរុករក ដែលចាំបាច់ដើម្បីរក្សាអ្នកឱ្យស្ថិតក្នុងស្ថានភាពចូល និងការពារសេវាពីការប្រើប្រាស់ខុស។
                    </>,
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-3" className={s.section} aria-labelledby="section-3-title">
            <h2 id="section-3-title">
              <span className={s.num}>3.</span>
              <span>
                <LocalText
                  en="How We Use Your Information"
                  km={K('របៀបដែលយើងប្រើព័ត៌មានរបស់អ្នក')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={<>To create and maintain your account and authenticate sign-ins.</>}
                  km={K('ដើម្បីបង្កើត និងថែរក្សាគណនីរបស់អ្នក និងផ្ទៀងផ្ទាត់ការចូល។')}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      To process purchases, activate plans, grant credits, and issue
                      receipts.
                    </>
                  }
                  km={K(
                    'ដើម្បីដំណើរការការទិញ ធ្វើឱ្យកញ្ចប់សកម្ម ផ្តល់ឥណទាន និងចេញបង្កាន់ដៃ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      To meter usage, enforce plan limits, and calculate billing
                      accurately.
                    </>
                  }
                  km={K(
                    'ដើម្បីវាស់ស្ទង់ការប្រើប្រាស់ អនុវត្តដែនកំណត់កញ្ចប់ និងគណនាវិក្កយបត្រឱ្យបានត្រឹមត្រូវ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      To provide support, investigate payment issues, and respond to
                      your requests.
                    </>
                  }
                  km={K(
                    'ដើម្បីផ្តល់ជំនួយ ស៊ើបអង្កេតបញ្ហាទូទាត់ និងឆ្លើយតបទៅនឹងសំណើរបស់អ្នក។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      To detect fraud and abuse, and to keep the service secure and
                      reliable.
                    </>
                  }
                  km={K(
                    'ដើម្បីរកឃើញការឆបោក និងការប្រើប្រាស់ខុស ហើយរក្សាសេវាឱ្យមានសុវត្ថិភាព និងអាចទុកចិត្តបាន។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      To comply with legal obligations, including financial
                      record-keeping.
                    </>
                  }
                  km={K(
                    'ដើម្បីអនុលោមតាមកាតព្វកិច្ចច្បាប់ រួមទាំងការរក្សាកំណត់ត្រាហិរញ្ញវត្ថុ។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-4" className={s.section} aria-labelledby="section-4-title">
            <h2 id="section-4-title">
              <span className={s.num}>4.</span>
              <span>
                <LocalText
                  en="Payments and Payment Providers"
                  km={K('ការទូទាត់ និងអ្នកផ្តល់សេវាទូទាត់')}
                />
              </span>
            </h2>
            <div className={s.roleTags} aria-label={km ? 'តួនាទីអ្នកផ្តល់សេវាទូទាត់' : 'Payment provider roles'}>
              <span className={s.roleTag}>
                <LocalText
                  en={<><b>Dodo Payments</b> merchant of record for card payments</>}
                  km={K(<><b>Dodo Payments</b> អ្នកលក់ជាអ្នកកត់ត្រាផ្លូវការសម្រាប់ការទូទាត់ដោយកាត</>)}
                />
              </span>
              <span className={s.roleTag}>
                <LocalText
                  en={<><b>ABA Bank</b> local KHQR payment network</>}
                  km={K(<><b>ABA Bank</b> បណ្តាញទូទាត់ KHQR ក្នុងស្រុក</>)}
                />
              </span>
            </div>
            <p>
              <LocalText
                en={
                  <>
                    Payments are processed by third-party providers. RayuCode never
                    receives or stores your full card number.
                  </>
                }
                km={K(
                  'ការទូទាត់ត្រូវបានដំណើរការដោយអ្នកផ្តល់សេវាភាគីទីបី។ RayuCode មិនដែលទទួល ឬរក្សាទុកលេខកាតពេញលេញរបស់អ្នកទេ។',
                )}
              />
            </p>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Local payments (Cambodia).</strong> KHQR payments are
                      processed through ABA Bank&rsquo;s payment network. We keep a
                      record of the payment reference and amount needed to verify and
                      activate your purchase.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ការទូទាត់ក្នុងស្រុក (កម្ពុជា)។</strong> ការទូទាត់ KHQR ត្រូវបានដំណើរការតាមរយៈបណ្តាញទូទាត់របស់ ABA Bank។ យើងរក្សាកំណត់ត្រាលេខយោងនៃការទូទាត់ និងចំនួនទឹកប្រាក់ដែលចាំបាច់ដើម្បីផ្ទៀងផ្ទាត់ និងធ្វើឱ្យការទិញរបស់អ្នកសកម្ម។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>International card payments.</strong> Card checkout is
                      operated by Dodo Payments, which acts as the merchant of record.
                      Dodo Payments collects and processes your card and billing
                      details under its own privacy policy, and handles tax, invoicing,
                      refunds, and disputes for those purchases. We receive payment
                      confirmation and limited transaction details (such as the payment
                      reference and amount) needed to activate your purchase.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ការទូទាត់ដោយកាតអន្តរជាតិ។</strong> ការទូទាត់ដោយកាតត្រូវបានដំណើរការដោយ Dodo Payments ដែលបម្រើជាអ្នកលក់ជាអ្នកកត់ត្រាផ្លូវការ។ Dodo Payments ប្រមូល និងដំណើរការព័ត៌មានលម្អិតកាត និងវិក្កយបត្ររបស់អ្នក ក្រោមគោលការណ៍ឯកជនភាពផ្ទាល់ខ្លួនរបស់ខ្លួន ហើយដោះស្រាយពន្ធ ការចេញវិក្កយបត្រ ការសងប្រាក់វិញ និងវិវាទសម្រាប់ការទិញទាំងនោះ។ យើងទទួលបានការបញ្ជាក់ការទូទាត់ និងព័ត៌មានលម្អិតប្រតិបត្តិការមានកំណត់ (ដូចជាលេខយោងនៃការទូទាត់ និងចំនួនទឹកប្រាក់) ដែលចាំបាច់ដើម្បីធ្វើឱ្យការទិញរបស់អ្នកសកម្ម។
                    </>,
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-5" className={s.section} aria-labelledby="section-5-title">
            <h2 id="section-5-title">
              <span className={s.num}>5.</span>
              <span>
                <LocalText en="AI Inputs and Outputs" km={K('ធាតុបញ្ចូល និងលទ្ធផល AI')} />
              </span>
            </h2>
            <p>
              <LocalText
                en={
                  <>
                    When you use RayuCode&rsquo;s AI features, the prompts, code, and
                    context you submit are transmitted to the AI model services that
                    generate the response, and the responses are returned to you. This
                    processing is necessary to provide the feature you requested.
                    Usage measurements derived from these requests (such as token
                    counts) are used for billing. Do not submit information you do not
                    want processed by an AI service.
                  </>
                }
                km={K(
                  'នៅពេលអ្នកប្រើមុខងារ AI របស់ RayuCode ការបញ្ជា កូដ និងបរិបទដែលអ្នកដាក់ស្នើ ត្រូវបានបញ្ជូនទៅសេវាម៉ូដែល AI ដែលបង្កើតចម្លើយ ហើយចម្លើយត្រូវបានត្រឡប់មកអ្នកវិញ។ ការដំណើរការនេះគឺចាំបាច់ដើម្បីផ្តល់មុខងារដែលអ្នកបានស្នើ។ ការវាស់ស្ទង់ការប្រើប្រាស់ដែលទាញចេញពីសំណើទាំងនេះ (ដូចជាចំនួនថូខឹន) ត្រូវបានប្រើសម្រាប់វិក្កយបត្រ។ សូមកុំដាក់ស្នើព័ត៌មានដែលអ្នកមិនចង់ឱ្យសេវា AI ដំណើរការ។',
                )}
              />
            </p>
          </section>

          <section data-reveal="pending" id="section-6" className={s.section} aria-labelledby="section-6-title">
            <h2 id="section-6-title">
              <span className={s.num}>6.</span>
              <span>
                <LocalText
                  en="How Information Is Shared"
                  km={K('របៀបដែលព័ត៌មានត្រូវបានចែករំលែក')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Service providers.</strong> Payment providers (ABA, Dodo
                      Payments), authentication (Google), and infrastructure providers
                      that host and operate the service, each only to the extent needed
                      to perform their function.
                    </>
                  }
                  km={K(
                    <>
                      <strong>អ្នកផ្តល់សេវា។</strong> អ្នកផ្តល់សេវាទូទាត់ (ABA, Dodo Payments) ការផ្ទៀងផ្ទាត់អត្តសញ្ញាណ (Google) និងអ្នកផ្តល់ហេដ្ឋារចនាសម្ព័ន្ធដែលបង្ហោះ និងដំណើរការសេវា ដោយនីមួយៗត្រឹមកម្រិតចាំបាច់ដើម្បីបំពេញមុខងាររបស់ពួកគេ។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Legal requirements.</strong> Where required by law,
                      regulation, or valid legal process.
                    </>
                  }
                  km={K(
                    <>
                      <strong>តម្រូវការច្បាប់។</strong> នៅពេលច្បាប់ បទប្បញ្ញត្តិ ឬដំណើរការច្បាប់ដែលមានសុពលភាពតម្រូវ។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Business transfers.</strong> In connection with a merger,
                      acquisition, or sale of assets, subject to this policy.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ការផ្ទេរអាជីវកម្ម។</strong> ក្នុងការពាក់ព័ន្ធនឹងការរួមបញ្ចូលគ្នា ការទិញយក ឬការលក់ទ្រព្យសម្បត្តិ ដោយគោរពតាមគោលការណ៍នេះ។
                    </>,
                  )}
                />
              </li>
            </ul>
            <p>
              <LocalText
                en={<>We do not sell your personal information, and we do not share it with advertisers.</>}
                km={K(
                  'យើងមិនលក់ព័ត៌មានផ្ទាល់ខ្លួនរបស់អ្នកទេ ហើយយើងមិនចែករំលែកវាជាមួយអ្នកផ្សាយពាណិជ្ជកម្មទេ។',
                )}
              />
            </p>
          </section>

          <section data-reveal="pending" id="section-7" className={s.section} aria-labelledby="section-7-title">
            <h2 id="section-7-title">
              <span className={s.num}>7.</span>
              <span>
                <LocalText
                  en="Data Retention and Security"
                  km={K('ការរក្សាទុក និងសុវត្ថិភាពទិន្នន័យ')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      Account information is kept while your account is active.
                      Purchase and receipt records are retained as long as needed for
                      accounting, tax, and dispute resolution, and as required by law.
                    </>
                  }
                  km={K(
                    'ព័ត៌មានគណនីត្រូវបានរក្សាទុកដរាបណាគណនីរបស់អ្នកនៅសកម្ម។ កំណត់ត្រាការទិញ និងបង្កាន់ដៃត្រូវបានរក្សាទុកយូរតាមដែលចាំបាច់សម្រាប់គណនេយ្យ ពន្ធ និងការដោះស្រាយវិវាទ ហើយតាមការតម្រូវរបស់ច្បាប់។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      We use reasonable technical and organizational measures to
                      protect your information, including encrypted connections and
                      access controls. No method of transmission or storage is
                      completely secure, and we cannot guarantee absolute security.
                    </>
                  }
                  km={K(
                    'យើងប្រើវិធានការបច្ចេកទេស និងអង្គការសមរម្យ ដើម្បីការពារព័ត៌មានរបស់អ្នក រួមទាំងការតភ្ជាប់ដែលបានអ៊ិនគ្រីប និងការគ្រប់គ្រងការចូល។ គ្មានវិធីបញ្ជូន ឬរក្សាទុកណាមួយមានសុវត្ថិភាពទាំងស្រុងទេ ហើយយើងមិនអាចធានាសុវត្ថិភាពដាច់ខាតបានទេ។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-8" className={s.section} aria-labelledby="section-8-title">
            <h2 id="section-8-title">
              <span className={s.num}>8.</span>
              <span>
                <LocalText en="Cookies and Sessions" km={K('ខូគី និងសេសសិន')} />
              </span>
            </h2>
            <p>
              <LocalText
                en={
                  <>
                    RayuCode uses session storage and similar technologies to keep you
                    signed in and to remember checkout state (for example, resuming
                    payment confirmation after you return from a hosted checkout
                    page). These are used for the functioning of the service, not for
                    advertising.
                  </>
                }
                km={K(
                  'RayuCode ប្រើការផ្ទុកសេសសិន និងបច្ចេកវិទ្យាស្រដៀងគ្នា ដើម្បីរក្សាអ្នកឱ្យស្ថិតក្នុងស្ថានភាពចូល និងចងចាំស្ថានភាពនៃការទូទាត់ (ឧទាហរណ៍ ការបន្តការបញ្ជាក់ការទូទាត់ បន្ទាប់ពីអ្នកត្រឡប់មកពីទំព័រទូទាត់ដែលរៀបចំដោយភាគីទីបី)។ ពួកវាត្រូវបានប្រើសម្រាប់ដំណើរការសេវា មិនមែនសម្រាប់ការផ្សាយពាណិជ្ជកម្មទេ។',
                )}
              />
            </p>
          </section>

          <section data-reveal="pending" id="section-9" className={s.section} aria-labelledby="section-9-title">
            <h2 id="section-9-title">
              <span className={s.num}>9.</span>
              <span>
                <LocalText en="Your Rights and Choices" km={K('សិទ្ធិ និងជម្រើសរបស់អ្នក')} />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      You may request access to, correction of, or deletion of your
                      account information by contacting support. Some records (such as
                      receipts) may need to be retained where the law requires it.
                    </>
                  }
                  km={K(
                    'អ្នកអាចស្នើសុំចូលប្រើ កែតម្រូវ ឬលុបព័ត៌មានគណនីរបស់អ្នក ដោយទាក់ទងជំនួយ។ កំណត់ត្រាមួយចំនួន (ដូចជាបង្កាន់ដៃ) អាចត្រូវរក្សាទុកនៅកន្លែងដែលច្បាប់តម្រូវ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      You can stop using the service at any time; subscriptions do not
                      renew automatically, so no further payment is taken unless you
                      choose to purchase again.
                    </>
                  }
                  km={K(
                    'អ្នកអាចឈប់ប្រើសេវាបានគ្រប់ពេល។ ការជាវមិនបន្តដោយស្វ័យប្រវត្តិទេ ដូច្នេះគ្មានការទូទាត់បន្ថែមទេ លុះត្រាតែអ្នកជ្រើសរើសទិញម្តងទៀត។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Where applicable law grants additional rights (such as data
                      portability or objection), you may exercise them by contacting
                      support.
                    </>
                  }
                  km={K(
                    'នៅកន្លែងដែលច្បាប់ជាធរមានផ្តល់សិទ្ធិបន្ថែម (ដូចជាការផ្ទេរទិន្នន័យ ឬការជំទាស់) អ្នកអាចប្រើសិទ្ធិទាំងនោះដោយទាក់ទងជំនួយ។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-10" className={s.section} aria-labelledby="section-10-title">
            <h2 id="section-10-title">
              <span className={s.num}>10.</span>
              <span>
                <LocalText en="Changes to This Policy" km={K('ការផ្លាស់ប្តូរគោលការណ៍នេះ')} />
              </span>
            </h2>
            <p>
              <LocalText
                en={
                  <>
                    We may update this policy from time to time. The effective date at
                    the top of this page shows when it was last revised. Material
                    changes will be communicated through the website or by other
                    reasonable means.
                  </>
                }
                km={K(
                  'យើងអាចធ្វើបច្ចុប្បន្នភាពគោលការណ៍នេះម្តងម្កាល។ កាលបរិច្ឆេទចូលជាធរមាននៅផ្នែកខាងលើនៃទំព័រនេះ បង្ហាញពីពេលដែលវាត្រូវបានកែប្រែចុងក្រោយ។ ការផ្លាស់ប្តូរសំខាន់ៗនឹងត្រូវបានជូនដំណឹងតាមរយៈគេហទំព័រ ឬមធ្យោបាយសមរម្យផ្សេងទៀត។',
                )}
              />
            </p>
          </section>

          <section data-reveal="pending" id="section-11" className={s.section} aria-labelledby="section-11-title">
            <h2 id="section-11-title">
              <span className={s.num}>11.</span>
              <span>
                <LocalText en="Contact Us" km={K('ទាក់ទងយើង')} />
              </span>
            </h2>
            <p>
              <LocalText
                en={<>For privacy questions or requests about your information, contact:</>}
                km={K('សម្រាប់សំណួរអំពីឯកជនភាព ឬសំណើអំពីព័ត៌មានរបស់អ្នក សូមទាក់ទង៖')}
              />
            </p>
            <div className={s.contact}>
              <p>
                <LocalText en="RayuCode Support" km={K('ជំនួយ RayuCode')} />
              </p>
              <ul className={s.list}>
                <li>
                  <LocalText en="Telegram:" km={K('Telegram៖')} />{' '}
                  <a
                    href="https://t.me/rayucode"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={s.link}
                  >
                    https://t.me/rayucode
                  </a>
                </li>
                <li>
                  <LocalText en="Email:" km={K('អ៊ីមែល៖')} />{' '}
                  <a href="mailto:rayucode@gmail.com" className={s.link}>
                    rayucode@gmail.com
                  </a>
                </li>
                <li>
                  <LocalText en="Website:" km={K('គេហទំព័រ៖')} />{' '}
                  <a
                    href="https://rayucode.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={s.link}
                  >
                    https://rayucode.com
                  </a>
                </li>
              </ul>
            </div>
          </section>

          <p className={s.closing}>
            <LocalText
              en={
                <>
                  By using RayuCode, you acknowledge that you have read this privacy
                  policy.
                </>
              }
              km={K(
                'តាមរយៈការប្រើ RayuCode អ្នកទទួលស្គាល់ថាអ្នកបានអានគោលការណ៍ឯកជនភាពនេះ។',
              )}
            />
          </p>
          <div className={s.related}>
            <p className={s.relatedTitle}>
              <LocalText en="Related policies" km={K('គោលការណ៍ពាក់ព័ន្ធ')} />
            </p>
            <div className={s.relatedRow}>
              <a href="/terms" className={s.relatedLink}>
                <LocalText en="Local Payment Terms" km={K('លក្ខខណ្ឌទូទាត់ក្នុងស្រុក')} />
              </a>
              <a href="/refund-policy" className={s.relatedLink}>
                <LocalText
                  en={<>Refund &amp; Cancellation Policy</>}
                  km={K('គោលការណ៍សងប្រាក់វិញ និងការបោះបង់')}
                />
              </a>
            </div>
          </div>
        </article>
      </div>
    </div>
  )
}
