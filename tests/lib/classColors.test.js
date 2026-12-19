import { describe, it, expect } from 'vitest'
import { CLASS_COLORS } from '../../src/lib/constants.js'
import { contrastRatio } from '../../src/lib/calendar/contrast.js'

const LIGHT_SURFACES = ['#f3f3f1', '#fbfbfa', '#e8e8e5', '#ffffff']
const DARK_SURFACES = ['#111513', '#1a201d', '#0c0f0d', '#252c28']
const MIN_GRAPHIC_CONTRAST = 3

describe('class colours', () => {
  it.each(CLASS_COLORS)('%s stands out on every light and dark surface', color => {
    const ratios = [...LIGHT_SURFACES, ...DARK_SURFACES].map(surface => contrastRatio(color, surface))
    expect(Math.min(...ratios)).toBeGreaterThanOrEqual(MIN_GRAPHIC_CONTRAST)
  })
})
