import { useRef } from 'react'
import { X } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectTrigger } from '@/components/ui/select'
import { cn } from '@/lib/utils'

const CHIP_BASE = 'relative flex h-10 w-full min-w-0 items-center justify-start gap-1.5 rounded-full border px-3 text-sm font-medium transition-[background-color,border-color,transform] duration-(--dur-snappy) ease-(--spring-snappy) active:scale-[0.97] [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0'

const CHIP_STATES = {
  set: 'border-border bg-transparent text-foreground hover:bg-secondary [&>svg]:text-muted-foreground',
  unset: 'border-dashed border-border bg-transparent text-muted-foreground hover:bg-secondary',
  on: 'border-transparent bg-accent text-accent-foreground [&>svg]:text-current',
}

function chipClass(state, className) {
  return cn(CHIP_BASE, CHIP_STATES[state], className)
}

function ChipBody({ icon: Icon, dot, children }) {
  return (
    <>
      {dot ? <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: dot }} /> : Icon && <Icon />}
      <span className="min-w-0 truncate">{children}</span>
    </>
  )
}

export function ToggleChip({ icon, on, onToggle, label, children }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={onToggle} className={chipClass(on ? 'on' : 'unset')}>
      <ChipBody icon={icon}>{children}</ChipBody>
    </button>
  )
}

export function SelectChip({ icon, dot, isSet, value, onValueChange, label, display, children }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label}
        className={chipClass(isSet ? 'set' : 'unset', 'data-[size=default]:h-10 [&>svg:last-child]:hidden')}>
        <ChipBody icon={icon} dot={dot}>{display}</ChipBody>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>{children}</SelectContent>
    </Select>
  )
}

export function DateChip({ icon, value, display, placeholder, onChange, clearLabel }) {
  const inputRef = useRef(null)
  const openPicker = () => {
    const input = inputRef.current
    if (!input) return
    if (input.showPicker) input.showPicker()
    else input.focus()
  }
  return (
    <div className="relative min-w-0">
      <button type="button" onClick={openPicker} aria-label={placeholder}
        className={chipClass(value ? 'set' : 'unset', value && 'pr-9')}>
        <ChipBody icon={icon}>{value ? display : placeholder}</ChipBody>
      </button>
      <input ref={inputRef} type="date" value={value} onChange={onChange} tabIndex={-1} aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0 w-full opacity-0" />
      {value && (
        <button type="button" aria-label={clearLabel} onClick={() => onChange({ target: { value: '' } })}
          className="absolute top-1/2 right-1.5 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

export function PopoverChip({ icon, label, display, children }) {
  return (
    <Popover>
      <PopoverTrigger aria-label={label} className={chipClass('set')}>
        <ChipBody icon={icon}>{display}</ChipBody>
      </PopoverTrigger>
      <PopoverContent align="start" className="grid w-64 gap-3">{children}</PopoverContent>
    </Popover>
  )
}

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
