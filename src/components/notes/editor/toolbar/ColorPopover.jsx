import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const keepEditorFocus = event => event.preventDefault()

function normalizeHex(value) {
  const raw = String(value ?? '').trim().replace(/^#/, '')
  if (!/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(raw)) return null
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw
  return `#${full.toLowerCase()}`
}

export function ColorPopover({ icon: Icon, label, resetLabel, customLabel, applyLabel, colors, current, swatchStyle, onPick, onReset }) {
  const [open, setOpen] = useState(false)
  const [hex, setHex] = useState('')

  const pick = color => {
    onPick(color)
    setHex('')
    setOpen(false)
  }

  const applyHex = () => {
    const color = normalizeHex(hex)
    if (color) pick(color)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={
        <button type="button" aria-label={label} onMouseDown={keepEditorFocus}
          className="relative flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-popup-open:bg-secondary" />
      }>
        <Icon className="h-4 w-4" />
        <span className="absolute bottom-1 h-[3px] w-4 rounded-full"
          style={{ backgroundColor: current ?? 'transparent', boxShadow: current ? undefined : 'inset 0 0 0 1px var(--border)' }} />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 space-y-3 p-3" initialFocus={false} finalFocus={false}>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        <div className="grid grid-cols-6 gap-2">
          {colors.map(color => (
            <button key={color} type="button" aria-label={color} onMouseDown={keepEditorFocus}
              className={cn('h-7 w-7 rounded-full transition-transform duration-(--dur-snappy) ease-(--spring-snappy) hover:scale-110',
                current === color && 'ring-2 ring-primary ring-offset-2 ring-offset-popover')}
              style={swatchStyle(color)}
              onClick={() => pick(color)} />
          ))}
          <label aria-label={customLabel}
            className="relative flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full text-muted-foreground shadow-[inset_0_0_0_1.5px_var(--line-strong)] hover:text-foreground">
            <Plus className="h-3.5 w-3.5" />
            <input type="color"
              className="absolute inset-0 h-full w-full cursor-pointer appearance-none border-0 bg-transparent p-0 opacity-0"
              onChange={event => pick(event.target.value)} />
          </label>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex h-8 flex-1 items-center gap-1 rounded-full bg-secondary px-3">
            <span className="text-xs text-muted-foreground">#</span>
            <input value={hex} placeholder="7c3aed" spellCheck={false} maxLength={7} aria-label={customLabel}
              className="w-full bg-transparent font-mono text-xs outline-none"
              onChange={event => setHex(event.target.value)}
              onKeyDown={event => { if (event.key === 'Enter') applyHex() }} />
          </div>
          <Button type="button" size="sm" className="h-8 rounded-full px-3" disabled={!normalizeHex(hex)} onClick={applyHex}>
            {applyLabel}
          </Button>
        </div>
        <button type="button" onMouseDown={keepEditorFocus}
          className="w-full rounded-xl px-2.5 py-2 text-left text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
          onClick={() => { onReset(); setOpen(false) }}>
          {resetLabel}
        </button>
      </PopoverContent>
    </Popover>
  )
}
