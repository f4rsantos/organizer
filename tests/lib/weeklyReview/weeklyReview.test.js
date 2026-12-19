import { describe, it, expect } from 'vitest'
import { completedInWeek, focusBetween, gradeBaselineFor, gradeChange } from '../../../src/lib/weeklyReview/weeklyReview.js'

const bounds = { start: new Date(2026, 11, 14), end: new Date(2026, 11, 20) }

describe('completedInWeek', () => {
  it('counts tasks finished in the week, whatever week they were planned for', () => {
    const tasks = [
      { done: true, doneWeek: 12, weekStart: 10 },
      { done: true, doneWeek: 11 },
      { done: false, doneWeek: null, weekStart: 12 },
    ]
    expect(completedInWeek(tasks, 12, bounds)).toBe(1)
  })

  it('counts each ticked occurrence of a repeating task', () => {
    const daily = { recurrence: { freq: 'daily' }, recurrenceExceptions: {
      '2026-12-14': { done: true }, '2026-12-20': { done: true }, '2026-12-13': { done: true }, '2026-12-15': { done: false },
    } }
    expect(completedInWeek([daily], 12, bounds)).toBe(2)
  })
})

describe('focusBetween', () => {
  it('includes the last day of the week and folded day totals', () => {
    const pomodoros = [
      { id: 'a', focusSecs: 1500, createdAt: new Date(2026, 11, 20, 23, 30).getTime() },
      { id: 'b', focusSecs: 1500, createdAt: new Date(2026, 11, 21, 0, 30).getTime() },
      { id: 'c', kind: 'aggregate', day: '2026-12-15', completedCount: 2, abandonedCount: 0, focusSecs: 3000 },
    ]
    expect(focusBetween(pomodoros, bounds)).toBe(4500)
  })
})

describe('grade movement', () => {
  it('compares with the average from before the first change of the week', () => {
    const first = gradeBaselineFor(null, { semesterId: 's', week: 12, average: 13 })
    const later = gradeBaselineFor(first, { semesterId: 's', week: 12, average: 15 })
    expect(gradeChange(later, { semesterId: 's', week: 12, average: 14.5 })).toBeCloseTo(1.5)
  })

  it('starts over in a new week or semester', () => {
    const old = { semesterId: 's', week: 11, average: 10 }
    expect(gradeBaselineFor(old, { semesterId: 's', week: 12, average: 13 }).average).toBe(13)
    expect(gradeChange(old, { semesterId: 's', week: 12, average: 13 })).toBe(null)
  })

  it('reports no change when there was no average to compare with', () => {
    const baseline = gradeBaselineFor(null, { semesterId: 's', week: 12, average: null })
    expect(gradeChange(baseline, { semesterId: 's', week: 12, average: 14 })).toBe(null)
  })
})
