import { describe, it, expect } from 'vitest'
import { isSweepDue, moveToDay, sweepTasks } from '../../src/lib/daySweep.js'

const settings = { daySweep: { enabled: true, time: '21:00' } }
const at = (hour, minute = 0) => new Date(2026, 11, 16, hour, minute)

describe('isSweepDue', () => {
  it('asks once, from the chosen hour on', () => {
    expect(isSweepDue({ settings, now: at(20, 59), lastDay: null })).toBe(false)
    expect(isSweepDue({ settings, now: at(21), lastDay: '2026-12-15' })).toBe(true)
    expect(isSweepDue({ settings, now: at(22), lastDay: '2026-12-16' })).toBe(false)
  })

  it('stays silent unless it was switched on', () => {
    expect(isSweepDue({ settings: {}, now: at(23), lastDay: null })).toBe(false)
  })
})

describe('sweepTasks', () => {
  it('lists only open, dated, one-off tasks due by today', () => {
    const tasks = [
      { id: 'open', dueDate: '2026-12-16' },
      { id: 'late', dueDate: '2026-12-10' },
      { id: 'done', dueDate: '2026-12-16', done: true },
      { id: 'future', dueDate: '2026-12-17' },
      { id: 'undated' },
      { id: 'repeats', dueDate: '2026-12-16', recurrence: { freq: 'daily' } },
      { id: 'boardOnly', dueDate: '2026-12-16', views: { list: false, kanban: true } },
    ]
    expect(sweepTasks(tasks, '2026-12-16').map(t => t.id)).toEqual(['late', 'open'])
  })
})

describe('moveToDay', () => {
  const dateToWeek = () => 13

  it('moves a one-week task into the week of its new day', () => {
    expect(moveToDay({ weekStart: 12, weekEnd: 12 }, '2026-12-21', dateToWeek)).toEqual({ dueDate: '2026-12-21', weekStart: 13, weekEnd: 13 })
  })

  it('keeps the start of a longer task and stretches its end', () => {
    expect(moveToDay({ weekStart: 10, weekEnd: 12 }, '2026-12-21', dateToWeek)).toEqual({ dueDate: '2026-12-21', weekStart: 10, weekEnd: 13 })
  })

  it('leaves the weeks alone when there is no semester to count from', () => {
    expect(moveToDay({ weekStart: 1, weekEnd: 1 }, '2026-12-21', () => null)).toEqual({ dueDate: '2026-12-21' })
  })
})
