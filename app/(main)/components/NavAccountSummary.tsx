'use client'

import { formatNavCredits, type NavAccountSummary } from '@/lib/navAccountSummary'
import type { ChromeText } from './relayLang'
import styles from './NavAccountSummary.module.css'

/** Compact plan + remaining-credit readout for the account and Plans popovers. */
export default function NavAccountSummaryView({
  summary,
  text,
  km,
  className = '',
}: {
  summary: NavAccountSummary
  text: ChromeText
  km: boolean
  className?: string
}) {
  const kmAttr = km ? { lang: 'km' as const } : {}
  const showCredits = summary.creditsRemaining !== null
  const showExtra = summary.extraCredits !== null && summary.extraCredits > 0
  if (!summary.planName && !showCredits && !showExtra) return null

  return (
    <div className={`${styles.summary}${className ? ` ${className}` : ''}`}>
      {summary.planName && (
        <span className={styles.plan} {...kmAttr}>
          {summary.planName}
        </span>
      )}
      {(showCredits || showExtra) && (
        <span className={styles.credits}>
          {showCredits && (
            <span className={styles.item}>
              <small className={styles.label} {...kmAttr}>
                {text.creditsLeft}
              </small>
              <b className={styles.value}>{formatNavCredits(summary.creditsRemaining as number)}</b>
            </span>
          )}
          {showExtra && (
            <span className={styles.item}>
              <small className={styles.label} {...kmAttr}>
                {text.extraCredits}
              </small>
              <b className={styles.value}>{formatNavCredits(summary.extraCredits as number)}</b>
            </span>
          )}
        </span>
      )}
    </div>
  )
}
