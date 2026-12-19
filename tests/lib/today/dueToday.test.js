import { describe, it, expect } from 'vitest'
import { dueTodayTasks } from '../../../src/lib/today/dueToday'

const TODAY = '2026-12-18'

describe('dueTodayTasks', () => {
  it('lists open tasks due today and overdue ones, overdue first, then by time', () => {
    const tasks = [
      { id: 'later', title: 'Later', dueDate: TODAY, startTime: '18:00' },
      { id: 'early', title: 'Early', dueDate: TODAY, startTime: '09:00' },
      { id: 'late', title: 'Late', dueDate: '2026-12-15' },
      { id: 'untimed', title: 'Untimed', dueDate: TODAY },
    ]
    const rows = dueTodayTasks(tasks, TODAY)
    expect(rows.map(row => row.task.id)).toEqual(['late', 'early', 'later', 'untimed'])
    expect(rows.map(row => row.overdue)).toEqual([true, false, false, false])
  })

  it('leaves out done tasks, future tasks, undated tasks and repeating ones', () => {
    const tasks = [
      { id: 'done', dueDate: TODAY, done: true },
      { id: 'future', dueDate: '2026-12-19' },
      { id: 'undated' },
      { id: 'repeat', dueDate: '2026-12-10', recurrence: { every: 1 } },
    ]
    expect(dueTodayTasks(tasks, TODAY)).toEqual([])
  })

  it('keeps a task that was just ticked off today so it can be unticked', () => {
    const tasks = [{ id: 'fresh', dueDate: TODAY, done: true }]
    expect(dueTodayTasks(tasks, TODAY, new Set(['fresh'])).map(row => row.task.id)).toEqual(['fresh'])
  })
})
