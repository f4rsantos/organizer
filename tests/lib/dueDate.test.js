import { describe, it, expect } from 'vitest'
import { dueStatus } from '../../src/lib/dueDate'

const NOW = new Date(2026, 11, 17, 10, 0)

describe('dueStatus', () => {
  it('is overdue when the due day has passed', () => {
    expect(dueStatus('2026-12-16', NOW)).toBe('overdue')
  })

  it('is due soon on the due day and the day before', () => {
    expect(dueStatus('2026-12-17', NOW)).toBe('soon')
    expect(dueStatus('2026-12-18', NOW)).toBe('soon')
  })

  it('has no status further out or without a date', () => {
    expect(dueStatus('2026-12-19', NOW)).toBe(null)
    expect(dueStatus(null, NOW)).toBe(null)
  })
})
