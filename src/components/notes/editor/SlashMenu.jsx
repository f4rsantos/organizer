import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

const MENU_WIDTH = 256

export function SlashMenu({ commands, activeIndex, onSelect, onHover, emptyLabel, coords }) {
  const listRef = useRef(null)

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const style = coords
    ? { left: Math.max(0, coords.left), top: coords.top + 6, width: MENU_WIDTH }
    : { left: 0, top: 0, width: MENU_WIDTH }

  return (
    <div style={style} role="listbox"
      className="absolute z-30 overflow-hidden rounded-2xl bg-popover p-1 shadow-xl ring-1 ring-foreground/5 animate-in fade-in-0 zoom-in-95 duration-(--dur-snappy) ease-(--spring-snappy)">
      <div ref={listRef} className="max-h-72 overflow-y-auto">
        {commands.length === 0 && <p className="px-3 py-2.5 text-sm text-muted-foreground">{emptyLabel}</p>}
        {commands.map((command, index) => {
          const Icon = command.icon
          return (
            <div key={command.id} role="option" aria-selected={index === activeIndex} data-active={index === activeIndex}
              className={cn('flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-2', index === activeIndex && 'bg-secondary')}
              onMouseEnter={() => onHover(index)}
              onMouseDown={event => { event.preventDefault(); onSelect(command) }}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-card shadow-[inset_0_0_0_1px_var(--border)]">
                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
              </span>
              <span className="truncate text-sm">{command.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
