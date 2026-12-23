import { Checkbox } from '@/components/ui/checkbox'
import { SectionLabel } from './SectionLabel'

const CARRY_LABELS = [
  ['kanban', 'carryKanbanCards'],
  ['tasks', 'carryUpcomingTasks'],
  ['events', 'carryUpcomingEvents'],
]

export function CarryOverChecks({ t, carry, counts, onChange }) {
  return (
    <section className="space-y-2">
      <SectionLabel>{t.carryOverTitle}</SectionLabel>
      {CARRY_LABELS.map(([key, labelKey]) => (
        <label key={key} className="flex cursor-pointer items-center gap-3 py-0.5 text-sm touch:min-h-11">
          <Checkbox checked={carry[key]} onCheckedChange={checked => onChange({ ...carry, [key]: checked === true })} />
          <span className="flex-1">{t[labelKey]}</span>
          <span className="text-xs tabular-nums text-muted-foreground">{counts[key]}</span>
        </label>
      ))}
    </section>
  )
}
