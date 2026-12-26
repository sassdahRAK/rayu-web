import JsonLd from '@/components/JsonLd'
import { loadPublicPlans } from '@/lib/publicFacts'
import { getSoftwareApplicationSchema } from '@/lib/structured-data'
import PlansView from './PlansView'

export const revalidate = 300

/**
 * The plans are in the HTML, so that prices are there before any JavaScript runs,
 * and for readers that never run it: most AI crawlers. The view then loads the
 * plans of the visitor, which can have private ones.
 */
export default async function PlansPage() {
  const plans = await loadPublicPlans()
  return (
    <>
      <JsonLd schema={getSoftwareApplicationSchema(plans)} />
      <PlansView initialPlans={plans} />
    </>
  )
}
