import { describe, it, expect } from 'vitest'
import { liquidEdgeTransition } from '../../../src/lib/motion/liquidEdges.js'

const easingOf = (transition, edge) => transition.split(', ').find(part => part.startsWith(`${edge} `)).slice(edge.length + 1)

describe('liquidEdgeTransition', () => {
  it('lets the edge facing the destination lead and the other trail behind', () => {
    const down = liquidEdgeTransition({ left: 0, top: 0 }, { left: 0, top: 80 })
    const up = liquidEdgeTransition({ left: 0, top: 80 }, { left: 0, top: 0 })
    expect(easingOf(down, 'bottom')).toBe(easingOf(up, 'top'))
    expect(easingOf(down, 'top')).toBe(easingOf(up, 'bottom'))
    expect(easingOf(down, 'top')).not.toBe(easingOf(down, 'bottom'))
  })

  it('treats sideways moves the same way', () => {
    const right = liquidEdgeTransition({ left: 0, top: 0 }, { left: 90, top: 0 })
    const down = liquidEdgeTransition({ left: 0, top: 0 }, { left: 0, top: 80 })
    expect(easingOf(right, 'right')).toBe(easingOf(down, 'bottom'))
    expect(easingOf(right, 'left')).toBe(easingOf(down, 'top'))
  })
})
