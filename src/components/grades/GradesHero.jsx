import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { foldSemesterIntoAvg, formatGrade, gradeScaleOf, passThresholdOf } from '@/lib/gradeUtils'
import { selectSemesterGPA } from '@/store/selectors'
import { ProgressRing } from '@/components/common/ProgressRing'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { GradeInput } from './GradeInput'

const RING_SIZE = 112
const RING_STROKE = 10

function CourseCalculator({ t }) {
  const courseAvg = useStore(s => s.courseAvg ?? { previousAvg: null, numSemesters: 0 })
  const setCourseAvg = useStore(s => s.setCourseAvg)
  const commitSemesters = () => setCourseAvg({ ...courseAvg, numSemesters: Math.max(0, parseInt(courseAvg.numSemesters, 10) || 0) })

  return (
    <div className="grid gap-2 text-sm text-muted-foreground">
      <span>{t.gradesBeforeSemester}</span>
      <span className="flex flex-wrap items-center gap-2">
        <GradeInput value={courseAvg.previousAvg} aria-label={t.previousAvg}
          onChange={v => setCourseAvg({ ...courseAvg, previousAvg: v })}
          className="h-10 w-16 text-center tabular-nums" />
        {t.gradesOver}
        <Input type="number" min="0" max="10" aria-label={t.numSemesters} value={courseAvg.numSemesters}
          onChange={e => setCourseAvg({ ...courseAvg, numSemesters: e.target.value })}
          onBlur={commitSemesters}
          className="h-10 w-14 text-center tabular-nums" />
        {t.gradesSemestersWord}
      </span>
    </div>
  )
}

export function GradesHero({ semId, classes }) {
  const semesters = useStore(s => s.semesters)
  const grades = useStore(s => s.grades)
  const allClasses = useStore(s => s.classes)
  const courseAvg = useStore(s => s.courseAvg ?? { previousAvg: null, numSemesters: 0 })
  const scale = useStore(s => gradeScaleOf(s.settings))
  const passThreshold = useStore(s => passThresholdOf(s.settings))
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)

  const semesterGpa = selectSemesterGPA(semId, { semesters, classes: allClasses, grades })
  const previousAvg = courseAvg.previousAvg ?? 0
  const courseAverage = semesterGpa !== null
    ? foldSemesterIntoAvg(previousAvg, courseAvg.numSemesters ?? 0, semesterGpa)
    : (previousAvg > 0 ? previousAvg : null)
  const failing = semesterGpa !== null && semesterGpa < passThreshold
  const totalEcts = classes.reduce((sum, cls) => sum + (Number(cls.ects) || 0), 0)

  return (
    <section aria-label={t.semesterAvg} className="grid gap-5 rounded-3xl bg-card p-5 md:grid-cols-[1fr_auto] md:items-center md:gap-8 md:p-6">
      <div className="flex items-center gap-5">
        <ProgressRing pct={(semesterGpa ?? 0) / scale} size={RING_SIZE} strokeWidth={RING_STROKE}
          color={failing ? 'var(--destructive)' : 'var(--primary)'}>
          <span className="grid justify-items-center">
            <span className={cn('text-[1.75rem] font-semibold leading-none tracking-tight tabular-nums', failing && 'text-destructive')}>
              {formatGrade(semesterGpa)}
            </span>
            <span className="mt-1 text-xs text-muted-foreground">{t.gradeOutOf(scale)}</span>
          </span>
        </ProgressRing>
        <div className="grid gap-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t.semesterAvg}</p>
          <p className="text-base text-muted-foreground">
            {t.courseAvg} <strong className="font-semibold text-foreground tabular-nums">{formatGrade(courseAverage)}</strong>
          </p>
          <p className="text-xs text-muted-foreground">{t.obSummaryClasses(classes.length)} · {totalEcts} ECTS</p>
        </div>
      </div>
      <div className="shadow-[inset_0_1px_0_var(--border)] pt-4 md:flex md:items-center md:self-stretch md:pt-0 md:pl-8 md:shadow-[inset_1px_0_0_var(--border)]">
        <CourseCalculator t={t} />
      </div>
    </section>
  )
}
