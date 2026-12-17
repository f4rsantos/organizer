import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUndoToasts } from '@/lib/undoToast'

describe('undo toasts', () => {
  let toasts
  beforeEach(() => { toasts = createUndoToasts() })

  it('shows the message so the user knows what just happened', () => {
    toasts.show({ message: 'Task deleted', undo: () => {} })
    expect(toasts.current().message).toBe('Task deleted')
  })

  it('replaces the previous toast instead of stacking', () => {
    toasts.show({ message: 'First', undo: () => {} })
    toasts.show({ message: 'Second', undo: () => {} })
    expect(toasts.current().message).toBe('Second')
  })

  it('runs the undo once and closes, so a double tap cannot restore twice', () => {
    const undo = vi.fn()
    toasts.show({ message: 'Task deleted', undo })
    toasts.undo()
    toasts.undo()
    expect(undo).toHaveBeenCalledTimes(1)
    expect(toasts.current()).toBeNull()
  })

  it('dismissing an older toast does not close a newer one', () => {
    const first = toasts.show({ message: 'First', undo: () => {} })
    toasts.show({ message: 'Second', undo: () => {} })
    toasts.dismiss(first)
    expect(toasts.current().message).toBe('Second')
  })

  it('tells subscribers when the toast changes', () => {
    const listener = vi.fn()
    toasts.subscribe(listener)
    toasts.show({ message: 'Task deleted', undo: () => {} })
    expect(listener).toHaveBeenCalled()
  })
})
