import { describe, expect, it } from 'vitest'
import { swipeAction, swipeOffset } from '@/lib/motion/swipeAction'

const WIDTH = 340

describe('swipeAction', () => {
  it('completes the task on a long swipe to the right', () => {
    expect(swipeAction({ dx: 140, dy: 6, width: WIDTH })).toBe('complete')
  })

  it('opens more actions on a long swipe to the left', () => {
    expect(swipeAction({ dx: -140, dy: 4, width: WIDTH })).toBe('more')
  })

  it('does nothing on a short swipe, so a sloppy tap never completes a task', () => {
    expect(swipeAction({ dx: 40, dy: 0, width: WIDTH })).toBeNull()
  })

  it('ignores mostly vertical drags so scrolling the list never triggers an action', () => {
    expect(swipeAction({ dx: 140, dy: 160, width: WIDTH })).toBeNull()
  })
})

describe('swipeOffset', () => {
  it('follows the finger one to one up to the trigger distance', () => {
    expect(swipeOffset(60, WIDTH)).toBe(60)
  })

  it('resists past the trigger distance so the row cannot be dragged off screen', () => {
    const far = swipeOffset(400, WIDTH)
    expect(far).toBeLessThan(400)
    expect(far).toBeGreaterThan(swipeOffset(200, WIDTH))
  })

  it('resists the same way to the left', () => {
    expect(swipeOffset(-400, WIDTH)).toBe(-swipeOffset(400, WIDTH))
  })
})
