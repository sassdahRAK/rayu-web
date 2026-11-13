import Glyph from '../_home/Glyph'
import s from '../terms/terms.module.css'

const EFFECTIVE_DATE = '13 November 2026'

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

export default function RefundPolicyPage() {
  return (
    <div className={`c ${s.page}`}>
      <header className={s.head}>
        <span className="label"><Glyph />Legal</span>
        <h1 className="d-lg">RayuCode — Refund &amp; Cancellation Policy</h1>
        <p className={s.meta}>
          <span><strong>Effective date:</strong> {EFFECTIVE_DATE}</span>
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
            This policy applies to all RayuCode purchases — subscription plans
            and pay-as-you-go credits — whether paid with local payment methods
            (KHQR / ABA) or with an international card at checkout. It explains
            when refunds are available, how cancellation works, and how to get
            help.
          </p>

          <section id="section-1" className={s.section} aria-labelledby="section-1-title">
            <h2 id="section-1-title">
              <span className={s.num}>1.</span>
              <span>Overview</span>
            </h2>
            <ul className={s.list}>
              <li>
                RayuCode sells fixed-period subscriptions and credit top-ups.
                Purchases do not renew automatically; you pay again only when
                you choose to.
              </li>
              <li>
                A purchase is activated only after the payment is verified by
                RayuCode or its payment provider. A receipt is issued for every
                verified transaction.
              </li>
              <li>
                Refund requests are reviewed under this policy and applicable
                law. Nothing here removes rights that cannot legally be
                excluded.
              </li>
            </ul>
          </section>

          <section id="section-2" className={s.section} aria-labelledby="section-2-title">
            <h2 id="section-2-title">
              <span className={s.num}>2.</span>
              <span>Subscriptions and Cancellation</span>
            </h2>
            <ul className={s.list}>
              <li>
                <strong>No automatic renewal.</strong> Your subscription stays
                active for the period shown on your receipt. When it expires,
                paid benefits end unless you purchase again. No further payment
                is ever taken automatically.
              </li>
              <li>
                <strong>Cancelling</strong> means choosing not to renew. You can
                stop at any time — there is nothing to switch off and no
                cancellation fee. You keep access until the end of the period
                you already paid for.
              </li>
              <li>
                If you want to end a subscription early and request a refund of
                the unused period, contact support; such requests are reviewed
                under sections 3 and 4.
              </li>
            </ul>
          </section>

          <section id="section-3" className={s.section} aria-labelledby="section-3-title">
            <h2 id="section-3-title">
              <span className={s.num}>3.</span>
              <span>Refund Eligibility</span>
            </h2>
            <p>
              You may request a refund within <strong>30 days</strong> of the
              purchase in the following situations:
            </p>
            <ul className={s.list}>
              <li>
                <strong>Duplicate payment.</strong> You were charged more than
                once for the same purchase.
              </li>
              <li>
                <strong>Payment taken, nothing granted.</strong> Money was
                deducted but the plan or credits were never activated, and
                support cannot resolve the activation.
              </li>
              <li>
                <strong>Incorrectly processed transaction.</strong> A verified
                processing error, such as being charged the wrong amount.
              </li>
              <li>
                <strong>Unauthorized transaction.</strong> A payment you did not
                make or authorize, reported promptly.
              </li>
            </ul>
            <p>
              Other requests (for example, an unused plan you simply no longer
              want) are reviewed case by case. Where applicable law grants a
              cooling-off or withdrawal right, that right applies regardless of
              this section.
            </p>
          </section>

          <section id="section-4" className={s.section} aria-labelledby="section-4-title">
            <h2 id="section-4-title">
              <span className={s.num}>4.</span>
              <span>Non-Refundable Cases</span>
            </h2>
            <ul className={s.list}>
              <li>
                Credits that have already been consumed, and subscription
                periods already used, are generally not refundable.
              </li>
              <li>
                Requests made more than 30 days after the purchase, except where
                applicable law requires otherwise.
              </li>
              <li>
                Purchases made with promotional discounts may be refunded at the
                amount actually paid, not the undiscounted price.
              </li>
            </ul>
            <p>
              When a refund is granted, the associated plan access or credits
              are reversed, and any remaining refunded credits are removed from
              your balance.
            </p>
          </section>

          <section id="section-5" className={s.section} aria-labelledby="section-5-title">
            <h2 id="section-5-title">
              <span className={s.num}>5.</span>
              <span>How Refunds Are Processed</span>
            </h2>
            <ul className={s.list}>
              <li>
                <strong>Card payments.</strong> Card checkout is operated by
                Dodo Payments as merchant of record. Approved refunds are
                returned to the original payment method through Dodo Payments.
                The time for the refund to appear depends on your bank or card
                issuer and can take several business days.
              </li>
              <li>
                <strong>Local payments (KHQR / ABA).</strong> Approved refunds
                are arranged by support to the account or method used for the
                original payment, and may take several business days to
                complete.
              </li>
              <li>
                Refunds are issued in the currency of the original purchase.
                Any tax collected at checkout is handled by the payment
                provider as part of the refund.
              </li>
            </ul>
          </section>

          <section id="section-6" className={s.section} aria-labelledby="section-6-title">
            <h2 id="section-6-title">
              <span className={s.num}>6.</span>
              <span>Failed or Pending Payments</span>
            </h2>
            <ul className={s.list}>
              <li>
                If money was deducted but your purchase shows as pending or was
                not activated, contact support with your receipt number and
                payment reference before paying again.
              </li>
              <li>
                Do not make a second payment for the same purchase until the
                first transaction&rsquo;s status is confirmed — this avoids
                duplicate charges.
              </li>
              <li>
                A payment notification or screenshot alone does not confirm
                activation; verification by RayuCode or the payment provider is
                what activates your purchase.
              </li>
            </ul>
          </section>

          <section id="section-7" className={s.section} aria-labelledby="section-7-title">
            <h2 id="section-7-title">
              <span className={s.num}>7.</span>
              <span>Disputes and Chargebacks</span>
            </h2>
            <ul className={s.list}>
              <li>
                Please contact support first — most payment issues are resolved
                faster directly than through a bank dispute.
              </li>
              <li>
                For card purchases, disputes and chargebacks are handled through
                Dodo Payments as merchant of record. If a dispute is filed, the
                related plan access or credits may be suspended while it is
                reviewed, and reversed if the dispute succeeds.
              </li>
            </ul>
          </section>

          <section id="section-8" className={s.section} aria-labelledby="section-8-title">
            <h2 id="section-8-title">
              <span className={s.num}>8.</span>
              <span>Contact Us</span>
            </h2>
            <p>
              To request a refund or report a payment issue, contact support
              with your receipt number and payment reference:
            </p>
            <div className={s.contact}>
              <p>RayuCode Support</p>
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
                  <a href="mailto:rayucode@gmail.com" className={s.link}>
                    rayucode@gmail.com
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
            This policy is published as part of RayuCode&rsquo;s payment terms.
            See also the{' '}
            <a href="/terms" className={s.link}>Local Payment Terms</a>{' '}
            and the{' '}
            <a href="/privacy" className={s.link}>Privacy Policy</a>.
          </p>
        </article>
      </div>
    </div>
  )
}