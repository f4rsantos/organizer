import { cn } from '@/lib/utils'

const COMPLETE_SIDE = { align: 'justify-start', armed: 'bg-primary text-primary-foreground' }
const MORE_SIDE = { align: 'justify-end', armed: 'bg-foreground text-background' }

export function SwipeReveal({ swipe, completeIcon: CompleteIcon, moreIcon: MoreIcon }) {
  if (!swipe.side) return null
  const completing = swipe.side === 'complete'
  const side = completing ? COMPLETE_SIDE : MORE_SIDE
  const Icon = completing ? CompleteIcon : MoreIcon
  return (
    <div aria-hidden="true" className={cn('absolute inset-0 flex items-center rounded-2xl px-6 transition-colors duration-(--dur-snappy)',
      side.align, swipe.armed ? side.armed : 'bg-secondary text-muted-foreground')}>
      <Icon strokeWidth={2.5} className={cn('h-5 w-5 transition-transform duration-(--dur-liquid) ease-(--spring-liquid) motion-reduce:transition-none',
        swipe.armed ? 'scale-125' : 'scale-75')} />
    </div>
  )
}
