import { describe, it, expect } from 'vitest'
import { noteDateParts } from '../../../src/lib/notes/noteDateLabel'

const NOW = new Date(2026, 11, 18, 15, 0)

describe('noteDateParts', () => {
  it('calls anything edited since midnight today', () => {
    expect(noteDateParts(new Date(2026, 11, 18, 0, 5).getTime(), NOW)).toEqual({ kind: 'today' })
  })

  it('names the weekday, Monday first, for the six days before today', () => {
    expect(noteDateParts(new Date(2026, 11, 14, 22).getTime(), NOW)).toEqual({ kind: 'weekday', index: 0 })
    expect(noteDateParts(new Date(2026, 11, 12, 9).getTime(), NOW)).toEqual({ kind: 'weekday', index: 5 })
  })

  it('falls back to day and month a week or more back, adding the year only when it differs', () => {
    expect(noteDateParts(new Date(2026, 11, 11).getTime(), NOW)).toEqual({ kind: 'date', day: 11, month: 11, year: null })
    expect(noteDateParts(new Date(2025, 2, 4).getTime(), NOW)).toEqual({ kind: 'date', day: 4, month: 2, year: 2025 })
  })

  it('treats a missing or future timestamp as today rather than inventing a date', () => {
    expect(noteDateParts(undefined, NOW)).toEqual({ kind: 'today' })
    expect(noteDateParts(new Date(2026, 11, 20).getTime(), NOW)).toEqual({ kind: 'today' })
  })
})
