import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ChoiceCard({ icon: Icon, title, desc, selected = false, emphasis = false, onClick, disabled = false }) {
  const lit = selected || emphasis
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={selected}
      className={cn(
        'flex w-full items-center gap-3.5 rounded-3xl p-4 text-left',
        'transition-[background-color,box-shadow,transform] duration-(--dur-snappy) ease-(--spring-snappy) active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        selected ? 'bg-accent ring-1 ring-inset ring-primary' : 'bg-card hover:bg-secondary',
      )}>
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors',
        lit ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground')}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="block text-sm font-semibold leading-snug">{title}</span>
        {desc && <span className="block text-xs leading-relaxed text-muted-foreground">{desc}</span>}
      </span>
      {selected && (
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>
      )}
    </button>
  )
}
