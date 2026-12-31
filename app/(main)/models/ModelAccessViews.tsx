'use client'

/**
 * Signed-in personal model views rendered inside the single /models catalog.
 *
 * All access state comes from the authenticated /me/entitlements response
 * (split via lib/modelAccess). Nothing here reads eligibility from the public
 * catalog, so these panels still work when the public catalog is unavailable.
 */
import { useMemo, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Copy,
  FileCheck2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import {
  modelAccessAction,
  modelAccessActionCopy,
  modelAccessStatusCopy,
  type ModelAccessModel,
  type ModelAccessStatus,
} from '@/lib/modelAccess'
import { capabilityKm, modelDescriptionKm } from './modelTextKm'
import { cardFloatDelay, useCardGridLive, useCardTilt } from './cardMotion'
import s from './models.module.css'

function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}k`
  return n.toLocaleString()
}

const RATE_LABEL_KM: Record<string, string> = {
  Input: 'បញ្ចូល',
  Output: 'បញ្ចេញ',
  Cache: 'ឃ្លាំងសម្ងាត់',
}

function noDescription(km: boolean): string {
  return km
    ? 'មិនទាន់មានការបោះពុម្ពការពិពណ៌នាម៉ូដែលនៅឡើយទេ។'
    : 'No model description has been published yet.'
}

export function PersonalModelsSkeleton({ km }: { km: boolean }) {
  return (
    <div
      className={s.pub}
      aria-busy="true"
      aria-label={km ? 'កំពុងផ្ទុកម៉ូដែលរបស់អ្នក' : 'Loading your models'}
    >
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className={s.pubSkeleton} />
      ))}
    </div>
  )
}

function NoSearchMatch({ km, totalCount, search }: { km: boolean; totalCount: number; search: string }) {
  return (
    <div className={`${s.empty} ${s.panelEmpty}`}>
      <h2>{km ? 'គ្មានម៉ូដែលត្រូវនឹងការស្វែងរករបស់អ្នកទេ' : 'No models match your search'}</h2>
      <p>
        {km
          ? `គ្មានអ្វីក្នុងកាតាឡុករបស់អ្នក (${totalCount} ម៉ូដែល) ត្រូវនឹង “${search.trim()}” ទេ។`
          : `Nothing in your catalog of ${totalCount} models matches “${search.trim()}”.`}
      </p>
    </div>
  )
}

function PersonalModelCard({
  m,
  index,
  km,
  copiedCode,
  onCopyCode,
  publicModelIds,
}: {
  m: ModelAccessModel
  index: number
  km: boolean
  copiedCode: string | null
  onCopyCode: (code: string) => void
  publicModelIds: ReadonlySet<string>
}) {
  const { ref: cardRef, onPointerMove, onPointerLeave, onPointerCancel } = useCardTilt<HTMLElement>()
  const description = m.description ?? noDescription(km)
  const displayedDescription = km ? modelDescriptionKm(description) : description
  const capabilities = [
    m.supportsReasoning && (km ? capabilityKm('Reasoning') : 'Reasoning'),
    m.supportsImage && (km ? capabilityKm('Vision') : 'Vision'),
    m.supportsTools && (km ? capabilityKm('Tools') : 'Tools'),
  ].filter(Boolean) as string[]
  return (
    <div
      className={s.modelCell}
      style={{ '--card-delay': cardFloatDelay(index) } as CSSProperties}
    >
      <article
        ref={cardRef}
        className={s.modelCard}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onPointerCancel={onPointerCancel}
      >
        <span className={s.cardGlare} aria-hidden="true" />
        <div className={s.cardTop}>
          <h3 className={s.cardTitle}>{m.label}</h3>
          <div className={s.cardBadges}>
            <ModelDiscountBadge discountPercent={m.discountPercent} variant="site" />
            {m.creditMultiplier !== 1 && (
              <span className={s.multiplier}>{m.creditMultiplier}×</span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onCopyCode(m.code)}
          aria-label={km ? `ចម្លង ID ម៉ូដែល ${m.code}` : `Copy model ID ${m.code}`}
          className={s.codeCopy}
        >
          <code>{m.code}</code>
          {copiedCode === m.code ? (
            <Check size={13} aria-hidden />
          ) : (
            <Copy size={13} aria-hidden />
          )}
        </button>
        <p className={s.cardDesc}>{displayedDescription}</p>

        <div className={s.cardRates}>
          {(
            [
              ['Input', m.creditPricePer1M.input],
              ['Output', m.creditPricePer1M.output],
              ['Cache', m.creditPricePer1M.cacheRead],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className={s.cardRate}>
              <div className={s.cardRateLabel}>
                {km ? (RATE_LABEL_KM[label] ?? label) : label}
              </div>
              <div className={s.cardRateVal}>
                {compact(value)} {km ? 'ឥណទាន' : 'credits'} / 1M
              </div>
            </div>
          ))}
        </div>

        <div className={s.cardTags}>
          {m.contextWindow != null && (
            <span className={s.cardTag}>
              {compact(m.contextWindow)} {km ? 'បរិបទ' : 'context'}
            </span>
          )}
          {m.maxInputTokens != null && m.maxInputTokens !== m.contextWindow && (
            <span className={s.cardTag}>
              {compact(m.maxInputTokens)} {km ? 'បញ្ចូលអតិបរមា' : 'max in'}
            </span>
          )}
          {m.maxOutputTokens != null && (
            <span className={s.cardTag}>
              {compact(m.maxOutputTokens)} {km ? 'បញ្ចេញអតិបរមា' : 'max out'}
            </span>
          )}
          {capabilities.map((label) => (
            <span key={label} className={s.cardTag}>
              {label}
            </span>
          ))}
          {m.requiresPolicy && (
            <Link
              href={`/dashboard/models/request/${encodeURIComponent(m.code)}`}
              className={`${s.cardTag} ${s.policyTag}`}
            >
              {km ? `គោលការណ៍ v${m.policyVersion ?? 1}` : `Policy v${m.policyVersion ?? 1}`}
            </Link>
          )}
        </div>

        <div className={s.cardFoot}>
          <span className={`${s.statusPill} ${s.statusAllow}`}>
            {km ? 'សកម្ម' : 'Active'}
          </span>
          {publicModelIds.has(m.code) && (
            <Link
              href={`/models/${encodeURIComponent(m.code)}`}
              className={s.cardLink}
            >
              {km ? 'មើលព័ត៌មានលម្អិត API →' : 'View API details →'}
            </Link>
          )}
        </div>
      </article>
    </div>
  )
}

interface MyModelsPanelProps {
  models: ModelAccessModel[]
  totalCount: number
  search: string
  km: boolean
  publicModelIds: ReadonlySet<string>
  hasRestricted: boolean
  onShowRestricted: () => void
}

/**
 * "My models" — the active hosted models this account can use right now.
 * Preserves the signed-in dashboard metadata: credit prices, copyable model
 * code, context/capability tags, discount badge and policy links.
 */
export function MyModelsPanel({
  models,
  totalCount,
  search,
  km,
  publicModelIds,
  hasRestricted,
  onShowRestricted,
}: MyModelsPanelProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const gridLive = useCardGridLive(gridRef, totalCount !== 0 && models.length > 0)

  function copyCode(code: string) {
    void navigator.clipboard.writeText(code)
    setCopiedCode(code)
    setTimeout(() => setCopiedCode(null), 2000)
  }

  if (totalCount === 0) {
    return (
      <div className={`${s.empty} ${s.panelEmpty}`}>
        <h2>{km ? 'គ្មានម៉ូដែលបង្ហោះនៅក្នុងកញ្ចប់របស់អ្នកទេ' : 'No hosted models on your plan'}</h2>
        <p>
          {km
            ? 'ម៉ូដែលបង្ហោះមកជាមួយកញ្ចប់បង់ប្រាក់។ ដំឡើងកញ្ចប់ ដើម្បីបើកកាតាឡុក ឬប្រើកូនសោអ្នកផ្គត់ផ្គង់ផ្ទាល់ខ្លួនជាមួយ API key។'
            : 'Hosted models come with a paid plan. Upgrade to unlock the catalog, or use your own provider keys with an API key.'}
        </p>
        <div className={s.emptyActs}>
          <Link className={s.btnPrimary} href="/dashboard/plan">
            {km ? 'មើលកញ្ចប់តម្លៃ' : 'View plans'}
          </Link>
        </div>
      </div>
    )
  }

  if (models.length === 0) {
    if (search.trim() !== '') {
      return <NoSearchMatch km={km} totalCount={totalCount} search={search} />
    }
    return (
      <div className={`${s.empty} ${s.panelEmpty}`}>
        <h2>{km ? 'មិនទាន់មានម៉ូដែលសកម្មនៅក្នុងកញ្ចប់របស់អ្នកទេ' : 'No active models on your plan yet'}</h2>
        <p>
          {km
            ? 'កញ្ចប់របស់អ្នកមិនទាន់រួមមានម៉ូដែលសកម្មទេ។ ពិនិត្យម៉ូដែលមានកំណត់ដែលអ្នកអាចស្នើសុំ ឬមើលកញ្ចប់តម្លៃដើម្បីដំឡើង។'
            : 'Your plan does not include any active hosted models yet. Check the restricted models you can request, or view plans to upgrade.'}
        </p>
        <div className={s.emptyActs}>
          {hasRestricted && (
            <button type="button" className={s.btnSecondary} onClick={onShowRestricted}>
              {km ? 'មើលម៉ូដែលមានកំណត់' : 'View restricted models'}
            </button>
          )}
          <Link className={s.btnPrimary} href="/dashboard/plan">
            {km ? 'មើលកញ្ចប់តម្លៃ' : 'View plans'}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div ref={gridRef} className={s.modelGrid} data-live={gridLive ? 'true' : 'false'}>
      {models.map((m, index) => (
        <PersonalModelCard
          key={m.code}
          m={m}
          index={index}
          km={km}
          copiedCode={copiedCode}
          onCopyCode={copyCode}
          publicModelIds={publicModelIds}
        />
      ))}
    </div>
  )
}

function restrictedStatusPill(status: ModelAccessStatus | undefined, km: boolean) {
  const copy = modelAccessStatusCopy(status ?? 'restricted')
  const label = km ? copy.km : copy.en
  if (status === 'policy_acceptance_required') {
    return (
      <span className={`${s.statusPill} ${s.statusAllow}`}>
        <FileCheck2 size={10} aria-hidden /> {label}
      </span>
    )
  }
  if (status === 'identity_verification_required') {
    return (
      <span className={`${s.statusPill} ${s.statusInfo}`}>
        <ShieldCheck size={10} aria-hidden /> {label}
      </span>
    )
  }
  if (status === 'request_pending') {
    return (
      <span className={`${s.statusPill} ${s.statusInfo}`}>
        <Clock size={10} aria-hidden /> {label}
      </span>
    )
  }
  if (status === 'request_rejected' || status === 'denied') {
    return (
      <span className={`${s.statusPill} ${s.statusDanger}`}>
        <AlertTriangle size={10} aria-hidden /> {label}
      </span>
    )
  }
  return (
    <span className={`${s.statusPill} ${s.statusWarn}`}>
      <Lock size={10} aria-hidden /> {label}
    </span>
  )
}

function lockedBannerCopy(model: ModelAccessModel, km: boolean) {
  const status = model.accessStatus
  const version = model.policyVersion ? ` (v${model.policyVersion})` : ''
  if (status === 'policy_acceptance_required') {
    return {
      title: km
        ? `ត្រូវការទទួលយកគោលការណ៍សម្រាប់ ${model.label}`
        : `Policy acceptance required for ${model.label}`,
      body: km
        ? `អ្នកត្រូវបានផ្តល់សិទ្ធិប្រើ ${model.code} ប៉ុន្តែត្រូវពិនិត្យ និងទទួលយកគោលការណ៍ប្រើប្រាស់សកម្ម${version} ជាមុនសិន។`
        : `You have been granted access to ${model.code}, but you must review and accept the active usage policy${version} before using this model.`,
      action: km ? 'ពិនិត្យ និងទទួលយកគោលការណ៍' : 'Review & Accept Policy',
    }
  }
  if (status === 'identity_verification_required') {
    return {
      title: km
        ? `ត្រូវការផ្ទៀងផ្ទាត់អត្តសញ្ញាណសម្រាប់ ${model.label}`
        : `Identity verification required for ${model.label}`,
      body: km
        ? `កញ្ចប់របស់អ្នករួមមានសិទ្ធិប្រើ ${model.code}។ បំពេញការផ្ទៀងផ្ទាត់អត្តសញ្ញាណម្តង និងទទួលយកគោលការណ៍ប្រើប្រាស់ ដើម្បីបើកដំណើរការ។`
        : `Your active plan includes access to ${model.code}. Complete one-time identity verification and accept the usage policy to activate it.`,
      action: km ? 'ផ្ទៀងផ្ទាត់អត្តសញ្ញាណ និងបើកដំណើរការ' : 'Verify Identity & Activate',
    }
  }
  if (status === 'request_pending') {
    return {
      title: km
        ? `សំណើចូលប្រើកំពុងរង់ចាំពិនិត្យសម្រាប់ ${model.label}`
        : `Access request pending review for ${model.label}`,
      body: km
        ? `សំណើរបស់អ្នកដើម្បីប្រើ ${model.code} ត្រូវបានដាក់ស្នើ ហើយកំពុងរង់ចាំអ្នកគ្រប់គ្រងពិនិត្យការផ្ទៀងផ្ទាត់អត្តសញ្ញាណរបស់អ្នក។`
        : `Your request to use ${model.code} has been submitted and is waiting for an administrator to review your identity verification.`,
      action: km ? 'មើលស្ថានភាពសំណើ' : 'View Request Status',
    }
  }
  if (status === 'request_rejected') {
    return {
      title: km
        ? `សំណើចូលប្រើត្រូវបានបដិសេធសម្រាប់ ${model.label}`
        : `Access request declined for ${model.label}`,
      body: km
        ? `សំណើរបស់អ្នកសម្រាប់ ${model.code} ត្រូវបានបដិសេធ។ អ្នកអាចពិនិត្យមើលមូលហេតុ និងស្នើសុំម្តងទៀតនៅក្នុងទំព័រសំណើ។`
        : `Your request to use ${model.code} was declined. Review the reason and re-apply on the request page.`,
      action: km ? 'ស្នើសុំការចូលប្រើម្តងទៀត' : 'Re-apply for Access',
    }
  }
  if (status === 'plan_required') {
    return {
      title: km
        ? `ត្រូវការកញ្ចប់តម្លៃសម្រាប់ ${model.label}`
        : `Plan required for ${model.label}`,
      body: km
        ? `កញ្ចប់តម្លៃដែលមានសិទ្ធិត្រូវការសម្រាប់ ${model.code}។ មើលកញ្ចប់តម្លៃ ដើម្បីដំឡើង ឬបន្ថែមឥណទាន។`
        : `${model.code} requires an eligible RayuCode subscription plan or top-up balance. View plans to upgrade or add credit.`,
      action: km ? 'មើលកញ្ចប់តម្លៃ' : 'View Plans',
    }
  }
  if (status === 'denied') {
    return {
      title: km
        ? `ការចូលប្រើត្រូវបានបដិសេធសម្រាប់ ${model.label}`
        : `Access denied for ${model.label}`,
      body: km
        ? `សិទ្ធិចូលប្រើ ${model.code} ត្រូវបានដកហូត ឬបដិសេធ។ មើលព័ត៌មានលម្អិតនៅក្នុងទំព័រសំណើ។`
        : `Access to ${model.code} has been revoked or denied. Open the request page to review the details.`,
      action: km ? 'មើលព័ត៌មានលម្អិត' : 'View Access Details',
    }
  }
  return {
    title: km
      ? `ត្រូវការការអនុម័តពីអ្នកគ្រប់គ្រងសម្រាប់ ${model.label}`
      : `Administrator approval required for ${model.label}`,
    body: km
      ? `អ្នកត្រូវស្នើសុំការចូលប្រើពីអ្នកគ្រប់គ្រងតាមតំណខាងក្រោម (ឬជាវកញ្ចប់តម្លៃដែលសមស្រប) និងទទួលយកគោលការណ៍ប្រើប្រាស់ ដើម្បីប្រើ ${model.code}។`
      : `You must request access from an administrator through the link below (or subscribe to an eligible plan) and accept the usage policy to use ${model.code}.`,
    action: km ? 'បើកទម្រង់ស្នើសុំ និងគោលការណ៍' : 'Open Access Request & Policy Form',
  }
}

function RestrictedModelCard({
  m,
  index,
  km,
  onSelect,
}: {
  m: ModelAccessModel
  index: number
  km: boolean
  onSelect: (model: ModelAccessModel) => void
}) {
  const { ref: cardRef, onPointerMove, onPointerLeave, onPointerCancel } = useCardTilt<HTMLDivElement>()
  const action = modelAccessAction(m.code, m.accessStatus)
  const actionCopy = modelAccessActionCopy(m.accessStatus)
  const description =
    m.description ??
    (km
      ? 'ម៉ូដែលមានកំណត់ដែលត្រូវការការអនុម័តពីអ្នកគ្រប់គ្រង និងកិច្ចព្រមព្រៀងលើគោលការណ៍។'
      : 'Restricted model requiring administrator approval and policy agreement.')
  return (
    <div
      className={s.modelCell}
      style={{ '--card-delay': cardFloatDelay(index) } as CSSProperties}
    >
      <div
        ref={cardRef}
        onClick={() => onSelect(m)}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onPointerCancel={onPointerCancel}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onSelect(m)
          }
        }}
        className={`${s.modelCard} ${s.modelCardRestricted}`}
      >
        <span className={s.cardGlare} aria-hidden="true" />
        <div className={s.cardTop}>
          <h3 className={s.cardTitle}>{m.label}</h3>
          <div className={s.cardBadges}>
            <ModelDiscountBadge discountPercent={m.discountPercent} variant="site" />
            {restrictedStatusPill(m.accessStatus, km)}
          </div>
        </div>
        <div className={s.cardCodeLine}>
          <code>{m.code}</code>
        </div>
        <p className={s.cardDesc}>{km ? modelDescriptionKm(description) : description}</p>
        <div className={s.cardFoot}>
          <span className={s.cardPolicy}>
            {m.policyTitle
              ? `${m.policyTitle} (v${m.policyVersion ?? 1})`
              : km
                ? 'ត្រូវការគោលការណ៍'
                : 'Policy required'}
          </span>
          {action && (
            <Link
              href={action.href}
              onClick={(e) => e.stopPropagation()}
              className={s.cardLink}
            >
              {km ? actionCopy.km : actionCopy.en}
              <ArrowRight size={12} aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}

interface RestrictedModelsPanelProps {
  models: ModelAccessModel[]
  totalCount: number
  totalRestricted: number
  search: string
  km: boolean
}

/**
 * "Restricted" — models that need admin approval, policy acceptance, identity
 * verification or an eligible plan. Selecting a card opens the existing access
 * request/policy/identity guidance with direct links to the request route.
 */
export function RestrictedModelsPanel({
  models,
  totalCount,
  totalRestricted,
  search,
  km,
}: RestrictedModelsPanelProps) {
  const [selected, setSelected] = useState<ModelAccessModel | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const gridLive = useCardGridLive(gridRef, totalRestricted !== 0 && models.length > 0)

  const banner = useMemo(
    () => (selected ? lockedBannerCopy(selected, km) : null),
    [selected, km],
  )

  if (totalRestricted === 0) {
    return (
      <div className={`${s.empty} ${s.panelEmpty}`}>
        <h2>{km ? 'គ្មានម៉ូដែលមានកំណត់នៅលើគណនីរបស់អ្នកទេ' : 'No restricted models on your account'}</h2>
        <p>
          {km
            ? 'ម៉ូដែលដែលត្រូវការការអនុម័តពីអ្នកគ្រប់គ្រង ឬការទទួលយកគោលការណ៍នឹងបង្ហាញនៅទីនេះ។'
            : 'Models that need administrator approval or usage-policy acceptance will appear here.'}
        </p>
      </div>
    )
  }

  if (models.length === 0) {
    return <NoSearchMatch km={km} totalCount={totalCount} search={search} />
  }

  return (
    <>
      {selected && banner && (() => {
        const action = modelAccessAction(selected.code, selected.accessStatus)
        const href = action?.href ?? `/dashboard/models/request/${encodeURIComponent(selected.code)}`
        return (
          <div role="alert" className={s.personalBanner}>
            <div className={s.bannerRow}>
              <div className={s.bannerMain}>
                <ShieldAlert size={18} className={s.bannerIcon} aria-hidden />
                <div>
                  <div className={s.bannerTitle}>{banner.title}</div>
                  <p className={s.bannerText}>{banner.body}</p>
                  <div className={s.bannerActions}>
                    <Link href={href} className={s.btnPrimary}>
                      {banner.action}
                      <ArrowRight size={13} aria-hidden />
                    </Link>
                    <span className={s.bannerPath}>{href}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={km ? 'បិទសេចក្តីជូនដំណឹង' : 'Dismiss notice'}
                className={s.bannerClose}
              >
                <X size={14} aria-hidden />
              </button>
            </div>
          </div>
        )
      })()}

      <div ref={gridRef} className={s.modelGrid} data-live={gridLive ? 'true' : 'false'}>
        {models.map((m, index) => (
          <RestrictedModelCard key={m.code} m={m} index={index} km={km} onSelect={setSelected} />
        ))}
      </div>
    </>
  )
}
