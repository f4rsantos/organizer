import { useRef } from 'react'
import { useActiveRect } from '@/hooks/useActiveRect'
import { cn } from '@/lib/utils'

export function Segmented({ label, value, options: choices, onChange }) {
  const groupRef = useRef(null)
  const { rect, animate } = useActiveRect(groupRef, '[aria-pressed="true"]', value)

  return (
    <div ref={groupRef} role="group" aria-label={label}
      className="relative inline-flex w-fit gap-0.5 rounded-full p-[3px] ring-1 ring-inset ring-border">
      {rect && (
        <span aria-hidden="true"
          className={cn('absolute top-[3px] bottom-[3px] left-0 rounded-full bg-accent motion-reduce:transition-none',
            animate && 'transition-[transform,width] duration-(--dur-liquid) ease-(--spring-liquid)')}
          style={{ width: rect.width, transform: `translateX(${rect.left}px)` }} />
      )}
      {choices.map(choice => {
        const active = value === choice.value
        return (
          <button key={choice.value} type="button" aria-pressed={active} onClick={() => onChange(choice.value)}
            className={cn('relative h-8 min-w-11 rounded-full px-4 text-sm font-medium transition-colors duration-(--dur-snappy)',
              active ? 'text-accent-foreground' : 'text-muted-foreground hover:text-foreground',
              active && !rect && 'bg-accent')}>
            {choice.label}
          </button>
        )
      })}
    </div>
  )
}
