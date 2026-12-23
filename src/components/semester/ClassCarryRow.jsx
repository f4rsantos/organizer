import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { CONTINUE, FINISH, FRESH } from '@/lib/classes/classCarry'

function hintFor(t, { choice, summary, countsInAverage }) {
  if (choice === CONTINUE) return t.classCarryKeeps(summary.grades, summary.lessons)
  if (choice === FRESH) return t.classCarryClears
  return countsInAverage && summary.grades > 0 ? t.classCarryEndsCounted : t.classCarryEnds
}

function ChoiceSelect({ t, cls, choice, onChange }) {
  const options = [{ value: CONTINUE, label: t.classCarryContinue }, { value: FRESH, label: t.classCarryFresh }]
  return (
    <Select value={choice} onValueChange={onChange} items={options}>
      <SelectTrigger size="sm" aria-label={cls.name}
        className="shrink-0 border-transparent bg-transparent text-xs font-medium hover:bg-secondary touch:data-[size=sm]:h-11">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="end">
        {options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

function ClassLabel({ t, cls, kept, inPreset }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <span className={cn('flex min-w-0 items-baseline gap-2 transition-colors duration-(--dur-snappy)', !kept && 'text-muted-foreground')}>
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: cls.color }} />
        <span className="line-clamp-2 min-w-0 text-sm font-medium wrap-anywhere">{cls.name}</span>
      </span>
      {inPreset && (
        <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground">{t.classCarryInNext}</span>
      )}
    </span>
  )
}

export function ClassCarryRow({ t, cls, choice, summary, countsInAverage, inPreset, onChange }) {
  const kept = choice !== FINISH
  return (
    <li className="flex min-h-14 items-center gap-3 py-2">
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
        <Checkbox checked={kept} onCheckedChange={checked => onChange(checked ? CONTINUE : FINISH)} />
        <span className="min-w-0 flex-1">
          <ClassLabel t={t} cls={cls} kept={kept} inPreset={inPreset} />
          <span className="mt-0.5 block text-xs text-muted-foreground">{hintFor(t, { choice, summary, countsInAverage })}</span>
        </span>
      </label>
      {kept
        ? <ChoiceSelect t={t} cls={cls} choice={choice} onChange={onChange} />
        : <span className="shrink-0 px-3 text-xs text-muted-foreground">{t.classCarryFinished}</span>}
    </li>
  )
}
