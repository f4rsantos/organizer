import { cn } from '@/lib/utils'

function percentOf(value, scale) {
  if (value === null || !scale) return 0
  return Math.max(0, Math.min(100, (value / scale) * 100))
}

export function GradeProgressBar({ score, scale, color, failing, target }) {
  const filled = percentOf(score, scale)
  const targetAt = target == null ? null : percentOf(target, scale)
  return (
    <div className="relative h-2 w-full rounded-full bg-secondary">
      <div className={cn('h-full rounded-full transition-[width] duration-(--dur-spring) ease-(--spring)', failing && 'bg-destructive')}
        style={{ width: `${filled}%`, backgroundColor: failing ? undefined : color }} />
      {targetAt !== null && (
        <i aria-hidden="true" className="absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-foreground/70"
          style={{ left: `${targetAt}%` }} />
      )}
    </div>
  )
}
