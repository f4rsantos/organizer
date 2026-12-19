import { describe, it, expect } from 'vitest'
import { quietTasks } from '../../src/lib/quietTasks.js'

const TODAY = '2026-12-16'
const ids = (tasks, currentWeek = 12) => quietTasks({ tasks, today: TODAY, currentWeek }).map(t => t.id)

describe('quietTasks', () => {
  it('shows the next three, overdue first, then today in time order', () => {
    const tasks = [
      { id: 'evening', dueDate: TODAY, startTime: '18:00' },
      { id: 'anytime', dueDate: TODAY },
      { id: 'late', dueDate: '2026-12-14' },
      { id: 'noon', dueDate: TODAY, startTime: '12:00' },
    ]
    expect(ids(tasks)).toEqual(['late', 'noon', 'evening'])
  })

  it('pulls in the next task once one is done', () => {
    const tasks = ['a', 'b', 'c', 'd'].map(id => ({ id, dueDate: TODAY }))
    expect(ids(tasks.map(t => ({ ...t, done: t.id === 'a' })))).toEqual(['b', 'c', 'd'])
  })

  it('fills free places with undated tasks of this week, never with later due dates', () => {
    const tasks = [
      { id: 'week', weekStart: 12, weekEnd: 12 },
      { id: 'otherWeek', weekStart: 13, weekEnd: 13 },
      { id: 'tomorrow', dueDate: '2026-12-17', weekStart: 12, weekEnd: 12 },
      { id: 'today', dueDate: TODAY, weekStart: 12, weekEnd: 12 },
    ]
    expect(ids(tasks)).toEqual(['today', 'week'])
  })

  it('shows only today\'s occurrence of a repeating task, and not once it is ticked', () => {
    const daily = { id: 'r', dueDate: '2026-12-10', recurrence: { freq: 'daily', interval: 1 } }
    expect(ids([daily])).toEqual(['r::2026-12-16'])
    expect(ids([{ ...daily, recurrenceExceptions: { [TODAY]: { done: true } } }])).toEqual([])
  })
})
