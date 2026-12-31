'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Activity, ArrowRight, Download, LayoutDashboard } from 'lucide-react'
import { useViewer } from '@/components/app/useViewer'
import { useRelayLang } from '../components/relayLang'
import styles from './BlueHero.module.css'

/**
 * Homepage hero.
 *
 * Headline and copy sit on a full-bleed Blue Aurora stage with one crossed X
 * aurora behind them; the supplied planner → workers artwork
 * (public/media/agent-to-workers.webp) sits in the right column, aligned to the
 * shared 1200px content gutter and vertically centered on desktop, then stacks
 * centered under the copy below 960px. Light mode swaps in the transparent
 * cutout (public/media/agent-to-workers-light.webp) so the dark stage never
 * shows as a panel. Layout, type, motion and controls live in the CSS module —
 * no legacy `.bh-*` selector is reused. The section keeps the original
 * `bh-hero-title` anchor semantics.
 */
export default function BlueHero() {
  const [lang] = useRelayLang()
  const viewer = useViewer()
  const signedIn = viewer !== null
  const km = lang === 'km'
  const artAlt = km
    ? 'រូបរ៉ូបូតអ្នករៀបចំផែនការពណ៌ខៀវភ្លឺថ្លា ភ្ជាប់ដោយខ្សែពន្លឺទៅរូបរ៉ូបូតកម្មករតូចជាងបីនៅខាងស្តាំ។'
    : 'A glossy blue planner robot connected by glowing light trails to three smaller worker robots on the right.'
  return (
    <section className={styles.hero} aria-labelledby="bh-hero-title">
      <div className={styles.heroAurora} aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.copy}>
          <h1 id="bh-hero-title" className={styles.title}>
            <span className={styles.titleLine}>
              {km ? (
                <>
                  ដាក់មួយ Prompt <br />
                  AI មេរៀបចំផែនការ
                </>
              ) : (
                'One model plans.'
              )}
            </span>
            <span className={styles.titleLine}>
              {km ? (
                <em className={styles.builds}>ហើយបញ្ជាឱ្យ AI កូនជាច្រើនធ្វើការរួមគ្នា</em>
              ) : (
                <>
                  A swarm <em className={styles.builds}>builds.</em>
                </>
              )}
            </span>
          </h1>

          <p className={styles.lead}>
            {km ? (
              <>
                <span className={styles.brandword}>រាយុកូដ</span> ជាអ្នកជំនួយសរសេរកូដសម្រាប់ប្រើក្នុង Terminal,
                VS Code និងកម្មវិធីលើកុំព្យូទ័រ។ ម៉ូដែលមួយរៀបចំផែនការ ហើយក្រុមភ្នាក់ងារធ្វើការស្របគ្នានៅពេលអាចបែងចែកការងារបាន។
                អ្នកអាចពិនិត្យ និងអនុម័តការកែប្រែទាំងអស់ក្នុងពេលតែមួយ។
              </>
            ) : (
              <>
                <span className={styles.brandword}>RayuCode</span> is the coding agent for your
                terminal, VS Code and desktop. One model plans the work, workers build in parallel only
                when the job divides cleanly, and every change comes back as a diff you review and
                approve.
              </>
            )}
          </p>

          <div className={styles.actions}>
            {signedIn ? (
              <>
                <Link className={`${styles.cta} ${styles.ctaPrimary}`} href="/dashboard">
                  <LayoutDashboard size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{km ? 'ផ្ទាំងគ្រប់គ្រង' : 'Dashboard'}</span>
                </Link>
                <Link className={`${styles.cta} ${styles.ctaSecondary}`} href="/dashboard/usage">
                  <Activity size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{km ? 'ការប្រើប្រាស់' : 'Usage'}</span>
                </Link>
              </>
            ) : (
              <>
                <Link className={`${styles.cta} ${styles.ctaPrimary}`} href="/download">
                  <Download size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{km ? 'ទាញយក Rayu' : 'Download Rayu'}</span>
                </Link>
                <Link className={`${styles.cta} ${styles.ctaSecondary}`} href="/docs">
                  <span>{km ? 'អានឯកសារ' : 'Read the docs'}</span>
                </Link>
              </>
            )}
          </div>

          <ul
            className={styles.quietLinks}
            aria-label={km ? 'វិធីផ្សេងទៀតដើម្បីស្វែងយល់ពី រាយុកូដ' : 'More ways to explore Rayu Code'}
          >
            {signedIn && (
              <li>
                <Link className={styles.quietLink} href="/docs">
                  {km ? 'អានឯកសារ' : 'Read the docs'}
                  <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                </Link>
              </li>
            )}
            <li>
              <Link className={styles.quietLink} href="/plans">
                {km ? 'មើលកញ្ចប់តម្លៃ' : 'See plans'}
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
              </Link>
            </li>
            <li>
              <Link className={styles.quietLink} href="/models">
                {km ? 'រកមើលម៉ូដែល' : 'Browse models'}
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className={styles.art}>
        <Image
          className={styles.artImage}
          src="/media/agent-to-workers.webp"
          alt={artAlt}
          width={1774}
          height={887}
          sizes="(max-width: 959px) 180vw, 60vw"
          preload
          unoptimized
        />
        <Image
          className={`${styles.artImage} ${styles.artImageLight}`}
          src="/media/agent-to-workers-light.webp"
          alt={artAlt}
          width={1774}
          height={887}
          sizes="(max-width: 959px) 180vw, 60vw"
          unoptimized
        />
      </div>
    </section>
  )
}
