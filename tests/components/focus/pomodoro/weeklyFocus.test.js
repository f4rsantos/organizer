import { describe, it, expect } from 'vitest'
import { getWeeklyFocus } from '../../../../src/components/focus/pomodoro/utils.js'

const at = (day, hour = 10) => new Date(2026, 11, day, hour).getTime()
const entry = (day, mins) => ({ id: `${day}-${mins}`, createdAt: at(day), focusSecs: mins * 60 - 1 })
const FRIDAY = at(18)

describe('getWeeklyFocus', () => {
  it('puts focus on the day it happened, in the current week', () => {
    const { days } = getWeeklyFocus([entry(14, 25), entry(14, 25), entry(18, 50)], FRIDAY)
    expect(days.map(d => d.secs / 60)).toEqual([0, 50, 0, 0, 0, 50, 0])
  })

  it('leaves this week empty when all focus was earlier', () => {
    const { days, weeks } = getWeeklyFocus([entry(8, 70)], FRIDAY)
    expect(days.every(d => d.secs === 0)).toBe(true)
    expect(weeks).toEqual([{ weekTs: at(6, 0), totalSecs: 4200, avgDaySecs: 600 }])
  })

  it('never pins a rolled-up total, which has no dates, to a day', () => {
    const rolledUp = { id: 'a', kind: 'aggregate', completedCount: 4, abandonedCount: 0, focusSecs: 6000, createdAt: FRIDAY }
    const { days, weeks } = getWeeklyFocus([rolledUp], FRIDAY)
    expect(days.every(d => d.secs === 0)).toBe(true)
    expect(weeks).toEqual([])
  })
})
