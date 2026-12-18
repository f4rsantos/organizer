import { describe, it, expect } from 'vitest'
import { fontSizeInPx } from '../../../src/lib/notes/fontSize'

describe('fontSizeInPx', () => {
  it('shows the body size when no size is set', () => {
    expect(fontSizeInPx(null, 15)).toBe(15)
    expect(fontSizeInPx(undefined, 15)).toBe(15)
  })

  it('reads pixel sizes as they are', () => {
    expect(fontSizeInPx('24px', 15)).toBe(24)
  })

  it('converts the em sizes older notes were saved with against the body size', () => {
    expect(fontSizeInPx('1.6em', 15)).toBe(24)
    expect(fontSizeInPx('0.85em', 15)).toBe(13)
  })

  it('falls back to the body size for values it cannot read', () => {
    expect(fontSizeInPx('large', 15)).toBe(15)
  })
})
