import { cn } from '@/lib/utils'

export function PageHeading({ overline, title, className }) {
  return (
    <div className={cn('min-w-0 flex-1', className)}>
      {overline && <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{overline}</p>}
      <h1 className={cn('truncate font-heading text-2xl font-semibold tracking-tight md:text-3xl', overline && 'mt-1')}>{title}</h1>
    </div>
  )
}
