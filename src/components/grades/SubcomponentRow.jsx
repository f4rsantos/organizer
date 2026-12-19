import { GradeInput } from './GradeInput'
import { X } from 'lucide-react'
import { SubcomponentPercent } from './SubcomponentPercent'

export function SubcomponentRow({ sub, percent, index, onGradeChange, onWeightChange, onRemove }) {
  return (
    <div className="group/sub flex items-center gap-3">
      <p className="min-w-0 flex-1 text-sm text-muted-foreground">
        {index + 1} <SubcomponentPercent percent={percent} onChange={onWeightChange ? v => onWeightChange(sub.id, v) : null} />
      </p>
      <GradeInput
        value={sub.grade}
        onChange={v => onGradeChange(sub.id, v)}
        className="h-10 w-18 text-center tabular-nums"
      />
      <button
        onClick={() => onRemove(sub.id)}
        type="button"
        className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
