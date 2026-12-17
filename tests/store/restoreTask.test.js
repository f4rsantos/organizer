import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { resetStateDb } from '../helpers/testStorage.js'
import { useStore } from '../../src/store/useStore.js'

beforeEach(async () => {
  vi.resetModules()
  await resetStateDb()
  useStore.setState({ tasks: [], kanban: {}, hydrated: true })
})

describe('restoreTask (undo delete)', () => {
  it('brings a deleted task back unchanged, in its old position', () => {
    const { addTask } = useStore.getState()
    addTask({ title: 'First' })
    addTask({ title: 'Second', priority: 'high' })
    addTask({ title: 'Third' })
    const before = useStore.getState().tasks
    const deleted = before[1]

    useStore.getState().deleteTask(deleted.id)
    useStore.getState().restoreTask(deleted, 1)

    expect(useStore.getState().tasks).toEqual(before)
  })

  it('restores the list view of a task that stayed on the board', () => {
    useStore.getState().addTask({ title: 'On the board', views: { list: true, kanban: true } })
    const task = useStore.getState().tasks[0]

    useStore.getState().deleteTask(task.id)
    expect(useStore.getState().tasks[0].views.list).toBe(false)
    useStore.getState().restoreTask(task, 0)

    expect(useStore.getState().tasks).toEqual([task])
  })
})
