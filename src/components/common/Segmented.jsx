import { LiquidHighlight } from '@/components/common/LiquidHighlight'
import { cn } from '@/lib/utils'

export function Segmented({ label, value, options: choices, onChange }) {
  return (
    <div role="group" aria-label={label}
      className="relative inline-flex w-fit gap-0.5 rounded-full p-[3px] ring-1 ring-inset ring-border">
      <LiquidHighlight selector='[aria-pressed="true"]' activeKey={value} className="rounded-full" />
      {choices.map(choice => {
        const active = value === choice.value
        return (
          <button key={choice.value} type="button" aria-pressed={active} onClick={() => onChange(choice.value)}
            className={cn('relative h-8 min-w-11 rounded-full px-4 text-sm font-medium transition-[color,scale] duration-(--dur-snappy) ease-(--spring-snappy) active:scale-95',
              active ? 'text-accent-foreground' : 'text-muted-foreground hover:text-foreground')}>
            {choice.label}
          </button>
        )
      })}
    </div>
  )
}
