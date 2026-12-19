import { addDays } from 'date-fns'
import { getPomodoroTimestamp, pomodoroFocusSecsRaw } from '@/components/focus/pomodoro/utils'
import { toDateKey } from '@/lib/taskReminders'

function occurrencesDone(task, bounds) {
  const first = toDateKey(bounds.start)
  const last = toDateKey(bounds.end)
  return Object.entries(task.recurrenceExceptions ?? {})
    .filter(([day, entry]) => entry?.done === true && day >= first && day <= last)
    .length
}

export function completedInWeek(tasks, week, bounds) {
  return (tasks ?? []).reduce((count, task) => {
    if (task.recurrence) return count + occurrencesDone(task, bounds)
    return count + (task.done && task.doneWeek === week ? 1 : 0)
  }, 0)
}

export function focusBetween(pomodoros, bounds) {
  const from = bounds.start.getTime()
  const until = addDays(bounds.end, 1).getTime()
  return (pomodoros ?? [])
    .filter(pomodoro => {
      const ts = getPomodoroTimestamp(pomodoro)
      return ts >= from && ts < until
    })
    .reduce((secs, pomodoro) => secs + pomodoroFocusSecsRaw(pomodoro), 0)
}

function isSameWeek(baseline, { semesterId, week }) {
  return baseline?.semesterId === semesterId && baseline?.week === week
}

export function gradeBaselineFor(previous, current) {
  return isSameWeek(previous, current) ? previous : current
}

export function gradeChange(baseline, current) {
  if (!isSameWeek(baseline, current) || baseline.average === null || current.average === null) return null
  return current.average - baseline.average
}
