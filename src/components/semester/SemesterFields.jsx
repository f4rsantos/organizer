import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { semesterDraftStatus, suggestSemesterName } from '@/lib/onboarding/semesterDraft'

function Field({ label, onChange, ...inputProps }) {
  const id = useId()
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} onChange={e => onChange(e.target.value)} {...inputProps} />
    </div>
  )
}

export function SemesterFields({ t, draft, onChange }) {
  const field = key => ({ value: draft[key], onChange: value => onChange({ ...draft, [key]: value }) })
  return (
    <div className="space-y-3">
      <Field label={t.semesterName} placeholder={suggestSemesterName(draft.startDate)} {...field('name')} />
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.startDate} type="date" {...field('startDate')} />
        <Field label={t.endDate} type="date" min={draft.startDate || undefined} {...field('endDate')} />
      </div>
      {semesterDraftStatus(draft) === 'endBeforeStart' && <p className="text-xs text-destructive">{t.obDatesEndBeforeStart}</p>}
    </div>
  )
}
