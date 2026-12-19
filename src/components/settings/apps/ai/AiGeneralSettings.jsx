import { useEffect, useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatShortcut, shortcutFromEvent } from '@/lib/shortcuts'
import { SLOT_ORDER, isSlotFilled } from './aiSlotHelpers'
import { cn } from '@/lib/utils'

const SLOT_LABEL_KEYS = { low: 'aiSlotLow', medium: 'aiSlotMedium', high: 'aiSlotHigh' }

export function AiGeneralSettings({ t, slots, autoMode, onAutoModeChange, defaultSlot, onDefaultSlotChange, shortcut, onShortcutChange }) {
  const [listening, setListening] = useState(false)
  const filledSlots = SLOT_ORDER.filter(name => isSlotFilled(slots[name]))
  const slotItems = filledSlots.map(name => ({ value: name, label: slots[name]?.model || t[SLOT_LABEL_KEYS[name]] }))

  useEffect(() => {
    if (!listening) return
    const onKeyDown = e => {
      e.preventDefault()
      e.stopPropagation()
      if (e.key === 'Backspace' || e.key === 'Delete') {
        onShortcutChange(null)
        setListening(false)
        return
      }
      if (['Control', 'Shift', 'Alt', 'Meta', 'CapsLock', 'Dead'].includes(e.key)) return
      onShortcutChange(shortcutFromEvent(e))
      setListening(false)
    }
    window.addEventListener('keydown', onKeyDown, { capture: true })
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true })
  }, [listening, onShortcutChange])

  return (
    <div className="divide-y divide-border">
      <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
        <p className="text-sm font-medium">{t.aiAutoModeLabel}</p>
        <Switch checked={autoMode} onCheckedChange={onAutoModeChange} />
      </label>

      {filledSlots.length > 0 && (
        <div className="flex items-center justify-between gap-4 py-3">
          <Label>{t.aiDefaultModelLabel}</Label>
          <Select value={defaultSlot} onValueChange={onDefaultSlotChange} items={slotItems}>
            <SelectTrigger className="h-9 w-auto max-w-56 rounded-full"><SelectValue /></SelectTrigger>
            <SelectContent position="popper" sideOffset={4}>
              {filledSlots.map(name => (
                <SelectItem key={name} value={name}>{slots[name]?.model || t[SLOT_LABEL_KEYS[name]]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex items-center justify-between gap-4 py-3">
        <Label>{t.aiShortcutLabel}</Label>
        <Input
          readOnly
          value={listening ? (t.aiShortcutListening ?? '') : formatShortcut(shortcut)}
          onFocus={() => setListening(true)}
          onBlur={() => setListening(false)}
          className={cn('h-9 w-48 cursor-pointer rounded-full text-center font-mono text-xs', listening && 'bg-accent ring-2 ring-primary')}
          placeholder={t.aiShortcutPlaceholder}
        />
      </div>
    </div>
  )
}
