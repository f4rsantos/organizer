import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Segmented } from '@/components/common/Segmented'
import { cn } from '@/lib/utils'

const PANE_KEYS = {
  wheel: 'paneWheel', 'wheel-time': 'paneWheelTime', calendar: 'paneCalendar',
  focus: 'paneFocus', kanban: 'paneKanban', 'tasks-by-category': 'paneTasksByCategory',
}

const DEFAULT_STANDBY = { enabled: false, panelCount: 3, panes: ['wheel-time', 'calendar', 'tasks-by-category'] }

const NONE_VALUE = '__none__'

function paneItems(t, allowNone) {
  const items = Object.entries(PANE_KEYS).map(([id, key]) => ({ value: id, label: t[key] }))
  return allowNone ? [{ value: NONE_VALUE, label: t.standbyPaneNone }, ...items] : items
}

function PaneRow({ label, value, onChange, t, allowNone = false, nested = false }) {
  const items = paneItems(t, allowNone)
  const selected = allowNone && !value ? NONE_VALUE : value
  const handle = v => onChange(v === NONE_VALUE ? '' : v)
  return (
    <div className={cn('flex items-center gap-4 py-2', nested && 'ml-1 border-l-2 border-border pl-4')}>
      <span className="min-w-0 flex-1 text-sm">{label}</span>
      <Select value={selected} onValueChange={handle} items={items}>
        <SelectTrigger className="h-10 w-44 shrink-0 rounded-full"><SelectValue /></SelectTrigger>
        <SelectContent align="end" alignItemWithTrigger={false} sideOffset={4}>
          {items.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

export function StandbySettings() {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const standby = useStore(s => s.settings?.standby) ?? DEFAULT_STANDBY
  const updateSettings = useStore(s => s.updateSettings)
  const panes = standby.panes ?? DEFAULT_STANDBY.panes
  const panelCount = standby.panelCount ?? 3
  const save = patch => updateSettings({ standby: { ...standby, panes, panelCount, ...patch } })

  const firstOf = entry => (Array.isArray(entry) ? entry[0] : entry) ?? 'wheel-time'
  const secondOf = entry => (Array.isArray(entry) ? (entry[1] ?? '') : '')

  const setFirstPane = (i, v) => {
    const next = [...panes]
    const second = secondOf(next[i])
    next[i] = second ? [v, second] : v
    save({ panes: next })
  }

  const setSecondPane = (i, v) => {
    const next = [...panes]
    const first = firstOf(next[i])
    next[i] = v ? [first, v] : first
    save({ panes: next })
  }

  const countItems = [1, 2, 3].map(n => ({ value: String(n), label: String(n) }))

  return (
    <div className="grid gap-1">
      <div className="flex items-center gap-4 py-2">
        <span className="min-w-0 flex-1 text-sm">{t.standbyPanels}</span>
        <Segmented label={t.standbyPanels} value={String(panelCount)} options={countItems}
          onChange={v => save({ panelCount: Number(v) })} />
      </div>
      {Array.from({ length: panelCount }, (_, i) => (
        <div key={i}>
          <PaneRow label={t.standbyPane(i + 1)} value={firstOf(panes[i])} onChange={v => setFirstPane(i, v)} t={t} />
          <PaneRow label={t.standbyPaneSecond} value={secondOf(panes[i])} onChange={v => setSecondPane(i, v)} t={t} allowNone nested />
        </div>
      ))}
    </div>
  )
}
