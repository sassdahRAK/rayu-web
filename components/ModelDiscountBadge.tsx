'use client'

import { formatDiscountBadge } from '@/lib/modelDiscount'
import { useRelayLang } from '../app/(main)/components/relayLang'

export interface ModelDiscountBadgeProps {
  discountPercent?: number | null
  /**
   * `site`: uses the `(main)` design-system `.tag.g` token styles (light & dark).
   * `default`: Tailwind emerald badge matching dashboard and admin cards/tables.
   */
  variant?: 'default' | 'site'
  className?: string
}

/** Reusable discount pill (e.g. "20% off"). Renders nothing when 0 or missing. */
export function ModelDiscountBadge({
  discountPercent,
  variant = 'default',
  className = '',
}: ModelDiscountBadgeProps) {
  const [uiLang] = useRelayLang()
  const label = formatDiscountBadge(discountPercent)
  if (!label) return null
  const pct = /^(\d+)% off$/.exec(label)
  const siteLabel = uiLang === 'km' && pct ? `បញ្ចុះ ${pct[1]}%` : label

  if (variant === 'site') {
    return (
      <span
        className={`tag g ${className}`.trim()}
        style={{ textTransform: 'none', whiteSpace: 'nowrap' }}
      >
        {siteLabel}
      </span>
    )
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap text-emerald-400 ${className}`.trim()}
    >
      {label}
    </span>
  )
}
