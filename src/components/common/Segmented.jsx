import { cn } from '@/lib/utils'

export function Segmented({ label, value, options: choices, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex w-fit gap-0.5 rounded-full p-[3px] ring-1 ring-inset ring-border">
      {choices.map(choice => (
        <button key={choice.value} type="button" aria-pressed={value === choice.value} onClick={() => onChange(choice.value)}
          className={cn('h-8 min-w-11 rounded-full px-4 text-sm font-medium transition-colors',
            value === choice.value ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground')}>
          {choice.label}
        </button>
      ))}
    </div>
  )
}
