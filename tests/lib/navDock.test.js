import { describe, expect, it, vi } from 'vitest'
import { createNavDock } from '@/lib/navDock'

describe('nav dock', () => {
  it('docks the add action of the tab that registered it', () => {
    const dock = createNavDock()
    const action = { label: 'New task', onClick: () => {} }
    dock.register('tasks', action)
    expect(dock.get('tasks')).toBe(action)
  })

  it('does not dock another tab\'s action, so a hidden screen never owns the button', () => {
    const dock = createNavDock()
    dock.register('tasks', { label: 'New task', onClick: () => {} })
    expect(dock.get('calendar')).toBeNull()
  })

  it('removes the action when its screen unmounts', () => {
    const dock = createNavDock()
    const unregister = dock.register('notes', { label: 'New note', onClick: () => {} })
    unregister()
    expect(dock.get('notes')).toBeNull()
  })

  it('an old unregister does not remove a newer registration for the same tab', () => {
    const dock = createNavDock()
    const stale = dock.register('notes', { label: 'Old', onClick: () => {} })
    const fresh = { label: 'New', onClick: () => {} }
    dock.register('notes', fresh)
    stale()
    expect(dock.get('notes')).toBe(fresh)
  })

  it('notifies subscribers on change', () => {
    const dock = createNavDock()
    const listener = vi.fn()
    dock.subscribe(listener)
    dock.register('tasks', { label: 'New task', onClick: () => {} })
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
