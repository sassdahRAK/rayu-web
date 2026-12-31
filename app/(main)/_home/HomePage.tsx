/**
 * The `/` homepage.
 *
 * `app/(main)/page.tsx` fetches the live catalog, plans, testimonials, FAQ
 * answers and the changelog version and passes the same `HomeData` shape; this
 * file only composes the approved Blue Aurora sections in order. Header and
 * footer chrome come from SiteChrome; hero art comes from BlueHero.
 *
 * Honesty rules kept: credit rates, prices, plan names, FAQ answers and
 * testimonials come only from `data`, mocked demo scenes are labelled as
 * illustrative, and testimonials render only when the API returns real ones.
 */
import BlueHero from './BlueHero'
import HomeReveal from './HomeReveal'
import ModelTiltCards from './ModelTiltCards'
import RequestTransform from './RequestTransform'
import SurfaceDeck from './SurfaceDeck'
import HomeFaq from './HomeFaq'
import {
  ClosingSection,
  EventsSection,
  PlansSection,
  TestimonialsSection,
  ToolkitSection,
} from './HomeSections'
import type { HomeData } from './data'
import './blue-home.css'
import s from './sections.module.css'

/** Seeded preview rows say so in their role; never show them as real proof. */
const PREVIEW_QUOTE = /preview placeholder|not a real quote/i

export default function HomePage({ data }: { data: HomeData }) {
  const { models, plans, version, usingDefaults, faq, faqKm } = data
  const testimonials = data.testimonials.filter((t) => !PREVIEW_QUOTE.test(t.authorRole ?? ''))

  return (
    <div className="bh-page">
      <BlueHero />
      <div className={s.aurora} id="home-aurora">
        <HomeReveal rootId="home-aurora" />
        <ModelTiltCards models={models} usingDefaults={usingDefaults} />
        <RequestTransform />
        <SurfaceDeck />
        <ToolkitSection />
        <PlansSection plans={plans} usingDefaults={usingDefaults} />
        <EventsSection />
        <TestimonialsSection testimonials={testimonials} />
        <HomeFaq entries={faq} entriesKm={faqKm} />
        <ClosingSection version={version} />
      </div>
    </div>
  )
}
