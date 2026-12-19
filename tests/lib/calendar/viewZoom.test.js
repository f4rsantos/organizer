import { describe, it, expect } from 'vitest'
import { zoomPlan, zoomTransforms } from '../../../src/lib/calendar/viewZoom.js'

describe('zoomPlan', () => {
  it('zooms in on the smaller unit, measured in the view being left', () => {
    expect(zoomPlan('month', 'day')).toEqual({ direction: 'in', unit: 'day' })
    expect(zoomPlan('year', 'month')).toEqual({ direction: 'in', unit: 'month' })
  })

  it('zooms out around the unit being left, measured in the view being entered', () => {
    expect(zoomPlan('day', 'week')).toEqual({ direction: 'out', unit: 'day' })
    expect(zoomPlan('week', 'month')).toEqual({ direction: 'out', unit: 'week' })
  })

  it('has nothing to zoom when the view stays the same', () => {
    expect(zoomPlan('week', 'week')).toBe(null)
  })
})

describe('zoomTransforms', () => {
  const surface = { left: 100, top: 50, width: 700, height: 600 }

  it('enlarges the focus until it fills the surface, and shrinks the surface onto it', () => {
    const focus = { left: 300, top: 250, width: 100, height: 150 }
    expect(zoomTransforms(surface, focus)).toEqual({
      enlarge: 'matrix(7, 0, 0, 4, -1400, -800)',
      shrink: 'matrix(0.142857, 0, 0, 0.25, 200, 200)',
    })
  })

  it('gives up when the focus has no size', () => {
    expect(zoomTransforms(surface, { left: 0, top: 0, width: 0, height: 0 })).toBe(null)
  })
})
