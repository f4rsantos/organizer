import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { selectNeededGrade } from '@/store/selectors'
import { formatGrade, gradeScaleOf, passThresholdOf } from '@/lib/gradeUtils'
import { GradeInput } from './GradeInput'

function NeedSentence({ needed, scale, t }) {
  if (needed === null) return <span>{t.allGraded}</span>
  return (
    <span>
      {t.youNeed} <strong className="font-semibold text-foreground tabular-nums">{formatGrade(needed)}</strong>
      {needed > scale ? t.notAchievable : t.onRemaining}
    </span>
  )
}

export function NeededGradePanel({ semId, classId, gradeData, editable }) {
  const setTargetGrade = useStore(s => s.setTargetGrade)
  const scale = useStore(s => gradeScaleOf(s.settings))
  const passThreshold = useStore(s => passThresholdOf(s.settings))
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const needed = selectNeededGrade(gradeData, passThreshold)
  const target = gradeData?.targetGrade ?? passThreshold

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-muted-foreground">
      <NeedSentence needed={needed} scale={scale} t={t} />
      <span className="flex items-center gap-2">
        {t.targetGrade}
        {editable
          ? <GradeInput value={target} aria-label={t.targetGrade} onChange={v => setTargetGrade(semId, classId, v ?? passThreshold)} className="h-8 w-14 text-center text-sm tabular-nums" />
          : <strong className="font-semibold text-foreground tabular-nums">{formatGrade(target)}</strong>}
      </span>
    </div>
  )
}
