import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { classesAddedByPreset, defaultClassCarry } from '@/lib/classes/classCarry'
import { semesterDraftStatus, semesterFromDraft } from '@/lib/onboarding/semesterDraft'
import { presetFullLabel } from '@/lib/presetLabels'
import { startManualSemester, startPresetSemester } from '@/lib/presets'
import { countCarryCandidates } from '@/lib/semesterTransition'
import { useStore } from '@/store/useStore'
import { AddedClasses } from './AddedClasses'
import { CarryOverChecks } from './CarryOverChecks'
import { ClassCarryList } from './ClassCarryList'
import { SectionLabel } from './SectionLabel'
import { SemesterFields } from './SemesterFields'
import { useNextSemesterPlan } from './useNextSemesterPlan'

const CARRY_EVERYTHING = { kanban: true, tasks: true, events: true }
const EMPTY_DRAFT = { name: '', startDate: '', endDate: '' }

function transitionActions() {
  return {
    ...useStore.getState(),
    getState: useStore.getState,
    getClasses: () => useStore.getState().classes,
  }
}

function PresetName({ t, name }) {
  return (
    <section>
      <SectionLabel>{t.nextSemester}</SectionLabel>
      <p className="text-base font-semibold">{name}</p>
    </section>
  )
}

function FormFooter({ t, ready, error, onSubmit, onCancel }) {
  return (
    <div className="shrink-0 space-y-3 border-t border-border px-5 py-4 [@media(max-height:42rem)]:py-2.5">
      <p role={error ? 'alert' : undefined} className="text-xs text-destructive">{error ?? t.carryOverDiscardWarning}</p>
      <div className="flex flex-col gap-2 [@media(max-height:42rem)]:flex-row-reverse [@media(max-height:42rem)]:*:flex-auto">
        <Button className="touch:h-11" disabled={!ready} onClick={onSubmit}>{t.startNextSemester}</Button>
        <Button variant="ghost" className="touch:h-11" onClick={onCancel}>{t.dismissNextSemester}</Button>
      </div>
    </div>
  )
}

export function NextSemesterForm({ t, lang, semester, preset, onDone, onCancel }) {
  const { classes, sessionsByClass, summaries, countsInAverage, workMode } = useNextSemesterPlan(semester)
  const tasks = useStore(s => s.tasks)
  const events = useStore(s => s.events)
  const presetClasses = preset ? (preset.data.classes ?? []) : null
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [picked, setPicked] = useState({})
  const [carry, setCarry] = useState(CARRY_EVERYTHING)
  const [error, setError] = useState(null)

  const choices = { ...defaultClassCarry(classes, presetClasses), ...picked }
  const startDate = (preset ? preset.data.startDate : draft.startDate) || semester.endDate
  const counts = countCarryCandidates({ tasks, events }, semester.id, startDate)
  const ready = Boolean(preset) || semesterDraftStatus(draft) === 'ready'

  const submit = () => {
    const plan = { ...carry, classes: choices, lessonSessions: sessionsByClass }
    try {
      if (preset) startPresetSemester(semester.id, preset.key, preset.data, plan, transitionActions())
      else startManualSemester(semester.id, semesterFromDraft(draft), plan, transitionActions())
      onDone()
    } catch {
      setError(t.nextSemesterFailed)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pb-5">
        {preset
          ? <PresetName t={t} name={presetFullLabel(preset.key, lang)} />
          : <SemesterFields t={t} draft={draft} onChange={setDraft} />}
        <ClassCarryList t={t} label={workMode ? t.groups : t.classes} classes={classes} summaries={summaries}
          countsInAverage={countsInAverage} presetClasses={presetClasses} choices={choices} onChange={setPicked} />
        <AddedClasses t={t} classes={classesAddedByPreset(classes, presetClasses)} />
        <CarryOverChecks t={t} carry={carry} counts={counts} onChange={setCarry} />
      </div>
      <FormFooter t={t} ready={ready} error={error} onSubmit={submit} onCancel={onCancel} />
    </div>
  )
}
