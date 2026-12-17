import { Layers } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export function CalendarSourcesPopover({ label, sources, hidden, onToggle }) {
  const someHidden = sources.some(source => hidden.includes(source.id))
  return (
    <Popover>
      <PopoverTrigger aria-label={label} title={label}
        className={cn(
          'grid h-9 w-9 place-items-center rounded-full transition-colors data-popup-open:bg-secondary',
          someHidden ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
        )}>
        <Layers className="h-4 w-4" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-1.5">
        <p className="px-2.5 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        {sources.map(source => (
          <label key={source.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2.5 hover:bg-secondary">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: source.color }} />
            <span className="min-w-0 flex-1 truncate text-sm">{source.label}</span>
            <Switch checked={!hidden.includes(source.id)} onCheckedChange={() => onToggle(source.id)} />
          </label>
        ))}
      </PopoverContent>
    </Popover>
  )
}
