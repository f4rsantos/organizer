import { differenceInCalendarDays } from 'date-fns'

const WEEKDAY_WINDOW_DAYS = 6

function mondayFirstIndex(date) {
  return (date.getDay() + 6) % 7
}

export function noteDateParts(timestamp, now = new Date()) {
  if (!Number.isFinite(timestamp)) return { kind: 'today' }
  const at = new Date(timestamp)
  const daysAgo = differenceInCalendarDays(now, at)
  if (daysAgo <= 0) return { kind: 'today' }
  if (daysAgo <= WEEKDAY_WINDOW_DAYS) return { kind: 'weekday', index: mondayFirstIndex(at) }
  return {
    kind: 'date',
    day: at.getDate(),
    month: at.getMonth(),
    year: at.getFullYear() === now.getFullYear() ? null : at.getFullYear(),
  }
}

export function noteDateLabel(timestamp, t, now = new Date()) {
  const parts = noteDateParts(timestamp, now)
  if (parts.kind === 'today') return t.notesToday
  if (parts.kind === 'weekday') return t.weekdaysShort[parts.index]
  const month = t.months[parts.month].slice(0, 3)
  return parts.year ? `${parts.day} ${month} ${parts.year}` : `${parts.day} ${month}`
}
