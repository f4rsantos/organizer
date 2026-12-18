import { ChevronDown, Check } from 'lucide-react'
import { Tip } from '@/components/ui/tooltip'
import { Menu, MenuContent, MenuTrigger } from '@/components/ui/menu'
import { Menu as MenuPrimitive } from '@base-ui/react/menu'
import { cn } from '@/lib/utils'

const keepEditorFocus = event => event.preventDefault()

export function ToolButton({ icon: Icon, label, shortcut, active = false, disabled = false, onClick, children }) {
  return (
    <Tip label={label} shortcut={shortcut}>
      <button type="button" aria-label={label} aria-pressed={active} disabled={disabled}
        onMouseDown={keepEditorFocus}
        onClick={onClick}
        className={cn('relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-35',
          active && 'bg-accent text-accent-foreground hover:bg-accent hover:text-accent-foreground')}>
        <Icon className="h-4 w-4" />
        {children}
      </button>
    </Tip>
  )
}

export function ToolbarDivider() {
  return <span className="mx-1 h-5 w-px shrink-0 bg-border" />
}

export function ToolMenu({ label, value, icon: Icon, width = 'w-44', children }) {
  return (
    <Menu>
      <MenuTrigger render={
        <button type="button" aria-label={label} onMouseDown={keepEditorFocus}
          className="flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-sm text-foreground transition-colors hover:bg-secondary data-popup-open:bg-secondary" />
      }>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
        {value && <span className="max-w-28 truncate">{value}</span>}
        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
      </MenuTrigger>
      <MenuContent align="start" className={cn('max-h-[min(24rem,70vh)] overflow-y-auto', width)}>
        {children}
      </MenuContent>
    </Menu>
  )
}

export function ToolMenuOption({ selected, icon: Icon, style, onSelect, children }) {
  return (
    <MenuPrimitive.Item
      onClick={onSelect}
      className="flex min-h-10 cursor-default items-center gap-3 rounded-xl px-3 outline-none select-none data-highlighted:bg-secondary">
      {Icon && <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />}
      <span className="min-w-0 flex-1 truncate" style={style}>{children}</span>
      {selected && <Check className="h-4 w-4 shrink-0 text-primary" />}
    </MenuPrimitive.Item>
  )
}
