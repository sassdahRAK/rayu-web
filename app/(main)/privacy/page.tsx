import Glyph from '../_home/Glyph'
import s from '../terms/terms.module.css'

const EFFECTIVE_DATE = '13 November 2026'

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

export default function PrivacyPage() {
  return (
    <div className={`c ${s.page}`}>
      <header className={s.head}>
        <span className="label"><Glyph />Legal</span>
        <h1 className="d-lg">RayuCode — Privacy Policy</h1>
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
            This policy explains what information RayuCode collects when you use
            rayucode.com and the RayuCode CLI, how we use it, and the choices you
            have. It applies to all RayuCode plans, credit purchases, and
            payment methods.
          </p>

          <section id="section-1" className={s.section} aria-labelledby="section-1-title">
            <h2 id="section-1-title">
              <span className={s.num}>1.</span>
              <span>Overview</span>
            </h2>
            <p>
              RayuCode provides AI coding tools and model access through
              subscriptions and pay-as-you-go credits. To operate the service we
              need a small amount of account information, records of your
              purchases, and usage measurements for billing. We collect only what
              the service needs, and we do not sell your personal information.
            </p>
          </section>

          <section id="section-2" className={s.section} aria-labelledby="section-2-title">
            <h2 id="section-2-title">
              <span className={s.num}>2.</span>
              <span>Information We Collect</span>
            </h2>
            <ul className={s.list}>
              <li>
                <strong>Account information.</strong> When you sign in with
                Google, we receive your name, email address, and profile picture
                from Google, plus a Google account identifier used to recognize
                you on return visits.
              </li>
              <li>
                <strong>Purchase records.</strong> Plan and credit purchases,
                amounts, discounts, payment method, payment references, receipts,
                and subscription periods. Card details are handled by our payment
                providers, not by RayuCode (see section 4).
              </li>
              <li>
                <strong>Usage data.</strong> Credit consumption and model usage
                measurements needed to meter pay-as-you-go billing and enforce
                plan limits.
              </li>
              <li>
                <strong>Technical data.</strong> Session tokens and basic
                device/browser information needed to keep you signed in and to
                protect the service against abuse.
              </li>
            </ul>
          </section>

          <section id="section-3" className={s.section} aria-labelledby="section-3-title">
            <h2 id="section-3-title">
              <span className={s.num}>3.</span>
              <span>How We Use Your Information</span>
            </h2>
            <ul className={s.list}>
              <li>To create and maintain your account and authenticate sign-ins.</li>
              <li>
                To process purchases, activate plans, grant credits, and issue
                receipts.
              </li>
              <li>
                To meter usage, enforce plan limits, and calculate billing
                accurately.
              </li>
              <li>
                To provide support, investigate payment issues, and respond to
                your requests.
              </li>
              <li>
                To detect fraud and abuse, and to keep the service secure and
                reliable.
              </li>
              <li>
                To comply with legal obligations, including financial
                record-keeping.
              </li>
            </ul>
          </section>

          <section id="section-4" className={s.section} aria-labelledby="section-4-title">
            <h2 id="section-4-title">
              <span className={s.num}>4.</span>
              <span>Payments and Payment Providers</span>
            </h2>
            <p>
              Payments are processed by third-party providers. RayuCode never
              receives or stores your full card number.
            </p>
            <ul className={s.list}>
              <li>
                <strong>Local payments (Cambodia).</strong> KHQR payments are
                processed through ABA Bank&rsquo;s payment network. We keep a
                record of the payment reference and amount needed to verify and
                activate your purchase.
              </li>
              <li>
                <strong>International card payments.</strong> Card checkout is
                operated by Dodo Payments, which acts as the merchant of record.
                Dodo Payments collects and processes your card and billing
                details under its own privacy policy, and handles tax, invoicing,
                refunds, and disputes for those purchases. We receive payment
                confirmation and limited transaction details (such as the payment
                reference and amount) needed to activate your purchase.
              </li>
            </ul>
          </section>

          <section id="section-5" className={s.section} aria-labelledby="section-5-title">
            <h2 id="section-5-title">
              <span className={s.num}>5.</span>
              <span>AI Inputs and Outputs</span>
            </h2>
            <p>
              When you use RayuCode&rsquo;s AI features, the prompts, code, and
              context you submit are transmitted to the AI model services that
              generate the response, and the responses are returned to you. This
              processing is necessary to provide the feature you requested.
              Usage measurements derived from these requests (such as token
              counts) are used for billing. Do not submit information you do not
              want processed by an AI service.
            </p>
          </section>

          <section id="section-6" className={s.section} aria-labelledby="section-6-title">
            <h2 id="section-6-title">
              <span className={s.num}>6.</span>
              <span>How Information Is Shared</span>
            </h2>
            <ul className={s.list}>
              <li>
                <strong>Service providers.</strong> Payment providers (ABA, Dodo
                Payments), authentication (Google), and infrastructure providers
                that host and operate the service, each only to the extent needed
                to perform their function.
              </li>
              <li>
                <strong>Legal requirements.</strong> Where required by law,
                regulation, or valid legal process.
              </li>
              <li>
                <strong>Business transfers.</strong> In connection with a merger,
                acquisition, or sale of assets, subject to this policy.
              </li>
            </ul>
            <p>
              We do not sell your personal information, and we do not share it
              with advertisers.
            </p>
          </section>

          <section id="section-7" className={s.section} aria-labelledby="section-7-title">
            <h2 id="section-7-title">
              <span className={s.num}>7.</span>
              <span>Data Retention and Security</span>
            </h2>
            <ul className={s.list}>
              <li>
                Account information is kept while your account is active.
                Purchase and receipt records are retained as long as needed for
                accounting, tax, and dispute resolution, and as required by law.
              </li>
              <li>
                We use reasonable technical and organizational measures to
                protect your information, including encrypted connections and
                access controls. No method of transmission or storage is
                completely secure, and we cannot guarantee absolute security.
              </li>
            </ul>
          </section>

          <section id="section-8" className={s.section} aria-labelledby="section-8-title">
            <h2 id="section-8-title">
              <span className={s.num}>8.</span>
              <span>Cookies and Sessions</span>
            </h2>
            <p>
              RayuCode uses session storage and similar technologies to keep you
              signed in and to remember checkout state (for example, resuming
              payment confirmation after you return from a hosted checkout
              page). These are used for the functioning of the service, not for
              advertising.
            </p>
          </section>

          <section id="section-9" className={s.section} aria-labelledby="section-9-title">
            <h2 id="section-9-title">
              <span className={s.num}>9.</span>
              <span>Your Rights and Choices</span>
            </h2>
            <ul className={s.list}>
              <li>
                You may request access to, correction of, or deletion of your
                account information by contacting support. Some records (such as
                receipts) may need to be retained where the law requires it.
              </li>
              <li>
                You can stop using the service at any time; subscriptions do not
                renew automatically, so no further payment is taken unless you
                choose to purchase again.
              </li>
              <li>
                Where applicable law grants additional rights (such as data
                portability or objection), you may exercise them by contacting
                support.
              </li>
            </ul>
          </section>

          <section id="section-10" className={s.section} aria-labelledby="section-10-title">
            <h2 id="section-10-title">
              <span className={s.num}>10.</span>
              <span>Changes to This Policy</span>
            </h2>
            <p>
              We may update this policy from time to time. The effective date at
              the top of this page shows when it was last revised. Material
              changes will be communicated through the website or by other
              reasonable means.
            </p>
          </section>

          <section id="section-11" className={s.section} aria-labelledby="section-11-title">
            <h2 id="section-11-title">
              <span className={s.num}>11.</span>
              <span>Contact Us</span>
            </h2>
            <p>
              For privacy questions or requests about your information, contact:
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
            By using RayuCode, you acknowledge that you have read this privacy
            policy.
          </p>
        </article>
      </div>
    </div>
  )
}