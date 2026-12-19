import { differenceInCalendarDays, format, isValid, parseISO } from 'date-fns'

export function formatDueDate(iso) {
  if (!iso) return ''
  const date = parseISO(iso)
  if (!isValid(date)) return iso
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return format(date, sameYear ? 'd MMM' : 'd MMM yyyy')
}

const DUE_SOON_DAYS = 1

export function dueStatus(iso, now) {
  if (!iso) return null
  const date = parseISO(iso)
  if (!isValid(date)) return null
  const daysLeft = differenceInCalendarDays(date, now)
  if (daysLeft < 0) return 'overdue'
  if (daysLeft <= DUE_SOON_DAYS) return 'soon'
  return null
}
