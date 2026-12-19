import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { flushPersist, resetStateDb } from '../helpers/testStorage.js'

beforeEach(async () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 })
  vi.resetModules()
  await resetStateDb()
})
afterEach(() => { vi.unstubAllGlobals() })

const exam = grade => [{ id: 'exam', name: 'Exam', weight: 100, grade }]

async function storeWithGrade(enabled) {
  const { useStore } = await import('../../src/store/useStore.js')
  useStore.setState({
    activeSemesterId: 's',
    semesters: [{ id: 's', name: 'S', startDate: '2000-01-03', endDate: '2099-12-31' }],
    classes: [{ id: 'c', semesterId: 's', name: 'C', ects: 6 }],
    grades: { s: { c: { components: exam(12), targetGrade: 9.5 } } },
    settings: { ...useStore.getState().settings, apps: { weeklyReview: enabled } },
  })
  return useStore
}

describe('weekly review grade baseline', () => {
  it('remembers the average from before the first grade change of the week', async () => {
    const useStore = await storeWithGrade(true)
    useStore.getState().setGradeComponents('s', 'c', exam(15))
    useStore.getState().setGradeComponents('s', 'c', exam(17))
    expect(useStore.getState().settings.weeklyReviewGrades).toMatchObject({ semesterId: 's', average: 12 })
    await flushPersist()
  })

  it('stores nothing while the app is off', async () => {
    const useStore = await storeWithGrade(false)
    useStore.getState().setGradeComponents('s', 'c', exam(15))
    expect(useStore.getState().settings.weeklyReviewGrades).toBeUndefined()
    await flushPersist()
  })
})
