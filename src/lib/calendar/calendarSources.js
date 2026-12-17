export const PERSONAL_SOURCE = 'personal'
export const TIMETABLE_SOURCE = 'timetable'
export const GOOGLE_SOURCE = 'google'
export const DEADLINES_SOURCE = 'deadlines'
export const HOLIDAYS_SOURCE = 'holidays'

export function eventSource(event) {
  if (event?.importId) return TIMETABLE_SOURCE
  if (event?.googleEventId) return GOOGLE_SOURCE
  return PERSONAL_SOURCE
}

export function filterCalendarSources({ events = [], providerEvents = {}, tasks = [], holidays = [] }, hidden = []) {
  const off = new Set(hidden)
  return {
    events: events.filter(event => !off.has(eventSource(event))),
    providerEvents: Object.entries(providerEvents)
      .filter(([id]) => !off.has(id))
      .flatMap(([, list]) => list ?? []),
    tasks: off.has(DEADLINES_SOURCE) ? [] : tasks,
    holidays: off.has(HOLIDAYS_SOURCE) ? [] : holidays,
  }
}
