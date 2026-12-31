import type { ReactNode } from 'react'
import {
  LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE,
  LOCAL_PAYMENT_TERMS_SECTIONS,
  LOCAL_PAYMENT_TERMS_TITLE,
  LOCAL_PAYMENT_TERMS_VERSION,
} from '@/lib/terms'
import LocalText from '../components/LocalText'
import LegalToc from './LegalToc'
import s from './terms.module.css'

const K = (node: ReactNode) => <span lang="km">{node}</span>

const SECTIONS_KM = [
  'ការទូទាត់ និងការធ្វើឱ្យសកម្ម',
  'ការបន្តជាវ — គ្មានការបន្តដោយស្វ័យប្រវត្តិ',
  'កូដប្រូម៉ូសិន និងការបញ្ចុះតម្លៃ',
  'ឥណទាន និងការប្រើប្រាស់',
  'ការផ្ទៀងផ្ទាត់ការទូទាត់ និងការទូទាត់ដែលបរាជ័យ',
  'ការសងប្រាក់វិញ និងវិវាទទាក់ទងនឹងការទូទាត់',
  'បង្កាន់ដៃ និងកំណត់ត្រាប្រតិបត្តិការ',
  'ការផ្លាស់ប្តូរកញ្ចប់ និងតម្លៃ',
  'ទំនាក់ទំនង និងជំនួយ',
]

const TOC = LOCAL_PAYMENT_TERMS_SECTIONS.map((label, i) => ({
  id: `section-${i + 1}`,
  number: i + 1,
  label,
  labelKm: SECTIONS_KM[i],
}))

