import { classNameKey, CONTINUE, FINISH } from '@/lib/classes/classCarry'
import { ClassCarryRow } from './ClassCarryRow'
import { SectionLabel } from './SectionLabel'

export function ClassCarryList({ t, label, classes, summaries, countsInAverage, presetClasses, choices, onChange }) {
  if (!classes.length) return null
  const upcoming = new Set((presetClasses ?? []).map(cls => classNameKey(cls.name)))
  const allKept = classes.every(cls => choices[cls.id] !== FINISH)
  const toggleAll = () => onChange(Object.fromEntries(classes.map(cls => {
    if (allKept) return [cls.id, FINISH]
    return [cls.id, choices[cls.id] === FINISH ? CONTINUE : choices[cls.id]]
  })))

  return (
    <section>
      <SectionLabel action={(
        <button type="button" onClick={toggleAll}
          className="rounded-full px-2 py-1 text-xs font-medium text-primary hover:bg-secondary touch:-my-2 touch:min-h-11 touch:px-3">
          {allKept ? t.classCarryKeepNone : t.classCarryKeepAll}
        </button>
      )}>{label}</SectionLabel>
      <ul className="divide-y divide-border">
        {classes.map(cls => (
          <ClassCarryRow key={cls.id} t={t} cls={cls} choice={choices[cls.id]} summary={summaries[cls.id]}
            countsInAverage={countsInAverage} inPreset={upcoming.has(classNameKey(cls.name))}
            onChange={choice => onChange({ ...choices, [cls.id]: choice })} />
        ))}
      </ul>
    </section>
  )
}
