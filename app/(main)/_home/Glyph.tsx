/** Dotted marks used as list bullets, labels and tab icons on the home page. */
const DOTS: Record<'dots' | 'cross' | 'ring' | 'check', [number, number, number][]> = {
  dots: [[2, 2, 1.2], [6, 2, 1.2], [10, 2, 1.2], [2, 6, 1.2], [6, 6, 1.2], [10, 6, 1.2], [2, 10, 1.2], [6, 10, 1.2], [10, 10, 1.2]],
  cross: [[2, 2, 1.2], [10, 2, 1.2], [6, 6, 1.2], [2, 10, 1.2], [10, 10, 1.2], [4, 4, 1], [8, 4, 1], [4, 8, 1], [8, 8, 1]],
  ring: [[6, 1.5, 1.2], [10.5, 6, 1.2], [6, 10.5, 1.2], [1.5, 6, 1.2], [9.2, 2.8, 1], [9.2, 9.2, 1], [2.8, 9.2, 1], [2.8, 2.8, 1]],
  check: [[2, 6, 1.1], [4, 8, 1.1], [6, 10, 1.1], [8, 6, 1.1], [10, 2, 1.1], [9, 4, 1.1], [7, 8, 1.1]],
}

export default function Glyph({ kind = 'dots', size = 12, className }: { kind?: keyof typeof DOTS; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      {DOTS[kind].map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
      ))}
    </svg>
  )
}