export default function TermsPage() {
  return (
    <div className={`c ${s.page}`} data-legal-page="">
      <header className={s.head}>
        <h1 className="d-lg">
          <LocalText
            en={LOCAL_PAYMENT_TERMS_TITLE}
            km={K('RayuCode — លក្ខខណ្ឌទូទាត់ក្នុងស្រុក')}
          />
        </h1>
        <p className={s.meta}>
          <span>
            <strong>
              <LocalText en="Effective date:" km={K('កាលបរិច្ឆេទចូលជាធរមាន៖')} />
            </strong>{' '}
            {LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE}
          </span>
          <span className={s.versionChip}>
            <b>
              <LocalText en="Local Payment Terms" km={K('លក្ខខណ្ឌទូទាត់ក្នុងស្រុក')} />
            </b>
            <span aria-hidden="true">·</span>
            <span>
              <LocalText en="Version" km={K('កំណែ')} />{' '}
              <span className="mono">{LOCAL_PAYMENT_TERMS_VERSION}</span>
            </span>
          </span>
        </p>
      </header>

      <div className={s.layout}>
        <LegalToc items={TOC} />

        <article className={s.body}>
          <p className={s.intro}>
            <LocalText
              en={
                <>
                  These terms apply to subscriptions purchased through local payment methods,
                  including KHQR, on RayuCode.
                </>
              }
              km={K(
                'លក្ខខណ្ឌទាំងនេះអនុវត្តចំពោះការជាវដែលទិញតាមរយៈវិធីទូទាត់ក្នុងស្រុក រួមទាំង KHQR នៅលើ RayuCode។',
              )}
            />
          </p>

          <section data-reveal="pending" id="section-1" className={s.section} aria-labelledby="section-1-title">
            <h2 id="section-1-title">
              <span className={s.num}>1.</span>
              <span>
                <LocalText
                  en="Payment and Activation"
                  km={K('ការទូទាត់ និងការធ្វើឱ្យសកម្ម')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      Payments must be completed using the local payment methods offered at
                      checkout, including KHQR where available.
                    </>
                  }
                  km={K(
                    'ការទូទាត់ត្រូវធ្វើឡើងដោយប្រើវិធីទូទាត់ក្នុងស្រុកដែលបានផ្តល់ជូននៅពេលទូទាត់ រួមទាំង KHQR នៅកន្លែងដែលមាន។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      A subscription is activated after RayuCode verifies the payment successfully.
                    </>
                  }
                  km={K(
                    'ការជាវត្រូវបានធ្វើឱ្យសកម្មបន្ទាប់ពី RayuCode ផ្ទៀងផ្ទាត់ការទូទាត់ដោយជោគជ័យ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Customers must pay the amount displayed at checkout. The applicable plan,
                      discounts, and promotional codes will be shown before payment confirmation.
                    </>
                  }
                  km={K(
                    'អតិថិជនត្រូវបង់ប្រាក់តាមចំនួនដែលបង្ហាញនៅពេលទូទាត់។ កញ្ចប់ដែលអនុវត្ត ការបញ្ចុះតម្លៃ និងកូដប្រូម៉ូសិននឹងត្រូវបានបង្ហាញមុនពេលបញ្ជាក់ការទូទាត់។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={<>A receipt will be issued after successful payment verification.</>}
                  km={K('បង្កាន់ដៃនឹងត្រូវចេញបន្ទាប់ពីការផ្ទៀងផ្ទាត់ការទូទាត់បានជោគជ័យ។')}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-2" className={s.section} aria-labelledby="section-2-title">
            <h2 id="section-2-title">
              <span className={s.num}>2.</span>
              <span>
                <LocalText
                  en="Subscription Renewal — No Automatic Renewal"
                  km={K('ការបន្តជាវ — គ្មានការបន្តដោយស្វ័យប្រវត្តិ')}
                />
              </span>
            </h2>
            <p>
              <strong>
                <LocalText
                  en={
                    <>
                      RayuCode subscriptions purchased through local payment methods do not renew
                      automatically.
                    </>
                  }
                  km={K(
                    'ការជាវ RayuCode ដែលទិញតាមវិធីទូទាត់ក្នុងស្រុកមិនបន្តដោយស្វ័យប្រវត្តិទេ។',
                  )}
                />
              </strong>
            </p>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      Your subscription remains active for the period specified in your receipt or
                      subscription details.
                    </>
                  }
                  km={K(
                    'ការជាវរបស់អ្នកនៅតែសកម្មសម្រាប់រយៈពេលដែលបានកំណត់ក្នុងបង្កាន់ដៃ ឬព័ត៌មានលម្អិតនៃការជាវរបស់អ្នក។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      When your subscription expires, you must manually renew it to continue using
                      paid subscription benefits.
                    </>
                  }
                  km={K(
                    'នៅពេលការជាវរបស់អ្នកផុតកំណត់ អ្នកត្រូវបន្តដោយខ្លួនឯង ដើម្បីបន្តប្រើប្រាស់អត្ថប្រយោជន៍នៃការជាវបង់ប្រាក់។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      To renew, visit RayuCode, select your preferred subscription plan again, and
                      complete a new payment using an available local payment method.
                    </>
                  }
                  km={K(
                    'ដើម្បីបន្ត សូមចូលទៅ RayuCode ជ្រើសរើសកញ្ចប់ការជាវដែលអ្នកចូលចិត្តម្តងទៀត ហើយបញ្ចប់ការទូទាត់ថ្មីដោយប្រើវិធីទូទាត់ក្នុងស្រុកដែលមាន។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={<>No automatic payment will be initiated when your subscription expires.</>}
                  km={K(
                    'គ្មានការទូទាត់ដោយស្វ័យប្រវត្តិត្រូវបានចាប់ផ្តើមទេ នៅពេលការជាវរបស់អ្នកផុតកំណត់។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      You are responsible for renewing your subscription before or after expiration,
                      depending on when you wish to continue using paid features.
                    </>
                  }
                  km={K(
                    'អ្នកមានការទទួលខុសត្រូវក្នុងការបន្តការជាវរបស់អ្នក មុន ឬក្រោយពេលផុតកំណត់ អាស្រ័យលើពេលវេលាដែលអ្នកចង់បន្តប្រើប្រាស់មុខងារបង់ប្រាក់។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      If you do not renew, paid subscription benefits may be suspended or become
                      unavailable after the subscription expires, according to RayuCode&rsquo;s
                      service rules.
                    </>
                  }
                  km={K(
                    'ប្រសិនបើអ្នកមិនបន្ត អត្ថប្រយោជន៍នៃការជាវបង់ប្រាក់អាចនឹងត្រូវបានផ្អាក ឬលែងមានបន្ទាប់ពីការជាវផុតកំណត់ តាមច្បាប់សេវារបស់ RayuCode។',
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
                  en="Promotional Codes and Discounts"
                  km={K('កូដប្រូម៉ូសិន និងការបញ្ចុះតម្លៃ')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={<>Promotional codes must be valid and applied during checkout.</>}
                  km={K('កូដប្រូម៉ូសិនត្រូវតែមានសុពលភាព ហើយត្រូវបានបញ្ចូលអនុវត្តនៅពេលទូទាត់។')}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Discounts are subject to the applicable promotion&rsquo;s terms, eligibility
                      requirements, and expiration date.
                    </>
                  }
                  km={K(
                    'ការបញ្ចុះតម្លៃស្ថិតនៅក្រោមលក្ខខណ្ឌនៃការផ្សព្វផ្សាយដែលអនុវត្ត តម្រូវការគុណសម្បត្តិ និងកាលបរិច្ឆេទផុតកំណត់។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      A promotional discount applies only to the transaction for which it was
                      accepted, unless the promotion explicitly states otherwise.
                    </>
                  }
                  km={K(
                    'ការបញ្ចុះតម្លៃពីការផ្សព្វផ្សាយអនុវត្តតែចំពោះប្រតិបត្តិការដែលវាត្រូវបានទទួលយកប៉ុណ្ណោះ លុះត្រាតែការផ្សព្វផ្សាយបានបញ្ជាក់ផ្សេងពីនេះ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Unless explicitly stated, a promotional discount does not guarantee the same
                      price for future renewals.
                    </>
                  }
                  km={K(
                    'លុះត្រាតែមានការបញ្ជាក់ច្បាស់លាស់ ការបញ្ចុះតម្លៃពីការផ្សព្វផ្សាយមិនធានាថាតម្លៃដូចគ្នាសម្រាប់ការបន្តនាពេលអនាគតទេ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={<>RayuCode may reject invalid, expired, or ineligible promotional codes.</>}
                  km={K(
                    'RayuCode អាចបដិសេធកូដប្រូម៉ូសិនដែលមិនត្រឹមត្រូវ ផុតកំណត់ ឬមិនមានលក្ខណៈគ្រប់គ្រាន់។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-4" className={s.section} aria-labelledby="section-4-title">
            <h2 id="section-4-title">
              <span className={s.num}>4.</span>
              <span>
                <LocalText en="Credits and Usage" km={K('ឥណទាន និងការប្រើប្រាស់')} />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      Credits are granted after successful payment verification, according to the
                      selected plan and receipt.
                    </>
                  }
                  km={K(
                    'ឥណទានត្រូវបានផ្តល់ឱ្យបន្ទាប់ពីការផ្ទៀងផ្ទាត់ការទូទាត់បានជោគជ័យ តាមកញ្ចប់ដែលបានជ្រើសរើស និងបង្កាន់ដៃ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={<>Credits are used to access eligible RayuCode AI services and features.</>}
                  km={K(
                    'ឥណទានត្រូវបានប្រើសម្រាប់ចូលប្រើសេវាកម្ម AI និងមុខងាររបស់ RayuCode ដែលមានលក្ខណៈគ្រប់គ្រាន់។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Credit usage, validity, monthly resets, and expiration are subject to the
                      credit policy displayed by RayuCode.
                    </>
                  }
                  km={K(
                    'ការប្រើប្រាស់ឥណទាន សុពលភាព ការកំណត់ឡើងវិញប្រចាំខែ និងការផុតកំណត់ ស្ថិតនៅក្រោមគោលការណ៍ឥណទានដែលបង្ហាញដោយ RayuCode។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Subscription expiration may affect access to paid features, even if some
                      unused credits remain, as specified in the applicable plan and credit policy.
                    </>
                  }
                  km={K(
                    'ការផុតកំណត់នៃការជាវអាចប៉ះពាល់ដល់ការចូលប្រើមុខងារបង់ប្រាក់ ទោះបីជានៅមានឥណទានដែលមិនបានប្រើប្រាស់មួយចំនួនក៏ដោយ ដូចដែលបានកំណត់ក្នុងកញ្ចប់ និងគោលការណ៍ឥណទានដែលអនុវត្ត។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-5" className={s.section} aria-labelledby="section-5-title">
            <h2 id="section-5-title">
              <span className={s.num}>5.</span>
              <span>
                <LocalText
                  en="Payment Verification and Failed Payments"
                  km={K('ការផ្ទៀងផ្ទាត់ការទូទាត់ និងការទូទាត់ដែលបរាជ័យ')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      A payment is considered successful only after it has been verified by RayuCode
                      or its payment provider.
                    </>
                  }
                  km={K(
                    'ការទូទាត់ត្រូវបានចាត់ទុកថាជោគជ័យ លុះត្រាតែវាត្រូវបានផ្ទៀងផ្ទាត់ដោយ RayuCode ឬអ្នកផ្តល់សេវាទូទាត់របស់ RayuCode។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      A screenshot or payment notification alone does not guarantee subscription
                      activation.
                    </>
                  }
                  km={K(
                    'រូបថតអេក្រង់ ឬការជូនដំណឹងអំពីការទូទាត់តែមួយមុខ មិនធានាថាការជាវត្រូវបានធ្វើឱ្យសកម្មទេ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      If money has been deducted but your subscription is not activated, contact
                      support with your receipt number and payment reference.
                    </>
                  }
                  km={K(
                    'ប្រសិនបើប្រាក់ត្រូវបានកាត់ចេញ ប៉ុន្តែការជាវរបស់អ្នកមិនត្រូវបានធ្វើឱ្យសកម្ម សូមទាក់ទងជំនួយដោយផ្តល់លេខបង្កាន់ដៃ និងលេខយោងនៃការទូទាត់។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Do not make another payment until you have checked the transaction status or
                      contacted support, where reasonably possible.
                    </>
                  }
                  km={K(
                    'កុំធ្វើការទូទាត់ម្តងទៀត រហូតដល់អ្នកបានពិនិត្យស្ថានភាពប្រតិបត្តិការ ឬបានទាក់ទងជំនួយ តាមលទ្ធភាពដែលសមរម្យ។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-6" className={s.section} aria-labelledby="section-6-title">
            <h2 id="section-6-title">
              <span className={s.num}>6.</span>
              <span>
                <LocalText
                  en="Refunds and Payment Disputes"
                  km={K('ការសងប្រាក់វិញ និងវិវាទទាក់ទងនឹងការទូទាត់')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      Refund requests are reviewed according to RayuCode&rsquo;s published{' '}
                      <a href="/refund-policy" className={s.link}>refund policy</a>{' '}
                      and applicable law.
                    </>
                  }
                  km={K(
                    <>
                      សំណើសុំសងប្រាក់វិញត្រូវបានពិនិត្យតាម{' '}
                      <a href="/refund-policy" className={s.link}>គោលការណ៍សងប្រាក់វិញ</a>{' '}
                      ដែលបានផ្សព្វផ្សាយដោយ RayuCode និងច្បាប់ជាធរមាន។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Duplicate payments, incorrectly processed transactions, and verified payment
                      errors may be investigated.
                    </>
                  }
                  km={K(
                    'ការទូទាត់ស្ទួន ប្រតិបត្តិការដែលត្រូវបានដំណើរការខុស និងកំហុសទូទាត់ដែលបានផ្ទៀងផ្ទាត់ អាចត្រូវបានស៊ើបអង្កេត។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Contact support and provide your receipt number and payment reference when
                      reporting a payment issue.
                    </>
                  }
                  km={K(
                    'សូមទាក់ទងជំនួយ ហើយផ្តល់លេខបង្កាន់ដៃ និងលេខយោងនៃការទូទាត់ នៅពេលរាយការណ៍បញ្ហាទូទាត់។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Nothing in these terms removes any rights or remedies that cannot legally be
                      excluded under applicable law.
                    </>
                  }
                  km={K(
                    'គ្មានអ្វីក្នុងលក្ខខណ្ឌទាំងនេះ ដែលលុបបំបាត់សិទ្ធិ ឬដំណោះស្រាយណាមួយដែលមិនអាចដកចេញដោយស្របច្បាប់ក្រោមច្បាប់ជាធរមាននោះទេ។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-7" className={s.section} aria-labelledby="section-7-title">
            <h2 id="section-7-title">
              <span className={s.num}>7.</span>
              <span>
                <LocalText
                  en="Receipts and Transaction Records"
                  km={K('បង្កាន់ដៃ និងកំណត់ត្រាប្រតិបត្តិការ')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={<>Each verified transaction receives a unique receipt number.</>}
                  km={K('ប្រតិបត្តិការដែលបានផ្ទៀងផ្ទាត់នីមួយៗ ទទួលបានលេខបង្កាន់ដៃតែមួយគត់។')}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Receipts record relevant transaction details, which may include the selected
                      plan, payment amount, discount, credits granted, payment method, payment
                      reference, and subscription period.
                    </>
                  }
                  km={K(
                    'បង្កាន់ដៃកត់ត្រាព័ត៌មានលម្អិតពាក់ព័ន្ធនៃប្រតិបត្តិការ ដែលអាចរួមមានកញ្ចប់ដែលបានជ្រើសរើស ចំនួនទឹកប្រាក់ទូទាត់ ការបញ្ចុះតម្លៃ ឥណទានដែលបានផ្តល់ វិធីទូទាត់ លេខយោងនៃការទូទាត់ និងរយៈពេលជាវ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      The receipt records the transaction completed; it does not mean that future
                      renewals have been scheduled.
                    </>
                  }
                  km={K(
                    'បង្កាន់ដៃកត់ត្រាប្រតិបត្តិការដែលបានបញ្ចប់ វាមិនមានន័យថាការបន្តនាពេលអនាគតត្រូវបានកំណត់ពេលទេ។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-8" className={s.section} aria-labelledby="section-8-title">
            <h2 id="section-8-title">
              <span className={s.num}>8.</span>
              <span>
                <LocalText
                  en="Changes to Plans and Pricing"
                  km={K('ការផ្លាស់ប្តូរកញ្ចប់ និងតម្លៃ')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      The price and benefits applicable to a purchase are those confirmed at
                      checkout, subject to applicable law.
                    </>
                  }
                  km={K(
                    'តម្លៃ និងអត្ថប្រយោជន៍ដែលអនុវត្តចំពោះការទិញ គឺជាអ្វីដែលបានបញ្ជាក់នៅពេលទូទាត់ ដោយគោរពតាមច្បាប់ជាធរមាន។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={<>RayuCode may update its plans, features, or prices for future purchases.</>}
                  km={K(
                    'RayuCode អាចធ្វើបច្ចុប្បន្នភាពកញ្ចប់ មុខងារ ឬតម្លៃរបស់ខ្លួន សម្រាប់ការទិញនាពេលអនាគត។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Any changes to existing subscriptions will be handled in accordance with
                      applicable terms and law.
                    </>
                  }
                  km={K(
                    'ការផ្លាស់ប្តូរណាមួយចំពោះការជាវដែលមានស្រាប់ នឹងត្រូវដោះស្រាយស្របតាមលក្ខខណ្ឌ និងច្បាប់ជាធរមាន។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-9" className={s.section} aria-labelledby="section-9-title">
            <h2 id="section-9-title">
              <span className={s.num}>9.</span>
              <span>
                <LocalText en="Contact and Support" km={K('ទំនាក់ទំនង និងជំនួយ')} />
              </span>
            </h2>
            <p>
              <LocalText
                en={
                  <>
                    For payment verification, subscription renewal, or billing questions, contact:
                  </>
                }
                km={K(
                  'សម្រាប់ការផ្ទៀងផ្ទាត់ការទូទាត់ ការបន្តការជាវ ឬសំណួរអំពីវិក្កយបត្រ សូមទាក់ទង៖',
                )}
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
                  By completing a local payment, you acknowledge that you have read and accepted
                  these terms and conditions.
                </>
              }
              km={K(
                'តាមរយៈការបញ្ចប់ការទូទាត់ក្នុងស្រុក អ្នកទទួលស្គាល់ថាអ្នកបានអាន និងទទួលយកលក្ខខណ្ឌទាំងនេះ។',
              )}
            />
          </p>
        </article>
      </div>
    </div>
  )
}
