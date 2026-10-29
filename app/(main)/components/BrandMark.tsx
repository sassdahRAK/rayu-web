import { brandLogo } from '@/lib/brandLogo'

/**
 * A 16px provider or model logo (see lib/brandLogo). Renders nothing for an
 * unknown key, so callers can drop it in front of any id or name.
 */
export default function BrandMark({ of, size = 16, className = '' }: { of: string | null | undefined; size?: number; className?: string }) {
  const logo = brandLogo(of)
  if (!logo) return null
  const style = { width: size, height: size }
  if (logo.mono) {
    return (
      <span
        className={`brand-mark brand-mono${className ? ` ${className}` : ''}`}
        role="img"
        aria-label={logo.label}
        style={{ ...style, WebkitMaskImage: `url(${logo.src})`, maskImage: `url(${logo.src})` }}
      />
    )
  }
  // eslint-disable-next-line @next/next/no-img-element -- tiny static SVG, no optimisation needed
  return <img className={`brand-mark${className ? ` ${className}` : ''}`} src={logo.src} alt={logo.label} width={size} height={size} style={style} />
}
