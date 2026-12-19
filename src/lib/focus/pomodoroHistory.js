import {
  aggregateIdFor,
  getPomodoroAbandonedCount,
  getPomodoroCompletedCount,
  getPomodoroTimestamp,
  isPomodoroAggregate,
  pomodoroFocusSecsRaw,
} from '@/components/focus/pomodoro/utils'
import { toDateKey } from '@/lib/taskReminders'

const EARLIEST_REAL_TIMESTAMP = Date.UTC(2000, 0, 1)

function dayOf(pomodoro) {
  if (isPomodoroAggregate(pomodoro)) return pomodoro.day ?? null
  const ts = getPomodoroTimestamp(pomodoro)
  return ts >= EARLIEST_REAL_TIMESTAMP ? toDateKey(new Date(ts)) : null
}

function addToTotal(total, day, pomodoro) {
  return {
    id: aggregateIdFor(day),
    kind: 'aggregate',
    ...(day ? { day } : {}),
    completedCount: (total?.completedCount ?? 0) + getPomodoroCompletedCount(pomodoro),
    abandonedCount: (total?.abandonedCount ?? 0) + getPomodoroAbandonedCount(pomodoro),
    focusSecs: (total?.focusSecs ?? 0) + pomodoroFocusSecsRaw(pomodoro),
  }
}

export function foldPomodoros(pomodoros, isCurrent) {
  const current = []
  const totals = new Map()
  pomodoros.forEach(pomodoro => {
    if (!isPomodoroAggregate(pomodoro) && isCurrent(pomodoro)) {
      current.push(pomodoro)
      return
    }
    const day = dayOf(pomodoro)
    totals.set(day, addToTotal(totals.get(day), day, pomodoro))
  })
  return [...current, ...totals.values()]
}
