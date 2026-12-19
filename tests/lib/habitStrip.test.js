import { describe, it, expect } from 'vitest'
import { habitStrip } from '../../src/lib/habits'

const MON = new Date(2026, 11, 14, 9).getTime()
const NOW = new Date(2026, 11, 17, 12)
const checkIn = { at: MON, note: '' }

describe('habitStrip', () => {
  it('shows the current week for a daily habit, marking done, today and the days still ahead', () => {
    const habit = { cadenceDays: 1, createdAt: MON, checkIns: { '2026-12-14': checkIn, '2026-12-16': checkIn } }
    const strip = habitStrip(habit, NOW)
    expect(strip.map(d => d.key)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'])
    expect(strip.map(d => d.done)).toEqual([true, false, true, false, false, false, false])
    expect(strip.findIndex(d => d.current)).toBe(3)
    expect(strip.map(d => d.future)).toEqual([false, false, false, false, true, true, true])
  })

  it('marks days off a custom weekday schedule as rest', () => {
    const habit = { cadenceDays: 'custom', weekdays: [1, 3, 5], createdAt: MON, checkIns: {} }
    expect(habitStrip(habit, NOW).map(d => d.rest)).toEqual([false, true, false, true, false, true, true])
  })

  it('does not show days before the habit existed as missed', () => {
    const habit = { cadenceDays: 1, createdAt: new Date(2026, 11, 16).getTime(), checkIns: {} }
    expect(habitStrip(habit, NOW).map(d => d.before)).toEqual([true, true, false, false, false, false, false])
  })

  it('shows the latest periods ending with the current one for a weekly habit', () => {
    const habit = { cadenceDays: 7, createdAt: new Date(2026, 9, 1).getTime(), checkIns: { '2026-12-07': checkIn } }
    const strip = habitStrip(habit, NOW)
    expect(strip).toHaveLength(7)
    expect(strip[6]).toMatchObject({ key: '2026-12-14', current: true })
    expect(strip[5]).toMatchObject({ key: '2026-12-07', done: true })
  })
})
