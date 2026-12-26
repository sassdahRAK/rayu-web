import { pageMetadata } from '@/lib/pageMetadata'

export const metadata = pageMetadata({
  title: 'Plans and prices',
  description:
    'The free plan, plans for one person and plans for teams, with their prices and monthly credits. Pay by card, or with KHQR in Cambodia.',
  path: '/plans',
})

export default function PlansLayout({ children }: { children: React.ReactNode }) {
  return children
}
