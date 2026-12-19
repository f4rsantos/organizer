import { describe, it, expect } from 'vitest'
import { foldPomodoros } from '../../../src/lib/focus/pomodoroHistory.js'
import { getPomodoroStreaks, getPrevPeriodPomodoros, getWeeklyFocus, summarizePomodoros } from '../../../src/components/focus/pomodoro/utils.js'

const at = (day, hour = 10) => new Date(2026, 11, day, hour).getTime()
const tomato = (day, { hour = 10, abandoned = false, focusSecs = 1500 } = {}) =>
  ({ id: `t${day}-${hour}`, abandoned, focusSecs, createdAt: at(day, hour) })
const after = start => pomodoro => pomodoro.createdAt >= start

describe('foldPomodoros', () => {
  it('keeps one dated total per day for tomatoes outside the current period', () => {
    const folded = foldPomodoros([tomato(8), tomato(8, { hour: 22 }), tomato(9, { abandoned: true, focusSecs: 300 }), tomato(18)], after(at(13, 0)))
    expect(folded.map(p => p.day ?? p.id)).toEqual(['t18-10', '2026-12-08', '2026-12-09'])
    expect(folded[1]).toMatchObject({ completedCount: 2, abandonedCount: 0, focusSecs: 3000 })
    expect(folded[2]).toMatchObject({ completedCount: 0, abandonedCount: 1, focusSecs: 300 })
  })

  it('adds late tomatoes to the total their day already has, under the same id', () => {
    const first = foldPomodoros([tomato(8)], () => false)
    const second = foldPomodoros([...first, tomato(8, { hour: 22 })], () => false)
    expect(second).toHaveLength(1)
    expect(second[0]).toMatchObject({ id: first[0].id, completedCount: 2 })
  })

  it('keeps totals that were merged without dates apart from dated days', () => {
    const undated = { id: 'pomodoro-aggregate', kind: 'aggregate', completedCount: 40, abandonedCount: 2, focusSecs: 60000 }
    const folded = foldPomodoros([undated, tomato(8)], () => false)
    expect(folded.find(p => !p.day)).toEqual(undated)
    expect(summarizePomodoros(folded).completed).toBe(41)
  })
})

describe('stats over folded history', () => {
  it('continues a streak across folded days', () => {
    const today = new Date()
    const daysAgo = n => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n, 9).getTime()
    const history = [3, 2, 1].map(n => ({ id: `d${n}`, focusSecs: 1500, createdAt: daysAgo(n) }))
    const folded = foldPomodoros(history, () => false)
    expect(getPomodoroStreaks([...folded, { id: 'now', createdAt: Date.now() }])).toEqual({ current: 4, best: 4 })
  })

  it('still compares with the previous period', () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const folded = foldPomodoros([{ id: 'y', focusSecs: 1500, createdAt: yesterday.getTime() }], () => false)
    expect(summarizePomodoros(getPrevPeriodPomodoros(folded, 'day')).completed).toBe(1)
  })

  it('lists folded weeks in the weekly averages', () => {
    const { weeks } = getWeeklyFocus(foldPomodoros([tomato(8)], () => false), at(18))
    expect(weeks.map(w => w.weekTs)).toEqual([at(6, 0)])
  })
})
