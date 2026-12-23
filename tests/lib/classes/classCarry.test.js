import { describe, it, expect } from 'vitest'
import {
  carrySummary, classesAddedByPreset, defaultClassCarry, frozenLessonRecord, CONTINUE, FINISH,
} from '../../../src/lib/classes/classCarry.js'

const CLASSES = [{ id: 'a', name: 'Análise' }, { id: 'f', name: 'Física' }]

describe('defaultClassCarry', () => {
  it('continues only the classes the preset also has, whatever the accents, case or spacing', () => {
    expect(defaultClassCarry(CLASSES, [{ name: ' analise ' }])).toEqual({ a: CONTINUE, f: FINISH })
  })

  it('continues every class when there is no preset', () => {
    expect(defaultClassCarry(CLASSES, null)).toEqual({ a: CONTINUE, f: CONTINUE })
  })
})

describe('classesAddedByPreset', () => {
  it('lists only the preset classes the user does not already have', () => {
    expect(classesAddedByPreset(CLASSES, [{ name: 'ANÁLISE' }, { name: 'Redes' }]).map(c => c.name)).toEqual(['Redes'])
  })
})

describe('carrySummary', () => {
  it('counts graded parts, ignoring the ones still without a grade', () => {
    const components = [
      { id: 'exam', weight: 0.5, grade: 14 },
      { id: 'labs', weight: 0.5, grade: null, subcomponents: [{ id: 'l1', grade: 0 }, { id: 'l2', grade: null }] },
    ]
    expect(carrySummary({ components }, [{ key: 'x' }])).toEqual({ grades: 2, lessons: 1 })
  })
})

describe('frozenLessonRecord', () => {
  it('turns calendar lessons into stand-alone ones and keeps lessons the user removed out of the list', () => {
    const record = { sessions: { 'cal:e:2026-03-01': { studied: { attend: true } }, 'cal:e:2026-03-08': { skipped: true } } }
    const sessions = [{ key: 'cal:e:2026-03-01', date: '2026-03-01', type: 'TP', studied: { attend: true }, manual: false }]
    expect(frozenLessonRecord(record, sessions)).toEqual({ sessions: {
      'cal:e:2026-03-01': { date: '2026-03-01', type: 'TP', studied: { attend: true }, manual: true },
      'cal:e:2026-03-08': { skipped: true },
    } })
  })
})
