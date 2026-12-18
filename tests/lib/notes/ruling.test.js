import { describe, it, expect } from 'vitest'
import { dominantFontSize, ruledLine } from '../../../src/lib/notes/ruling.js'

describe('dominantFontSize', () => {
  it('follows the size most of the note is written in', () => {
    expect(dominantFontSize([{ size: 24, length: 80 }, { size: 15, length: 12 }], 15)).toBe(24)
  })

  it('adds up scattered runs of the same size', () => {
    expect(dominantFontSize([{ size: 30, length: 10 }, { size: 18, length: 6 }, { size: 18, length: 6 }], 15)).toBe(18)
  })

  it('uses the body size for an empty note', () => {
    expect(dominantFontSize([], 15)).toBe(15)
  })
})

describe('ruledLine', () => {
  it('spaces the paper wider for bigger text, on whole pixels so lines stay crisp', () => {
    expect(ruledLine(15).spacing).toBe(26)
    expect(ruledLine(24).spacing).toBe(41)
  })

  it('puts the rule under the text, inside its own line', () => {
    for (const size of [12, 15, 24, 36]) {
      const { spacing, offset } = ruledLine(size)
      expect(offset).toBeGreaterThan(spacing / 2)
      expect(offset).toBeLessThan(spacing)
    }
  })
})
