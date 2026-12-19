import { useShallow } from 'zustand/react/shallow'
import { useMergedTasks } from '@/hooks/useMergedTasks'
import { useWeekContext } from '@/hooks/useWeekContext'
import { fmtDuration } from '@/components/focus/pomodoro/utils'
import { formatGrade } from '@/lib/gradeUtils'
import { completedInWeek, focusBetween, gradeChange } from '@/lib/weeklyReview/weeklyReview'
import { selectSemesterGPA } from '@/store/selectors'
import { useStore } from '@/store/useStore'

function movementText(change) {
  if (change === null || Math.abs(change) < 0.05) return '—'
  return `${change > 0 ? '+' : '−'}${formatGrade(Math.abs(change))}`
}

export function useWeeklyReview(t) {
  const { mode, semester, currentWeek, weekDateBounds, weekDateRange } = useWeekContext()
  const semesterId = semester?.id ?? null
  const tasks = useMergedTasks(semesterId)
  const { pomodoros, tracksFocus, workMode, baseline } = useStore(useShallow(s => ({
    pomodoros: s.pomodoros,
    tracksFocus: s.settings?.pomodoro?.enabled === true && s.settings?.pomodoro?.trackStats === true,
    workMode: s.settings?.workMode === true,
    baseline: s.settings?.weeklyReviewGrades,
  })))
  const average = useStore(s => (semesterId ? selectSemesterGPA(semesterId, s) : null))

  if (!currentWeek || !weekDateBounds(currentWeek)) return null

  const range = weekDateRange(currentWeek)
  const lastWeek = currentWeek > 1 ? { week: currentWeek - 1, bounds: weekDateBounds(currentWeek - 1) } : null
  const comparison = format => (lastWeek ? t.weeklyReviewLastWeek(format(lastWeek)) : null)
  const tasksIn = ({ week, bounds }) => completedInWeek(tasks, week, bounds)
  const focusIn = ({ bounds }) => fmtDuration(focusBetween(pomodoros, bounds))
  const thisWeek = { week: currentWeek, bounds: weekDateBounds(currentWeek) }
  const change = gradeChange(baseline, { semesterId, week: currentWeek, average })

  return {
    range: range ? `${range.start} – ${range.end}` : t.weekLabel(currentWeek),
    tasks: { value: tasksIn(thisWeek), detail: comparison(tasksIn) },
    focus: tracksFocus ? { value: focusIn(thisWeek), detail: comparison(focusIn) } : null,
    grades: mode !== 'none' && !workMode && average !== null
      ? { value: movementText(change), detail: change === null ? t.weeklyReviewNoGrades : t.weeklyReviewAverage(formatGrade(average)) }
      : null,
  }
}
