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
  'Subscriptions and Cancellation',
  'Refund Eligibility',
  'Non-Refundable Cases',
  'How Refunds Are Processed',
  'Failed or Pending Payments',
  'Disputes and Chargebacks',
  'Contact Us',
]

const SECTIONS_KM = [
  'ទិដ្ឋភាពទូទៅ',
  'ការជាវ និងការបោះបង់',
  'លក្ខណៈគ្រប់គ្រាន់សម្រាប់ការសងប្រាក់វិញ',
  'ករណីដែលមិនអាចសងប្រាក់វិញបាន',
  'របៀបដែលការសងប្រាក់វិញត្រូវបានដំណើរការ',
  'ការទូទាត់ដែលបរាជ័យ ឬកំពុងរង់ចាំ',
  'វិវាទ និងការទាមទារប្រាក់វិញ (Chargeback)',
  'ទាក់ទងយើង',
]

const TOC = SECTIONS.map((label, i) => ({
  id: `section-${i + 1}`,
  number: i + 1,
  label,
  labelKm: SECTIONS_KM[i],
}))

export default function RefundPolicyPage() {
  const [lang] = useRelayLang()
  const km = lang === 'km'

  return (
    <div className={`c ${s.page}`} data-legal-page="">
      <header className={s.head}>
        <h1 className="d-lg">
          <LocalText
            en={<>RayuCode — Refund &amp; Cancellation Policy</>}
            km={K('RayuCode — គោលការណ៍សងប្រាក់វិញ និងការបោះបង់')}
          />
        </h1>
        <p className={s.meta}>
          <span>
            <strong>
              <LocalText en="Effective date:" km={K('កាលបរិច្ឆេទចូលជាធរមាន៖')} />
            </strong>{' '}
            {EFFECTIVE_DATE}
          </span>
        </p>
      </header>

      <div className={s.layout}>
        <LegalToc items={TOC} />

        <article className={s.body}>
          <div className={s.playbook} role="group" aria-label={km ? 'ជំហានរហ័សសម្រាប់បញ្ហាទូទាត់' : 'Payment problem quick steps'}>
            <span className={s.stepChip}>
              <span className={s.stepIdx}><b>1</b></span>
              <strong>
                <LocalText
                  en={<>Paid but not activated?</>}
                  km={K('បានបង់ប្រាក់ប៉ុន្តែមិនបានធ្វើឱ្យសកម្ម?')}
                />
              </strong>
            </span>
            <span className={s.stepChip}>
              <span className={s.stepIdx}><b>2</b></span>
              <strong>
                <LocalText
                  en={<>Don&rsquo;t pay again yet</>}
                  km={K('កុំបង់ប្រាក់ម្តងទៀតអី')}
                />
              </strong>
            </span>
            <a href="#section-6" className={s.stepChip}>
              <span className={s.stepIdx}><b>3</b></span>
              <strong>
                <LocalText
                  en={<>Contact support with your receipt number and payment reference</>}
                  km={K('ទាក់ទងជំនួយជាមួយលេខបង្កាន់ដៃ និងលេខយោងនៃការទូទាត់')}
                />
              </strong>
              <span className={s.stepNote}>
                <LocalText
                  en={<>Failed or pending payments →</>}
                  km={K('ការទូទាត់បរាជ័យ ឬកំពុងរង់ចាំ →')}
                />
              </span>
            </a>
          </div>
          <p className={s.intro}>
            <LocalText
              en={
                <>
                  This policy applies to all RayuCode purchases — subscription plans
                  and pay-as-you-go credits — whether paid with local payment methods
                  (KHQR / ABA) or with an international card at checkout. It explains
                  when refunds are available, how cancellation works, and how to get
                  help.
                </>
              }
              km={K(
                'គោលការណ៍នេះអនុវត្តចំពោះការទិញទាំងអស់របស់ RayuCode — កញ្ចប់ការជាវ និងឥណទានបង់តាមការប្រើប្រាស់ — មិនថាបានបង់ដោយវិធីទូទាត់ក្នុងស្រុក (KHQR / ABA) ឬដោយកាតអន្តរជាតិនៅពេលទូទាត់ទេ។ វាពន្យល់អំពីពេលដែលការសងប្រាក់វិញអាចធ្វើបាន របៀបដែលការបោះបង់ដំណើរការ និងរបៀបទទួលបានជំនួយ។',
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
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      RayuCode sells fixed-period subscriptions and credit top-ups.
                      Purchases do not renew automatically; you pay again only when
                      you choose to.
                    </>
                  }
                  km={K(
                    'RayuCode លក់ការជាវរយៈពេលកំណត់ និងការបន្ថែមឥណទាន។ ការទិញមិនបន្តដោយស្វ័យប្រវត្តិទេ អ្នកបង់ប្រាក់ម្តងទៀតតែនៅពេលអ្នកជ្រើសរើសប៉ុណ្ណោះ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      A purchase is activated only after the payment is verified by
                      RayuCode or its payment provider. A receipt is issued for every
                      verified transaction.
                    </>
                  }
                  km={K(
                    'ការទិញត្រូវបានធ្វើឱ្យសកម្ម លុះត្រាតែការទូទាត់ត្រូវបានផ្ទៀងផ្ទាត់ដោយ RayuCode ឬអ្នកផ្តល់សេវាទូទាត់របស់ខ្លួន។ បង្កាន់ដៃត្រូវបានចេញសម្រាប់រាល់ប្រតិបត្តិការដែលបានផ្ទៀងផ្ទាត់។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Refund requests are reviewed under this policy and applicable
                      law. Nothing here removes rights that cannot legally be
                      excluded.
                    </>
                  }
                  km={K(
                    'សំណើសុំសងប្រាក់វិញត្រូវបានពិនិត្យក្រោមគោលការណ៍នេះ និងច្បាប់ជាធរមាន។ គ្មានអ្វីនៅទីនេះដែលលុបបំបាត់សិទ្ធិដែលមិនអាចដកចេញដោយស្របច្បាប់នោះទេ។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-2" className={s.section} aria-labelledby="section-2-title">
            <h2 id="section-2-title">
              <span className={s.num}>2.</span>
              <span>
                <LocalText
                  en="Subscriptions and Cancellation"
                  km={K('ការជាវ និងការបោះបង់')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>No automatic renewal.</strong> Your subscription stays
                      active for the period shown on your receipt. When it expires,
                      paid benefits end unless you purchase again. No further payment
                      is ever taken automatically.
                    </>
                  }
                  km={K(
                    <>
                      <strong>គ្មានការបន្តដោយស្វ័យប្រវត្តិ។</strong> ការជាវរបស់អ្នកនៅសកម្មសម្រាប់រយៈពេលដែលបង្ហាញនៅលើបង្កាន់ដៃ។ នៅពេលវាផុតកំណត់ អត្ថប្រយោជន៍បង់ប្រាក់បញ្ចប់ លុះត្រាតែអ្នកទិញម្តងទៀត។ គ្មានការទូទាត់បន្ថែមណាមួយត្រូវបានកាត់ដោយស្វ័យប្រវត្តិឡើយ។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Cancelling</strong> means choosing not to renew. You can
                      stop at any time — there is nothing to switch off and no
                      cancellation fee. You keep access until the end of the period
                      you already paid for.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ការបោះបង់</strong> មានន័យថាជ្រើសរើសមិនបន្ត។ អ្នកអាចឈប់បានគ្រប់ពេល — គ្មានអ្វីត្រូវបិទ ហើយគ្មានថ្លៃបោះបង់ទេ។ អ្នកនៅតែមានការចូលប្រើ រហូតដល់ចុងបញ្ចប់នៃរយៈពេលដែលអ្នកបានបង់រួច។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      If you want to end a subscription early and request a refund of
                      the unused period, contact support; such requests are reviewed
                      under sections 3 and 4.
                    </>
                  }
                  km={K(
                    'ប្រសិនបើអ្នកចង់បញ្ចប់ការជាវមុនកាលកំណត់ ហើយស្នើសុំសងប្រាក់វិញសម្រាប់រយៈពេលដែលមិនបានប្រើ សូមទាក់ទងជំនួយ។ សំណើបែបនេះត្រូវបានពិនិត្យក្រោមផ្នែកទី 3 និងទី 4។',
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
                  en="Refund Eligibility"
                  km={K('លក្ខណៈគ្រប់គ្រាន់សម្រាប់ការសងប្រាក់វិញ')}
                />
              </span>
            </h2>
            <p>
              <LocalText
                en={
                  <>
                    You may request a refund within <strong>30 days</strong> of the
                    purchase in the following situations:
                  </>
                }
                km={K(
                  <>
                    អ្នកអាចស្នើសុំសងប្រាក់វិញក្នុងរយៈពេល <strong>30 ថ្ងៃ</strong> បន្ទាប់ពីការទិញ ក្នុងករណីដូចខាងក្រោម៖
                  </>,
                )}
              />
            </p>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Duplicate payment.</strong> You were charged more than
                      once for the same purchase.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ការទូទាត់ស្ទួន។</strong> អ្នកត្រូវបានគិតប្រាក់ច្រើនជាងម្តងសម្រាប់ការទិញតែមួយ។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Payment taken, nothing granted.</strong> Money was
                      deducted but the plan or credits were never activated, and
                      support cannot resolve the activation.
                    </>
                  }
                  km={K(
                    <>
                      <strong>បានកាត់ប្រាក់ តែមិនបានទទួលអ្វី។</strong> ប្រាក់ត្រូវបានកាត់ ប៉ុន្តែកញ្ចប់ ឬឥណទានមិនដែលត្រូវបានធ្វើឱ្យសកម្ម ហើយជំនួយមិនអាចដោះស្រាយការធ្វើឱ្យសកម្មបាន។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Incorrectly processed transaction.</strong> A verified
                      processing error, such as being charged the wrong amount.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ប្រតិបត្តិការដែលត្រូវបានដំណើរការខុស។</strong> កំហុសក្នុងការដំណើរការដែលបានផ្ទៀងផ្ទាត់ ដូចជាការគិតប្រាក់ខុសចំនួន។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Unauthorized transaction.</strong> A payment you did not
                      make or authorize, reported promptly.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ប្រតិបត្តិការដែលមិនបានអនុញ្ញាត។</strong> ការទូទាត់ដែលអ្នកមិនបានធ្វើ ឬមិនបានអនុញ្ញាត ហើយបានរាយការណ៍ភ្លាមៗ។
                    </>,
                  )}
                />
              </li>
            </ul>
            <p>
              <LocalText
                en={
                  <>
                    Other requests (for example, an unused plan you simply no longer
                    want) are reviewed case by case. Where applicable law grants a
                    cooling-off or withdrawal right, that right applies regardless of
                    this section.
                  </>
                }
                km={K(
                  'សំណើផ្សេងទៀត (ឧទាហរណ៍ កញ្ចប់ដែលមិនបានប្រើ ហើយអ្នកគ្រាន់តែមិនចង់ប្រើទៀត) ត្រូវបានពិនិត្យម្តងមួយៗ។ នៅកន្លែងដែលច្បាប់ជាធរមានផ្តល់សិទ្ធិពិចារណាឡើងវិញ ឬសិទ្ធិដកខ្លួន សិទ្ធិនោះអនុវត្តដោយមិនគិតពីផ្នែកនេះ។',
                )}
              />
            </p>
          </section>

          <section data-reveal="pending" id="section-4" className={s.section} aria-labelledby="section-4-title">
            <h2 id="section-4-title">
              <span className={s.num}>4.</span>
              <span>
                <LocalText
                  en="Non-Refundable Cases"
                  km={K('ករណីដែលមិនអាចសងប្រាក់វិញបាន')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      Credits that have already been consumed, and subscription
                      periods already used, are generally not refundable.
                    </>
                  }
                  km={K(
                    'ឥណទានដែលបានប្រើប្រាស់រួច និងរយៈពេលជាវដែលបានប្រើរួច ជាទូទៅមិនអាចសងប្រាក់វិញបានទេ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Requests made more than 30 days after the purchase, except where
                      applicable law requires otherwise.
                    </>
                  }
                  km={K(
                    'សំណើដែលធ្វើឡើងលើសពី 30 ថ្ងៃបន្ទាប់ពីការទិញ លើកលែងតែច្បាប់ជាធរមានតម្រូវផ្សេង។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Purchases made with promotional discounts may be refunded at the
                      amount actually paid, not the undiscounted price.
                    </>
                  }
                  km={K(
                    'ការទិញដែលធ្វើឡើងជាមួយការបញ្ចុះតម្លៃពីការផ្សព្វផ្សាយ អាចសងប្រាក់វិញតាមចំនួនដែលបានបង់ពិតប្រាកដ មិនមែនតាមតម្លៃមុនបញ្ចុះតម្លៃទេ។',
                  )}
                />
              </li>
            </ul>
            <p>
              <LocalText
                en={
                  <>
                    When a refund is granted, the associated plan access or credits
                    are reversed, and any remaining refunded credits are removed from
                    your balance.
                  </>
                }
                km={K(
                  'នៅពេលការសងប្រាក់វិញត្រូវបានអនុម័ត ការចូលប្រើកញ្ចប់ ឬឥណទានដែលពាក់ព័ន្ធត្រូវបានដកវិញ ហើយឥណទានដែលនៅសល់ពីការសងប្រាក់វិញត្រូវបានលុបចេញពីសមតុល្យរបស់អ្នក។',
                )}
              />
            </p>
          </section>

          <section data-reveal="pending" id="section-5" className={s.section} aria-labelledby="section-5-title">
            <h2 id="section-5-title">
              <span className={s.num}>5.</span>
              <span>
                <LocalText
                  en="How Refunds Are Processed"
                  km={K('របៀបដែលការសងប្រាក់វិញត្រូវបានដំណើរការ')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Card payments.</strong> Card checkout is operated by
                      Dodo Payments as merchant of record. Approved refunds are
                      returned to the original payment method through Dodo Payments.
                      The time for the refund to appear depends on your bank or card
                      issuer and can take several business days.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ការទូទាត់ដោយកាត។</strong> ការទូទាត់ដោយកាតត្រូវបានដំណើរការដោយ Dodo Payments ជាអ្នកលក់ជាអ្នកកត់ត្រាផ្លូវការ។ ការសងប្រាក់វិញដែលបានអនុម័ត ត្រូវបានត្រឡប់ទៅវិធីទូទាត់ដើមតាមរយៈ Dodo Payments។ ពេលវេលាដែលការសងប្រាក់វិញលេចឡើង អាស្រ័យលើធនាគារ ឬអ្នកចេញកាតរបស់អ្នក ហើយអាចចំណាយពេលច្រើនថ្ងៃធ្វើការ។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      <strong>Local payments (KHQR / ABA).</strong> Approved refunds
                      are arranged by support to the account or method used for the
                      original payment, and may take several business days to
                      complete.
                    </>
                  }
                  km={K(
                    <>
                      <strong>ការទូទាត់ក្នុងស្រុក (KHQR / ABA)។</strong> ការសងប្រាក់វិញដែលបានអនុម័ត ត្រូវបានរៀបចំដោយជំនួយ ទៅកាន់គណនី ឬវិធីដែលបានប្រើសម្រាប់ការទូទាត់ដើម ហើយអាចចំណាយពេលច្រើនថ្ងៃធ្វើការដើម្បីបញ្ចប់។
                    </>,
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Refunds are issued in the currency of the original purchase.
                      Any tax collected at checkout is handled by the payment
                      provider as part of the refund.
                    </>
                  }
                  km={K(
                    'ការសងប្រាក់វិញត្រូវបានចេញជារូបិយប័ណ្ណនៃការទិញដើម។ ពន្ធណាមួយដែលបានប្រមូលនៅពេលទូទាត់ ត្រូវបានដោះស្រាយដោយអ្នកផ្តល់សេវាទូទាត់ ជាផ្នែកមួយនៃការសងប្រាក់វិញ។',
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
                  en="Failed or Pending Payments"
                  km={K('ការទូទាត់ដែលបរាជ័យ ឬកំពុងរង់ចាំ')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      If money was deducted but your purchase shows as pending or was
                      not activated, contact support with your receipt number and
                      payment reference before paying again.
                    </>
                  }
                  km={K(
                    'ប្រសិនបើប្រាក់ត្រូវបានកាត់ ប៉ុន្តែការទិញរបស់អ្នកបង្ហាញថាកំពុងរង់ចាំ ឬមិនត្រូវបានធ្វើឱ្យសកម្ម សូមទាក់ទងជំនួយជាមួយលេខបង្កាន់ដៃ និងលេខយោងនៃការទូទាត់ មុនពេលបង់ប្រាក់ម្តងទៀត។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      Do not make a second payment for the same purchase until the
                      first transaction&rsquo;s status is confirmed — this avoids
                      duplicate charges.
                    </>
                  }
                  km={K(
                    'កុំធ្វើការទូទាត់លើកទីពីរសម្រាប់ការទិញតែមួយ រហូតដល់ស្ថានភាពប្រតិបត្តិការដំបូងត្រូវបានបញ្ជាក់ — នេះជួយជៀសវាងការគិតប្រាក់ស្ទួន។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      A payment notification or screenshot alone does not confirm
                      activation; verification by RayuCode or the payment provider is
                      what activates your purchase.
                    </>
                  }
                  km={K(
                    'ការជូនដំណឹងអំពីការទូទាត់ ឬរូបថតអេក្រង់តែមួយមុខ មិនបញ្ជាក់ថាបានធ្វើឱ្យសកម្មទេ។ ការផ្ទៀងផ្ទាត់ដោយ RayuCode ឬអ្នកផ្តល់សេវាទូទាត់ គឺជាអ្វីដែលធ្វើឱ្យការទិញរបស់អ្នកសកម្ម។',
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
                  en="Disputes and Chargebacks"
                  km={K('វិវាទ និងការទាមទារប្រាក់វិញ (Chargeback)')}
                />
              </span>
            </h2>
            <ul className={s.list}>
              <li>
                <LocalText
                  en={
                    <>
                      Please contact support first — most payment issues are resolved
                      faster directly than through a bank dispute.
                    </>
                  }
                  km={K(
                    'សូមទាក់ទងជំនួយជាមុនសិន — បញ្ហាទូទាត់ភាគច្រើនត្រូវបានដោះស្រាយលឿនជាង នៅពេលទាក់ទងផ្ទាល់ ជាងតាមរយៈវិវាទជាមួយធនាគារ។',
                  )}
                />
              </li>
              <li>
                <LocalText
                  en={
                    <>
                      For card purchases, disputes and chargebacks are handled through
                      Dodo Payments as merchant of record. If a dispute is filed, the
                      related plan access or credits may be suspended while it is
                      reviewed, and reversed if the dispute succeeds.
                    </>
                  }
                  km={K(
                    'សម្រាប់ការទិញដោយកាត វិវាទ និងការទាមទារប្រាក់វិញ (chargeback) ត្រូវបានដោះស្រាយតាមរយៈ Dodo Payments ជាអ្នកលក់ជាអ្នកកត់ត្រាផ្លូវការ។ ប្រសិនបើមានការដាក់ពាក្យបណ្តឹងវិវាទ ការចូលប្រើកញ្ចប់ ឬឥណទានពាក់ព័ន្ធអាចត្រូវបានផ្អាកពេលកំពុងពិនិត្យ ហើយត្រូវបានដាក់ត្រឡប់វិញ ប្រសិនបើវិវាទនោះជោគជ័យ។',
                  )}
                />
              </li>
            </ul>
          </section>

          <section data-reveal="pending" id="section-8" className={s.section} aria-labelledby="section-8-title">
            <h2 id="section-8-title">
              <span className={s.num}>8.</span>
              <span>
                <LocalText en="Contact Us" km={K('ទាក់ទងយើង')} />
              </span>
            </h2>
            <p>
              <LocalText
                en={
                  <>
                    To request a refund or report a payment issue, contact support
                    with your receipt number and payment reference:
                  </>
                }
                km={K(
                  'ដើម្បីស្នើសុំសងប្រាក់វិញ ឬរាយការណ៍បញ្ហាទូទាត់ សូមទាក់ទងជំនួយជាមួយលេខបង្កាន់ដៃ និងលេខយោងនៃការទូទាត់៖',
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
                  This policy is published as part of RayuCode&rsquo;s payment terms.
                  See also the{' '}
                  <a href="/terms" className={s.link}>Local Payment Terms</a>{' '}
                  and the{' '}
                  <a href="/privacy" className={s.link}>Privacy Policy</a>.
                </>
              }
              km={K(
                <>
                  គោលការណ៍នេះត្រូវបានផ្សព្វផ្សាយជាផ្នែកមួយនៃលក្ខខណ្ឌទូទាត់របស់ RayuCode។ សូមមើលផងដែរនូវ{' '}
                  <a href="/terms" className={s.link}>លក្ខខណ្ឌទូទាត់ក្នុងស្រុក</a>{' '}
                  និង{' '}
                  <a href="/privacy" className={s.link}>គោលការណ៍ឯកជនភាព</a>។
                </>,
              )}
            />
          </p>
        </article>
      </div>
    </div>
  )
}
