import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Collapse } from '@/components/ui/collapse'
import { cn } from '@/lib/utils'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { accumulatedScore, formatGrade, gradeScaleOf, gradedFraction, passThresholdOf } from '@/lib/gradeUtils'
import { GradeComponentRow } from './GradeComponentRow'
import { NeededGradePanel } from './NeededGradePanel'
import { GradeProgressBar } from './GradeProgressBar'
import { useGradeHandlers } from './useGradeHandlers'

export function ClassGradeCard({ cls, semId, gradeData }) {
  const [open, setOpen] = useState(false)
  const setGradeComponents = useStore(s => s.setGradeComponents)
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const passThreshold = useStore(s => passThresholdOf(s.settings))
  const scale = useStore(s => gradeScaleOf(s.settings))
  const components = gradeData?.components ?? []
  const score = accumulatedScore(components)
  const { updateGrade, addSubcomponent, removeSubcomponent, updateSubGrade, updateSubWeight } =
    useGradeHandlers(semId, cls.id, components, setGradeComponents)

  const gradedPct = Math.round(gradedFraction(components) * 100)

  const failing = score !== null && score < passThreshold
  const hasComponents = components.length > 0

  return (
    <article className="rounded-3xl bg-card">
      <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)}
        className="flex w-full items-center gap-3 rounded-3xl px-5 pt-4 pb-3 text-left">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: cls.color }} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold leading-snug">{cls.name}</span>
          <span className="block text-xs text-muted-foreground">
            {cls.ects} ECTS{hasComponents && ` · ${t.pctDone(gradedPct)}`}
          </span>
        </span>
        <span className={cn('text-[1.375rem] font-semibold leading-none tracking-tight tabular-nums', failing ? 'text-destructive' : 'text-foreground')}>
          {formatGrade(score)}
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-(--dur-spring) ease-(--spring)', open && 'rotate-180')} />
      </button>

      <div className="grid gap-3 px-5 pb-4">
        {score !== null && (
          <GradeProgressBar score={score} scale={scale} failing={failing} target={gradeData?.targetGrade ?? passThreshold} />
        )}
        {hasComponents && <NeededGradePanel semId={semId} classId={cls.id} gradeData={gradeData} editable={open} />}
      </div>

      <Collapse open={open} className="border-t border-border px-5 pb-2">
          {hasComponents
            ? components.map(c => (
                <GradeComponentRow key={c.id ?? c.name} component={c} onChange={updateGrade}
                  onAddSub={addSubcomponent} onRemoveSub={removeSubcomponent} onSubGradeChange={updateSubGrade}
                  onSubWeightChange={updateSubWeight}
                />
              ))
            : <p className="py-3 text-sm text-muted-foreground">{t.noGradeComponents}</p>}
      </Collapse>
    </article>
  )
}
