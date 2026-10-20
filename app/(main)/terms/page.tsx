import {
  LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE,
  LOCAL_PAYMENT_TERMS_TITLE,
  LOCAL_PAYMENT_TERMS_VERSION,
} from '@/lib/terms'

export default function TermsPage() {
  return (
    <div className="relative z-[2] mx-auto max-w-[960px] px-10 py-16">
      <article className="relative z-10">
        <h1 className="text-[1.75rem] sm:text-[2.25rem] font-black font-['Orbitron',sans-serif] text-white mt-4 mb-6 border-b border-[var(--border)] pb-2 tracking-[-0.02em] leading-tight">
          {LOCAL_PAYMENT_TERMS_TITLE}
        </h1>

        <p className="text-base leading-[1.7] text-[var(--text)] mb-5 font-['Inter',sans-serif]">
          <strong>Effective date:</strong> {LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE}
          {' · '}
          <strong>Version:</strong>{' '}
          <span className="font-mono">{LOCAL_PAYMENT_TERMS_VERSION}</span>
        </p>

        <p className="text-base leading-[1.7] text-[var(--text)] mb-5 font-['Inter',sans-serif]">
          These terms apply to subscriptions purchased through local payment methods,
          including KHQR, on RayuCode.
        </p>

        <h2 className="text-[1.6rem] font-bold font-['Orbitron',sans-serif] text-[var(--green)] mt-10 mb-4">
          1. Payment and Activation
        </h2>
        <ul className="pl-6 mb-5 list-disc">
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Payments must be completed using the local payment methods offered at
            checkout, including KHQR where available.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            A subscription is activated after RayuCode verifies the payment successfully.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Customers must pay the amount displayed at checkout. The applicable plan,
            discounts, and promotional codes will be shown before payment confirmation.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            A receipt will be issued after successful payment verification.
          </li>
        </ul>

        <h2 className="text-[1.6rem] font-bold font-['Orbitron',sans-serif] text-[var(--green)] mt-10 mb-4">
          2. Subscription Renewal — No Automatic Renewal
        </h2>
        <p className="text-base leading-[1.7] text-[var(--text)] mb-5 font-['Inter',sans-serif]">
          <strong>
            RayuCode subscriptions purchased through local payment methods do not renew
            automatically.
          </strong>
        </p>
        <ul className="pl-6 mb-5 list-disc">
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Your subscription remains active for the period specified in your receipt or
            subscription details.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            When your subscription expires, you must manually renew it to continue using
            paid subscription benefits.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            To renew, visit RayuCode, select your preferred subscription plan again, and
            complete a new payment using an available local payment method.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            No automatic payment will be initiated when your subscription expires.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            You are responsible for renewing your subscription before or after expiration,
            depending on when you wish to continue using paid features.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            If you do not renew, paid subscription benefits may be suspended or become
            unavailable after the subscription expires, according to RayuCode&rsquo;s
            service rules.
          </li>
        </ul>

        <h2 className="text-[1.6rem] font-bold font-['Orbitron',sans-serif] text-[var(--green)] mt-10 mb-4">
          3. Promotional Codes and Discounts
        </h2>
        <ul className="pl-6 mb-5 list-disc">
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Promotional codes must be valid and applied during checkout.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Discounts are subject to the applicable promotion&rsquo;s terms, eligibility
            requirements, and expiration date.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            A promotional discount applies only to the transaction for which it was
            accepted, unless the promotion explicitly states otherwise.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Unless explicitly stated, a promotional discount does not guarantee the same
            price for future renewals.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            RayuCode may reject invalid, expired, or ineligible promotional codes.
          </li>
        </ul>

        <h2 className="text-[1.6rem] font-bold font-['Orbitron',sans-serif] text-[var(--green)] mt-10 mb-4">
          4. Credits and Usage
        </h2>
        <ul className="pl-6 mb-5 list-disc">
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Credits are granted after successful payment verification, according to the
            selected plan and receipt.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Credits are used to access eligible RayuCode AI services and features.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Credit usage, validity, monthly resets, and expiration are subject to the
            credit policy displayed by RayuCode.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Subscription expiration may affect access to paid features, even if some
            unused credits remain, as specified in the applicable plan and credit policy.
          </li>
        </ul>

        <h2 className="text-[1.6rem] font-bold font-['Orbitron',sans-serif] text-[var(--green)] mt-10 mb-4">
          5. Payment Verification and Failed Payments
        </h2>
        <ul className="pl-6 mb-5 list-disc">
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            A payment is considered successful only after it has been verified by RayuCode
            or its payment provider.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            A screenshot or payment notification alone does not guarantee subscription
            activation.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            If money has been deducted but your subscription is not activated, contact
            support with your receipt number and payment reference.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Do not make another payment until you have checked the transaction status or
            contacted support, where reasonably possible.
          </li>
        </ul>

        <h2 className="text-[1.6rem] font-bold font-['Orbitron',sans-serif] text-[var(--green)] mt-10 mb-4">
          6. Refunds and Payment Disputes
        </h2>
        <ul className="pl-6 mb-5 list-disc">
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Refund requests are reviewed according to RayuCode&rsquo;s published refund
            policy and applicable law.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Duplicate payments, incorrectly processed transactions, and verified payment
            errors may be investigated.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Contact support and provide your receipt number and payment reference when
            reporting a payment issue.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Nothing in these terms removes any rights or remedies that cannot legally be
            excluded under applicable law.
          </li>
        </ul>

        <h2 className="text-[1.6rem] font-bold font-['Orbitron',sans-serif] text-[var(--green)] mt-10 mb-4">
          7. Receipts and Transaction Records
        </h2>
        <ul className="pl-6 mb-5 list-disc">
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Each verified transaction receives a unique receipt number.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Receipts record relevant transaction details, which may include the selected
            plan, payment amount, discount, credits granted, payment method, payment
            reference, and subscription period.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            The receipt records the transaction completed; it does not mean that future
            renewals have been scheduled.
          </li>
        </ul>

        <h2 className="text-[1.6rem] font-bold font-['Orbitron',sans-serif] text-[var(--green)] mt-10 mb-4">
          8. Changes to Plans and Pricing
        </h2>
        <ul className="pl-6 mb-5 list-disc">
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            The price and benefits applicable to a purchase are those confirmed at
            checkout, subject to applicable law.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            RayuCode may update its plans, features, or prices for future purchases.
          </li>
          <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
            Any changes to existing subscriptions will be handled in accordance with
            applicable terms and law.
          </li>
        </ul>

        <h2 className="text-[1.6rem] font-bold font-['Orbitron',sans-serif] text-[var(--green)] mt-10 mb-4">
          9. Contact and Support
        </h2>
        <p className="text-base leading-[1.7] text-[var(--text)] mb-5 font-['Inter',sans-serif]">
          For payment verification, subscription renewal, or billing questions, contact:
        </p>
        <div className="mb-5 rounded-lg border border-[var(--border)] bg-[var(--bg2)] p-5">
          <p className="text-base leading-[1.7] text-[var(--text)] mb-2 font-semibold">
            RayuCode Support
          </p>
          <ul className="pl-6 mb-0 list-disc">
            <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
              Telegram:{' '}
              <a
                href="https://t.me/rayucode"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--green)] no-underline border-b border-dashed border-[var(--green)] transition-opacity duration-200 hover:opacity-80"
              >
                https://t.me/rayucode
              </a>
            </li>
            <li className="mb-2 text-[var(--text)] text-base leading-[1.6]">
              Email:{' '}
              <a
                href="mailto:support@rayucode.com"
                className="text-[var(--green)] no-underline border-b border-dashed border-[var(--green)] transition-opacity duration-200 hover:opacity-80"
              >
                support@rayucode.com
              </a>
            </li>
            <li className="mb-0 text-[var(--text)] text-base leading-[1.6]">
              Website:{' '}
              <a
                href="https://rayucode.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--green)] no-underline border-b border-dashed border-[var(--green)] transition-opacity duration-200 hover:opacity-80"
              >
                https://rayucode.com
              </a>
            </li>
          </ul>
        </div>

        <p className="text-base leading-[1.7] text-[var(--text)] mb-5 font-['Inter',sans-serif]">
          By completing a local payment, you acknowledge that you have read and accepted
          these terms and conditions.
        </p>
      </article>
    </div>
  )
}
