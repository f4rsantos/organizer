import { addDays, format, startOfWeek } from 'date-fns'
import { zoomPlan, zoomTransforms } from '@/lib/calendar/viewZoom'

const CURRENT_PAGE = '[data-pager-current]'
const ENTER_VAR = '--calendar-zoom-enter'
const LEAVE_VAR = '--calendar-zoom-leave'
const DAYS_IN_WEEK = 7

const dayKey = date => format(date, 'yyyy-MM-dd')

function unionRect(rects) {
  const left = Math.min(...rects.map(rect => rect.left))
  const top = Math.min(...rects.map(rect => rect.top))
  const right = Math.max(...rects.map(rect => rect.right))
  const bottom = Math.max(...rects.map(rect => rect.bottom))
  return { left, top, width: right - left, height: bottom - top }
}

function daysOf(unit, date, weekStartsOn) {
  if (unit === 'day') return [date]
  const start = startOfWeek(date, { weekStartsOn })
  return Array.from({ length: DAYS_IN_WEEK }, (_, index) => addDays(start, index))
}

function focusElements(page, unit, date, weekStartsOn) {
  const month = page.querySelector(`[data-calendar-month="${format(date, 'yyyy-MM')}"]`)
  if (unit === 'month') return month ? [month] : []
  return daysOf(unit, date, weekStartsOn)
    .map(day => (month ?? page).querySelector(`[data-calendar-day="${dayKey(day)}"]`))
    .filter(Boolean)
}

function measure(surface, { unit, date, weekStartsOn }) {
  const page = surface?.querySelector(CURRENT_PAGE)
  const elements = page ? focusElements(page, unit, date, weekStartsOn) : []
  if (elements.length === 0) return null
  const bounds = surface.getBoundingClientRect()
  const focus = unionRect(elements.map(element => element.getBoundingClientRect()))
  const isFullHeightColumn = focus.height > bounds.height
  return zoomTransforms(bounds, isFullHeightColumn ? { ...focus, top: bounds.top, height: bounds.height } : focus)
}

export function zoomCalendar({ from, to, date, weekStartsOn, surfaceRef, update }) {
  const root = document.documentElement
  const plan = zoomPlan(from, to)
  const target = { unit: plan?.unit, date, weekStartsOn }
  const before = plan?.direction === 'in' ? measure(surfaceRef.current, target) : null
  update()
  const after = plan?.direction === 'out' ? measure(surfaceRef.current, target) : null

  root.dataset.calendarZoom = plan?.direction ?? ''
  const transforms = before ?? after
  if (!transforms) {
    root.style.removeProperty(ENTER_VAR)
    root.style.removeProperty(LEAVE_VAR)
    return
  }
  const zoomingIn = plan.direction === 'in'
  root.style.setProperty(ENTER_VAR, zoomingIn ? transforms.shrink : transforms.enlarge)
  root.style.setProperty(LEAVE_VAR, zoomingIn ? transforms.enlarge : transforms.shrink)
}
