import { describe, expect, it } from 'vitest'
import { nextShrunk } from '@/lib/motion/scrollShrink'

describe('nextShrunk', () => {
  it('shrinks the bar once the user scrolls down past the top of the page', () => {
    expect(nextShrunk(false, { top: 200, delta: 30 })).toBe(true)
  })

  it('keeps the bar expanded near the top so short pages never hide it', () => {
    expect(nextShrunk(false, { top: 40, delta: 30 })).toBe(false)
  })

  it('ignores small jitters so the bar does not flicker while reading', () => {
    expect(nextShrunk(false, { top: 300, delta: 4 })).toBe(false)
    expect(nextShrunk(true, { top: 300, delta: -4 })).toBe(true)
  })

  it('expands again as soon as the user scrolls back up', () => {
    expect(nextShrunk(true, { top: 300, delta: -20 })).toBe(false)
  })

  it('expands when the page is scrolled back to the top', () => {
    expect(nextShrunk(true, { top: 0, delta: -2 })).toBe(false)
  })
})
