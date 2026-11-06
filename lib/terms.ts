/**
 * Local Payment Terms — shared constants for the public /terms page, its
 * metadata, and the checkout acceptance gate.
 *
 * IMPORTANT: LOCAL_PAYMENT_TERMS_VERSION is duplicated on the backend in
 * `rayucode/rayu-backend/src/billing/receipt-branding.ts`. Receipts print that
 * backend version, while this page and the checkout checkbox communicate the
 * version published here. The two constants MUST be bumped together whenever
 * the terms change, otherwise a receipt can cite a version that does not
 * match the page it links to.
 */
export const LOCAL_PAYMENT_TERMS_VERSION = '2026-10-20'

export const LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE = '20 October 2026'

/**
 * Section titles, in order, for the /terms table of contents.
 *
 * Also the drift anchor for the support bot: `public/docs/21-policies.md` must
 * contain every title here (enforced by lib/supportBot/policy.test.ts), so a new
 * or renamed policy section cannot silently drop out of the bot's knowledge.
 */
export const LOCAL_PAYMENT_TERMS_SECTIONS = [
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

/** Canonical path for the terms page. */
export const LOCAL_PAYMENT_TERMS_PATH = '/terms'

/** Canonical absolute URL, used in metadata and legal cross-references. */
export const LOCAL_PAYMENT_TERMS_URL = `https://rayucode.com${LOCAL_PAYMENT_TERMS_PATH}`

/** Document title shown on the page and in metadata. */
export const LOCAL_PAYMENT_TERMS_TITLE =
  'RayuCode — Local Payment Terms and Conditions'
