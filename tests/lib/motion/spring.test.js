import { describe, expect, it } from 'vitest'
import { LENS_SPRING, lensScale, settleTime, stepSpring } from '@/lib/motion/spring'

const FRAME = 1 / 60

function run(config, from, to, seconds, frame = FRAME) {
  let state = { position: from, velocity: 0 }
  const trace = []
  for (let t = 0; t < seconds; t += frame) {
    state = stepSpring(state, to, config, frame)
    trace.push(state.position)
  }
  return { state, trace }
}

describe('stepSpring', () => {
  it('brings the lens to its target tab within half a second', () => {
    const { state } = run(LENS_SPRING, 0, 132, 0.5)
    expect(Math.abs(state.position - 132)).toBeLessThan(0.5)
  })

  it('overshoots the target by only a few percent, so it never wobbles visibly', () => {
    const { trace } = run(LENS_SPRING, 0, 100, 1)
    expect(Math.max(...trace)).toBeLessThan(106)
    expect(Math.max(...trace)).toBeGreaterThan(100)
  })

  it('lands on the same path when a slow device delivers frames late', () => {
    const smooth = run(LENS_SPRING, 0, 100, 0.3, 1 / 120).state.position
    const choppy = run(LENS_SPRING, 0, 100, 0.3, 1 / 15).state.position
    expect(Math.abs(smooth - choppy)).toBeLessThan(1)
  })
})

describe('settleTime', () => {
  it('reports a travel time short enough to feel immediate but long enough to be seen', () => {
    const seconds = settleTime(LENS_SPRING, 132)
    expect(seconds).toBeGreaterThan(0.18)
    expect(seconds).toBeLessThan(0.5)
  })
})

describe('lensScale', () => {
  it('keeps the lens round when it is not moving', () => {
    expect(lensScale(0, 1)).toEqual({ x: 1, y: 1 })
  })

  it('stretches along the travel direction and flattens, more when faster', () => {
    const slow = lensScale(300, 1)
    const fast = lensScale(1200, 1)
    expect(fast.x).toBeGreaterThan(slow.x)
    expect(fast.y).toBeLessThan(1)
  })

  it('caps the stretch so a fling never turns the lens into a streak', () => {
    expect(lensScale(100000, 1).x).toBeLessThanOrEqual(1.2)
    expect(lensScale(-100000, 1).x).toBeLessThanOrEqual(1.2)
  })

  it('applies the lift on top of the stretch', () => {
    expect(lensScale(0, 1.1)).toEqual({ x: 1.1, y: 1.1 })
  })
})
