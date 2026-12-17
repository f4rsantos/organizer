import { useState } from 'react'
import { GradeInput } from './GradeInput'
import { SubcomponentRow } from './SubcomponentRow'
import { Plus } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { formatGrade, roundedPercents, subcomponentWeights, weightedAverage } from '@/lib/gradeUtils'

export function GradeComponentRow({ component, onChange, onAddSub, onRemoveSub, onSubGradeChange, onSubWeightChange }) {
  const pct = parseFloat(((component.weight || 0) * 100).toFixed(1))
  const subs = component.subcomponents ?? []
  const subPercents = roundedPercents(subcomponentWeights(component), component.weight || 0)
  const [lockedIds, setLockedIds] = useState([])
  const weightEditable = subs.length > 1 && component.weight > 0
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)

  const addSub = () => {
    setLockedIds([])
    onAddSub(component.id)
  }

  const changeSubWeight = (subId, percent) =>
    setLockedIds(onSubWeightChange(component.id, subId, percent, lockedIds))

  return (
    <div className="border-b border-border/60 py-3 last:border-0">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{component.name}</p>
          <p className="text-xs text-muted-foreground">{t.gradeShare(pct)}</p>
        </div>
        {subs.length === 0
          ? <GradeInput value={component.grade} aria-label={component.name} onChange={v => onChange(component.id, v)} className="h-10 w-18 text-center tabular-nums" />
          : <span className="w-18 text-center text-sm font-semibold tabular-nums">{formatGrade(weightedAverage([component]))}</span>}
        <button type="button" onClick={addSub} aria-label={t.addPartTitle} title={t.addPartTitle}
          className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {subs.length > 0 && (
        <div className="mt-2 ml-1 grid gap-1 border-l-2 border-border pl-4">
          {subs.map((s, i) => (
            <SubcomponentRow key={s.id} sub={s} percent={subPercents[i]} index={i}
              onWeightChange={weightEditable ? changeSubWeight : null}
              onGradeChange={(id, v) => onSubGradeChange(component.id, id, v)}
              onRemove={id => onRemoveSub(component.id, id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
