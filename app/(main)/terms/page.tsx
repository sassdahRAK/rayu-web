import {
  LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE,
  LOCAL_PAYMENT_TERMS_TITLE,
  LOCAL_PAYMENT_TERMS_VERSION,
} from '@/lib/terms'
import Glyph from '../_home/Glyph'
import s from './terms.module.css'

/** Section titles for the table of contents; must match the headings below. */
const SECTIONS = [
  'Payment and Activation',
  'Subscription Renewal — No Automatic Renewal',
  'Promotional Codes and Discounts',
  'Credits and Usage',
  'Payment Verification and Failed Payments',
  'Refunds and Payment Disputes',
  'Receipts and Transaction Records',
  'Changes to Plans and Pricing',
  'Contact and Support',
]

export default function TermsPage() {
  return (
    <div className={`c ${s.page}`}>
      <header className={s.head}>
        <span className="label"><Glyph />Legal</span>
        <h1 className="d-lg">
          {LOCAL_PAYMENT_TERMS_TITLE}
        </h1>
        <p className={s.meta}>
          <span><strong>Effective date:</strong> {LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE}</span>
          <span aria-hidden="true">{' · '}</span>
          <span><strong>Version:</strong>{' '}
          <span className="mono">{LOCAL_PAYMENT_TERMS_VERSION}</span></span>
        </p>
      </header>

      <div className={s.layout}>
        <nav className={s.toc} aria-label="On this page">
          <p className={s.tocTitle}>On this page</p>
          <ol>
            {SECTIONS.map((t, i) => (
              <li key={t}>
                <a href={`#section-${i + 1}`}><span>{i + 1}.</span>{t}</a>
              </li>
            ))}
          </ol>
        </nav>

      <article className={s.body}>
        <p className={s.intro}>
          These terms apply to subscriptions purchased through local payment methods,
          including KHQR, on RayuCode.
        </p>

        <section id="section-1" className={s.section} aria-labelledby="section-1-title">
        <h2 id="section-1-title">
          <span className={s.num}>1.</span>
          <span>Payment and Activation</span>
        </h2>
        <ul className={s.list}>
          <li>
            Payments must be completed using the local payment methods offered at
            checkout, including KHQR where available.
          </li>
          <li>
            A subscription is activated after RayuCode verifies the payment successfully.
          </li>
          <li>
            Customers must pay the amount displayed at checkout. The applicable plan,
            discounts, and promotional codes will be shown before payment confirmation.
          </li>
          <li>
            A receipt will be issued after successful payment verification.
          </li>
        </ul>
        </section>

        <section id="section-2" className={s.section} aria-labelledby="section-2-title">
        <h2 id="section-2-title">
          <span className={s.num}>2.</span>
          <span>Subscription Renewal — No Automatic Renewal</span>
        </h2>
        <p>
          <strong>
            RayuCode subscriptions purchased through local payment methods do not renew
            automatically.
          </strong>
        </p>
        <ul className={s.list}>
          <li>
            Your subscription remains active for the period specified in your receipt or
            subscription details.
          </li>
          <li>
            When your subscription expires, you must manually renew it to continue using
            paid subscription benefits.
          </li>
          <li>
            To renew, visit RayuCode, select your preferred subscription plan again, and
            complete a new payment using an available local payment method.
          </li>
          <li>
            No automatic payment will be initiated when your subscription expires.
          </li>
          <li>
            You are responsible for renewing your subscription before or after expiration,
            depending on when you wish to continue using paid features.
          </li>
          <li>
            If you do not renew, paid subscription benefits may be suspended or become
            unavailable after the subscription expires, according to RayuCode&rsquo;s
            service rules.
          </li>
        </ul>
        </section>

        <section id="section-3" className={s.section} aria-labelledby="section-3-title">
        <h2 id="section-3-title">
          <span className={s.num}>3.</span>
          <span>Promotional Codes and Discounts</span>
        </h2>
        <ul className={s.list}>
          <li>
            Promotional codes must be valid and applied during checkout.
          </li>
          <li>
            Discounts are subject to the applicable promotion&rsquo;s terms, eligibility
            requirements, and expiration date.
          </li>
          <li>
            A promotional discount applies only to the transaction for which it was
            accepted, unless the promotion explicitly states otherwise.
          </li>
          <li>
            Unless explicitly stated, a promotional discount does not guarantee the same
            price for future renewals.
          </li>
          <li>
            RayuCode may reject invalid, expired, or ineligible promotional codes.
          </li>
        </ul>
        </section>

        <section id="section-4" className={s.section} aria-labelledby="section-4-title">
        <h2 id="section-4-title">
          <span className={s.num}>4.</span>
          <span>Credits and Usage</span>
        </h2>
        <ul className={s.list}>
          <li>
            Credits are granted after successful payment verification, according to the
            selected plan and receipt.
          </li>
          <li>
            Credits are used to access eligible RayuCode AI services and features.
          </li>
          <li>
            Credit usage, validity, monthly resets, and expiration are subject to the
            credit policy displayed by RayuCode.
          </li>
          <li>
            Subscription expiration may affect access to paid features, even if some
            unused credits remain, as specified in the applicable plan and credit policy.
          </li>
        </ul>
        </section>

        <section id="section-5" className={s.section} aria-labelledby="section-5-title">
        <h2 id="section-5-title">
          <span className={s.num}>5.</span>
          <span>Payment Verification and Failed Payments</span>
        </h2>
        <ul className={s.list}>
          <li>
            A payment is considered successful only after it has been verified by RayuCode
            or its payment provider.
          </li>
          <li>
            A screenshot or payment notification alone does not guarantee subscription
            activation.
          </li>
          <li>
            If money has been deducted but your subscription is not activated, contact
            support with your receipt number and payment reference.
          </li>
          <li>
            Do not make another payment until you have checked the transaction status or
            contacted support, where reasonably possible.
          </li>
        </ul>
        </section>

        <section id="section-6" className={s.section} aria-labelledby="section-6-title">
        <h2 id="section-6-title">
          <span className={s.num}>6.</span>
          <span>Refunds and Payment Disputes</span>
        </h2>
        <ul className={s.list}>
          <li>
            Refund requests are reviewed according to RayuCode&rsquo;s published refund
            policy and applicable law.
          </li>
          <li>
            Duplicate payments, incorrectly processed transactions, and verified payment
            errors may be investigated.
          </li>
          <li>
            Contact support and provide your receipt number and payment reference when
            reporting a payment issue.
          </li>
          <li>
            Nothing in these terms removes any rights or remedies that cannot legally be
            excluded under applicable law.
          </li>
        </ul>
        </section>

        <section id="section-7" className={s.section} aria-labelledby="section-7-title">
        <h2 id="section-7-title">
          <span className={s.num}>7.</span>
          <span>Receipts and Transaction Records</span>
        </h2>
        <ul className={s.list}>
          <li>
            Each verified transaction receives a unique receipt number.
          </li>
          <li>
            Receipts record relevant transaction details, which may include the selected
            plan, payment amount, discount, credits granted, payment method, payment
            reference, and subscription period.
          </li>
          <li>
            The receipt records the transaction completed; it does not mean that future
            renewals have been scheduled.
          </li>
        </ul>
        </section>

        <section id="section-8" className={s.section} aria-labelledby="section-8-title">
        <h2 id="section-8-title">
          <span className={s.num}>8.</span>
          <span>Changes to Plans and Pricing</span>
        </h2>
        <ul className={s.list}>
          <li>
            The price and benefits applicable to a purchase are those confirmed at
            checkout, subject to applicable law.
          </li>
          <li>
            RayuCode may update its plans, features, or prices for future purchases.
          </li>
          <li>
            Any changes to existing subscriptions will be handled in accordance with
            applicable terms and law.
          </li>
        </ul>
        </section>

        <section id="section-9" className={s.section} aria-labelledby="section-9-title">
        <h2 id="section-9-title">
          <span className={s.num}>9.</span>
          <span>Contact and Support</span>
        </h2>
        <p>
          For payment verification, subscription renewal, or billing questions, contact:
        </p>
        <div className={s.contact}>
          <p>
            RayuCode Support
          </p>
          <ul className={s.list}>
            <li>
              Telegram:{' '}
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
              Email:{' '}
              <a
                href="mailto:support@rayucode.com"
                className={s.link}
              >
                support@rayucode.com
              </a>
            </li>
            <li>
              Website:{' '}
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
          By completing a local payment, you acknowledge that you have read and accepted
          these terms and conditions.
        </p>
      </article>
      </div>
    </div>
  )
}
