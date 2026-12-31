import Link from 'next/link'
import { ArrowRight, Download, ExternalLink } from 'lucide-react'
import LocalText from '../components/LocalText'
import AuroraField from '../_home/AuroraField'
import { CopyButton } from './ProductCopy'
import ProductReveal from './ProductReveal'
import s from './product.module.css'
import './product-global.css'

export type LinkItem = { href: string; label: React.ReactNode; external?: boolean }

export type ActionVariant = 'primary' | 'secondary' | 'text'

/** Root wrapper: everything in product.module.css is scoped under `.page`. */
export function ProductPage({ children }: { children: React.ReactNode }) {
  return (
    <div className={s.page} data-pm-page="">
      <ProductReveal />
      {children}
    </div>
  )
}

export function Wrap({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return <div className={className ? `${s.wrap} ${className}` : s.wrap}>{children}</div>
}

export function Hero({
  id,
  title,
  lead,
  actions,
  aside,
}: {
  id: string
  title: React.ReactNode
  lead: React.ReactNode
  actions?: React.ReactNode
  aside?: React.ReactNode
}) {
  return (
    <section className={s.hero} aria-labelledby={id}>
      <AuroraField variant="hero" intensity={0.6} />
      <Wrap className={s.heroInner}>
        <div className={s.heroCopy}>
          <h1 id={id} className={s.h1}>
            {title}
          </h1>
          <p className={s.heroLead}>{lead}</p>
          {actions ? <div className={s.actions}>{actions}</div> : null}
        </div>
        {aside ? <div className={s.heroAside}>{aside}</div> : null}
      </Wrap>
    </section>
  )
}

export function ActionLink({
  href,
  children,
  variant = 'secondary',
  icon,
  external = false,
  arrow = false,
  className,
}: {
  href: string
  children: React.ReactNode
  variant?: ActionVariant
  icon?: React.ReactNode
  external?: boolean
  arrow?: boolean
  className?: string
}) {
  const variantClass =
    variant === 'primary'
      ? s.btnPrimary
      : variant === 'text'
        ? s.textLink
        : s.btnSecondary
  const cls = `${variant === 'text' ? '' : `${s.btn} `}${variantClass}${className ? ` ${className}` : ''}`

  const content = (
    <>
      {icon}
      <span>{children}</span>
      {external ? (
        <>
          <ExternalLink size={15} strokeWidth={1.8} aria-hidden="true" />
          <span className={s.srOnly}>
            <LocalText en="(opens in a new tab)" km="(បើកក្នុងផ្ទាំងថ្មី)" />
          </span>
        </>
      ) : null}
      {arrow && !external ? <ArrowRight size={15} strokeWidth={2} aria-hidden="true" /> : null}
    </>
  )

  if (external) {
    return (
      <a className={cls} href={href} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    )
  }
  if (href.startsWith('/')) {
    return (
      <Link className={cls} href={href}>
        {content}
      </Link>
    )
  }
  // Protocol links (vscode:extension/…) stay in the same tab; the browser hands off.
  return (
    <a className={cls} href={href}>
      {content}
    </a>
  )
}

export function Section({
  id,
  tone,
  labelledBy,
  className,
  children,
}: {
  id?: string
  tone?: 'band'
  labelledBy?: string
  className?: string
  children: React.ReactNode
}) {
  const classes = [s.section, tone === 'band' ? s.band : '', className ?? '']
    .filter(Boolean)
    .join(' ')
  return (
    <section id={id} aria-labelledby={labelledBy} className={classes}>
      <Wrap>{children}</Wrap>
    </section>
  )
}

export function SectionHead({
  id,
  overline,
  title,
  lead,
}: {
  id?: string
  overline?: React.ReactNode
  title: React.ReactNode
  lead?: React.ReactNode
}) {
  return (
    <div className={s.sectionHead} data-pm-reveal="head">
      {overline ? <p className={s.overline}>{overline}</p> : null}
      <h2 id={id} className={s.h2}>
        {title}
      </h2>
      {lead ? <p className={s.lead}>{lead}</p> : null}
    </div>
  )
}

export interface FeatureItem {
  icon: React.ReactNode
  title: React.ReactNode
  body: React.ReactNode
  links: LinkItem[]
}

export function FeatureGrid({
  items,
  cols = 3,
  className,
}: {
  items: FeatureItem[]
  cols?: 2 | 3
  className?: string
}) {
  return (
    <ul
      className={`${s.cardGrid} ${cols === 2 ? s.grid2 : s.grid3}${className ? ` ${className}` : ''}`}
      data-pm-stagger=""
    >
      {items.map((item, index) => (
        <li className={s.card} key={index} data-pm-reveal="card">
          <span className={s.cardIcon} aria-hidden="true">
            {item.icon}
          </span>
          <h3 className={s.h3}>{item.title}</h3>
          <div className={s.cardText}>{item.body}</div>
          {item.links.length ? (
            <div className={s.cardLinks}>
              {item.links.map((link) => (
                <ActionLink
                  key={link.href}
                  href={link.href}
                  variant="text"
                  external={link.external}
                >
                  {link.label}
                </ActionLink>
              ))}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

export function Code({ children }: { children: React.ReactNode }) {
  return <code className={s.code}>{children}</code>
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className={s.kbd}>{children}</kbd>
}

/** Inset command bar with a 48px Copy control and a polite status region. */
export function CommandBar({
  command,
  targetId,
  label,
  labelKm,
  prompt,
  className,
}: {
  command: string
  targetId: string
  label: string
  labelKm?: string
  prompt?: string
  className?: string
}) {
  return (
    <div className={`${s.cmdBox}${className ? ` ${className}` : ''}`}>
      <div className={s.cmdMain}>
        {prompt ? (
          <span className={s.prompt} aria-hidden="true">
            {prompt}
          </span>
        ) : null}
        <span className={s.cmdLine}>
          <code id={targetId} data-cmd={targetId} className={s.cmdText}>
            {command}
          </code>
          <span className={s.cmdCursor} data-pm-blink="" aria-hidden="true" />
        </span>
      </div>
      <CopyButton text={command} label={label} labelKm={labelKm} targetId={targetId} />
    </div>
  )
}

export function ClosingCta({
  id,
  title,
  lead,
  primary,
  secondary,
  quiet = [],
}: {
  id: string
  title: React.ReactNode
  lead?: React.ReactNode
  primary: { href: string; label: React.ReactNode }
  secondary: { href: string; label: React.ReactNode }
  quiet?: LinkItem[]
}) {
  return (
    <section className={s.closing} aria-labelledby={id}>
      <Wrap className={s.closingInner}>
        <div className={s.closingCopy} data-pm-reveal="head">
          <h2 id={id} className={s.h2}>
            {title}
          </h2>
          {lead ? <p className={s.lead}>{lead}</p> : null}
        </div>
        <div className={s.closingActions} data-pm-reveal="lead">
          <ActionLink
            href={primary.href}
            variant="primary"
            icon={<Download size={18} strokeWidth={2} aria-hidden="true" />}
          >
            {primary.label}
          </ActionLink>
          <ActionLink href={secondary.href} variant="secondary">
            {secondary.label}
          </ActionLink>
          {quiet.map((link) => (
            <ActionLink key={link.href} href={link.href} variant="text">
              {link.label}
            </ActionLink>
          ))}
        </div>
      </Wrap>
    </section>
  )
}
