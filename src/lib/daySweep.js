import { toDateKey } from './taskReminders'

export const DEFAULT_SWEEP_TIME = '21:00'

export function isSweepDue({ settings, now, lastDay }) {
  const sweep = settings?.daySweep
  if (sweep?.enabled !== true || lastDay === toDateKey(now)) return false
  const [hour, minute] = (sweep.time || DEFAULT_SWEEP_TIME).split(':').map(Number)
  return now.getHours() * 60 + now.getMinutes() >= hour * 60 + minute
}

export function sweepTasks(tasks, today) {
  return (tasks ?? [])
    .filter(task => task.dueDate && task.dueDate <= today && !task.done && !task.recurrence && task.views?.list !== false)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}

export function moveToDay(task, day, dateToWeek) {
  const week = dateToWeek(day)
  if (!Number.isFinite(week)) return { dueDate: day }
  const singleWeek = task.weekStart === task.weekEnd
  return {
    dueDate: day,
    weekStart: singleWeek ? week : task.weekStart,
    weekEnd: singleWeek ? week : Math.max(task.weekEnd, week),
  }
}
