import { cn } from '@/lib/utils'
import { fmtDuration } from './utils'

export function FocusBars({ title, caption, bars, emptyLabel }) {
  const peak = Math.max(...bars.map(bar => bar.secs))
  return (
    <section className="grid content-start gap-4 rounded-3xl bg-secondary p-4">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {caption && <p className="text-xs tabular-nums text-muted-foreground">{caption}</p>}
      </div>
      {peak > 0 ? (
        <ol className="flex h-36 items-stretch gap-1">
          {bars.map(bar => (
            <li key={bar.key} className="group flex min-w-0 flex-1 flex-col items-center gap-1.5"
              title={`${bar.name}: ${fmtDuration(bar.secs)}`}>
              <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-end border-b border-line-strong pt-5">
                <div className="relative flex h-full w-full max-w-6 items-end">
                  <span className="relative w-full rounded-t bg-primary transition-opacity group-hover:opacity-80"
                    style={{ height: `${(bar.secs / peak) * 100}%` }}>
                    {bar.secs === peak && (
                      <span className="absolute bottom-full left-1/2 -translate-x-1/2 pb-1 text-[11px] font-medium whitespace-nowrap tabular-nums">
                        {fmtDuration(bar.secs)}
                      </span>
                    )}
                  </span>
                </div>
              </div>
              <span aria-hidden="true" className={cn('text-[11px] text-muted-foreground', bar.current && 'font-semibold text-foreground')}>{bar.label}</span>
              <span className="sr-only">{`${bar.name}: ${fmtDuration(bar.secs)}`}</span>
            </li>
          ))}
        </ol>
      ) : <p className="text-sm text-muted-foreground">{emptyLabel}</p>}
    </section>
  )
}
