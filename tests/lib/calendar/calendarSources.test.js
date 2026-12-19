import { describe, expect, it } from 'vitest'
import { eventSource, filterCalendarSources } from '@/lib/calendar/calendarSources'

const personal = { id: 'p', title: 'Dentist' }
const lesson = { id: 'l', title: 'Calculus II', importId: 'imp1' }
const synced = { id: 'g', title: 'Standup', googleEventId: 'abc' }

const input = {
  events: [personal, lesson, synced],
  providerEvents: { eiCalendar: [{ id: 'ei-1', title: 'Exam' }] },
  tasks: [{ id: 't', title: 'Problem set 7' }],
  holidays: [{ id: 'h', name: 'Christmas' }],
}

describe('eventSource', () => {
  it('files imported schedule lessons under the class timetable', () => {
    expect(eventSource(lesson)).toBe('timetable')
  })

  it('files Google-synced events under Google', () => {
    expect(eventSource(synced)).toBe('google')
  })

  it('files everything else under personal', () => {
    expect(eventSource(personal)).toBe('personal')
  })
})

describe('filterCalendarSources', () => {
  it('shows everything when nothing is hidden', () => {
    const out = filterCalendarSources(input, [])
    expect(out.events.map(e => e.id)).toEqual(['p', 'l', 'g'])
    expect(out.providerEvents.map(e => e.id)).toEqual(['ei-1'])
    expect(out.tasks).toHaveLength(1)
    expect(out.holidays).toHaveLength(1)
  })

  it('hides only the lessons when the timetable is switched off', () => {
    const out = filterCalendarSources(input, ['timetable'])
    expect(out.events.map(e => e.id)).toEqual(['p', 'g'])
  })

  it('hides an app feed by its app id', () => {
    expect(filterCalendarSources(input, ['eiCalendar']).providerEvents).toEqual([])
  })

  it('hides task deadlines and holidays independently', () => {
    const out = filterCalendarSources(input, ['deadlines', 'holidays'])
    expect(out.tasks).toEqual([])
    expect(out.holidays).toEqual([])
    expect(out.events).toHaveLength(3)
  })
})
