import { hasPaidBillingOption, isContactSalesPlan, isPrivatePlan, resolvePlanBillingOption, type Plan } from './plans'
import {
  FEATURES,
  LINKS,
  PLATFORMS,
  PRODUCT_ALIASES,
  PRODUCT_NAME,
  PRODUCT_SUMMARY,
  SAME_AS,
  SITE_URL,
} from './site'

/**
 * schema.org descriptions of RayuCode. Render them with `JsonLd`, never with
 * `next/script`: that one adds them with JavaScript, and most AI crawlers do not
 * run any.
 */

const ORGANIZATION_ID = `${SITE_URL}/#organization`

export function getOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: PRODUCT_NAME,
    alternateName: PRODUCT_ALIASES,
    description: PRODUCT_SUMMARY,
    url: SITE_URL,
    logo: `${SITE_URL}/rayucode-logo.png`,
    founder: { '@type': 'Person', name: 'Choeng Rayu' },
    location: { '@type': 'Country', name: 'Cambodia' },
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', url: LINKS.support },
    sameAs: SAME_AS,
  }
}

export function getWebsiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: PRODUCT_NAME,
    alternateName: PRODUCT_ALIASES,
    url: SITE_URL,
    inLanguage: 'en',
    publisher: { '@id': ORGANIZATION_ID },
  }
}

/** One offer for each plan that anyone can buy, at its live monthly price. */
function planOffers(plans: Plan[]) {
  return plans
    .filter((plan) => plan.availability === 'active' && !isPrivatePlan(plan) && !isContactSalesPlan(plan))
    .map((plan) => {
      const paid = hasPaidBillingOption(plan)
      const { option } = resolvePlanBillingOption(plan, 'monthly')
      const price = paid ? (option.priceCents / 100).toFixed(2) : '0'
      return {
        '@type': 'Offer',
        name: plan.name,
        category: paid ? 'subscription' : 'free',
        price,
        priceCurrency: 'USD',
        url: `${SITE_URL}/plans`,
        ...(paid && {
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price,
            priceCurrency: 'USD',
            billingDuration: option.intervalMonths,
            unitCode: 'MON',
          },
        }),
      }
    })
}

/** Without the live plans, only what is always true: it can be used for free. */
export function getSoftwareApplicationSchema(plans: Plan[] | null) {
  const offers = plans ? planOffers(plans) : []
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${SITE_URL}/#software`,
    name: PRODUCT_NAME,
    alternateName: PRODUCT_ALIASES,
    description: PRODUCT_SUMMARY,
    url: SITE_URL,
    image: `${SITE_URL}/og-image.png`,
    applicationCategory: 'DeveloperApplication',
    applicationSubCategory: 'AI coding agent',
    operatingSystem: PLATFORMS,
    downloadUrl: `${SITE_URL}/download`,
    softwareHelp: { '@type': 'CreativeWork', url: `${SITE_URL}/docs` },
    license: `${LINKS.engineSource}/blob/main/LICENSE`,
    featureList: FEATURES,
    inLanguage: 'en',
    publisher: { '@id': ORGANIZATION_ID },
    sameAs: SAME_AS,
    offers: offers.length > 0 ? offers : { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }
}

export function getFaqSchema(entries: { question: string; text: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${SITE_URL}/faq#faq`,
    url: `${SITE_URL}/faq`,
    inLanguage: 'en',
    about: { '@id': `${SITE_URL}/#software` },
    mainEntity: entries.map(({ question, text }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text },
    })),
  }
}

/** JSON that cannot end the script element it is written into. */
export function serializeJsonLd(schema: unknown): string {
  return JSON.stringify(schema).replace(/</g, '\\u003c')
}
