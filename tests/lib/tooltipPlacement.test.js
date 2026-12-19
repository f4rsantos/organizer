import { describe, it, expect } from 'vitest'
import { placeTooltip } from '../../src/lib/tooltipPlacement'

const VIEWPORT = { width: 1000, height: 800 }
const TIP = { width: 80, height: 28 }

describe('placeTooltip', () => {
  it('centres the tooltip below the element with a gap', () => {
    const anchor = { left: 100, top: 100, width: 40, height: 40 }
    expect(placeTooltip(anchor, TIP, VIEWPORT)).toEqual({ x: 80, y: 148, side: 'bottom' })
  })

  it('flips above when there is no room below', () => {
    const anchor = { left: 100, top: 760, width: 40, height: 30 }
    expect(placeTooltip(anchor, TIP, VIEWPORT)).toEqual({ x: 80, y: 724, side: 'top' })
  })

  it('keeps the tooltip inside the screen edges', () => {
    const left = placeTooltip({ left: 0, top: 100, width: 20, height: 20 }, TIP, VIEWPORT)
    const right = placeTooltip({ left: 990, top: 100, width: 10, height: 20 }, TIP, VIEWPORT)
    expect(left.x).toBe(8)
    expect(right.x).toBe(1000 - 80 - 8)
  })
})
