import { describe, it, expect } from 'vitest'
import { getNextPresetKey, countsTowardCourseAvg } from '../../src/lib/presets'
import { getWeekContext } from '../../src/lib/weekContext'
import { CONTINUE, FINISH, FRESH } from '../../src/lib/classes/classCarry'
import { foldSemesterIntoAvg } from '../../src/lib/gradeUtils'
import {
  carryClasses,
  countCarryCandidates,
  remapCarriedEvents,
  remapCarriedTasks,
} from '../../src/lib/semesterTransition'

const OLD = 'sem-old'
const NEW = 'sem-new'
const FROM = '2026-09-14'

const ALL = { kanban: true, tasks: true, events: true }

describe('preset key progression', () => {
  it('sends 2a2s to summer, not 3a1s', () => {
    expect(getNextPresetKey('2a2s')).toBe('summer')
  })

  it('sends summer back into the course using previousPresetKey', () => {
    expect(getNextPresetKey('summer', '2a2s')).toBe('3a1s')
  })

  it('falls back to s1 when summer has no previous key', () => {
    expect(getNextPresetKey('summer')).toBe('s1')
  })
})

describe('countsTowardCourseAvg', () => {
  it('counts a regular semester', () => {
    expect(countsTowardCourseAvg('2a2s')).toBe(true)
  })

  it('does not count summer', () => {
    expect(countsTowardCourseAvg('summer')).toBe(false)
  })
})

describe('foldSemesterIntoAvg', () => {
  it('averages the new gpa into the running average', () => {
    expect(foldSemesterIntoAvg(14, 3, 16)).toBe(14.5)
  })

  it('uses the gpa alone when there is no history', () => {
    expect(foldSemesterIntoAvg(null, 0, 15)).toBe(15)
  })

  it('leaves the average untouched when the gpa is unknown', () => {
    expect(foldSemesterIntoAvg(14, 3, null)).toBe(14)
  })
})

describe('carry-over candidates', () => {
  const tasks = [
    { id: 'kanban-open', semesterId: OLD, done: false, kanban: { columnId: 'c1' }, weekEnd: '2026-05-01' },
    { id: 'kanban-done', semesterId: OLD, done: true, kanban: { columnId: 'c1' }, weekEnd: '2026-05-01' },
    { id: 'upcoming', semesterId: OLD, done: false, kanban: null, weekEnd: '2026-10-02' },
    { id: 'past', semesterId: OLD, done: false, kanban: null, weekEnd: '2026-05-01' },
    { id: 'other-sem', semesterId: 'sem-x', done: false, kanban: null, weekEnd: '2026-10-02' },
  ]
  const events = [
    { id: 'future', semesterId: OLD, date: '2026-10-02' },
    { id: 'past', semesterId: OLD, date: '2026-05-01' },
    { id: 'spanning', semesterId: OLD, startDate: '2026-09-01', endDate: '2026-09-20' },
  ]

  it('counts only open kanban cards and dated-forward items', () => {
    expect(countCarryCandidates({ tasks, events }, OLD, FROM)).toEqual({
      kanban: 1,
      tasks: 1,
      events: 2,
    })
  })

  it('moves carried tasks to the new semester and drops unmatched classes', () => {
    const result = remapCarriedTasks(tasks, {
      oldSemesterId: OLD,
      newSemesterId: NEW,
      fromDate: FROM,
      carry: ALL,
      classIdByOldId: {},
    })
    expect(result.find(t => t.id === 'kanban-open').semesterId).toBe(NEW)
    expect(result.find(t => t.id === 'upcoming').semesterId).toBe(NEW)
    expect(result.find(t => t.id === 'past').semesterId).toBe(OLD)
    expect(result.find(t => t.id === 'kanban-done').semesterId).toBe(OLD)
    expect(result.find(t => t.id === 'other-sem').semesterId).toBe('sem-x')
  })

  it('leaves tasks alone when both task carries are off', () => {
    const result = remapCarriedTasks(tasks, {
      oldSemesterId: OLD,
      newSemesterId: NEW,
      fromDate: FROM,
      carry: { kanban: false, tasks: false, events: true },
      classIdByOldId: {},
    })
    expect(result).toEqual(tasks)
  })

  it('moves only forward-dated events', () => {
    const result = remapCarriedEvents(events, {
      oldSemesterId: OLD,
      newSemesterId: NEW,
      fromDate: FROM,
      carry: ALL,
    })
    expect(result.find(e => e.id === 'future').semesterId).toBe(NEW)
    expect(result.find(e => e.id === 'spanning').semesterId).toBe(NEW)
    expect(result.find(e => e.id === 'past').semesterId).toBe(OLD)
  })

  it('leaves events alone when the event carry is off', () => {
    const result = remapCarriedEvents(events, {
      oldSemesterId: OLD,
      newSemesterId: NEW,
      fromDate: FROM,
      carry: { ...ALL, events: false },
    })
    expect(result).toBe(events)
  })
})

describe('tasks as the task form saves them, with week numbers', () => {
  const task = { id: 't', semesterId: OLD, done: false, kanban: null, weekStart: 15, weekEnd: 15 }

  it('carries a task due after the new semester starts and drops one that is not', () => {
    const tasks = [{ ...task, id: 'later', dueDate: '2026-10-02' }, { ...task, id: 'undated', dueDate: null }]
    expect(countCarryCandidates({ tasks, events: [] }, OLD, FROM).tasks).toBe(1)
  })

  it('moves a carried task to the week of its due date, and an overdue one to week 1', () => {
    const weekCtx = getWeekContext({ mode: 'semesters', semester: { startDate: FROM, endDate: '2027-01-29' } })
    const tasks = [
      { ...task, id: 'later', dueDate: '2026-10-02' },
      { ...task, id: 'overdue', dueDate: '2026-05-01', kanban: { columnId: 'c' } },
    ]
    const result = remapCarriedTasks(tasks, {
      oldSemesterId: OLD, newSemesterId: NEW, fromDate: FROM, carry: ALL, classIdByOldId: {}, weekCtx,
    })
    expect(result.map(t => [t.weekStart, t.weekEnd])).toEqual([[3, 3], [1, 1]])
  })
})

describe('carryClasses', () => {
  const calc = { id: 'old-a', semesterId: OLD, name: 'Análise', color: 'mine', ects: 9 }
  const calcGrades = { components: [{ id: 'g', name: 'Exame', weight: 1, grade: 16 }], targetGrade: 12, finalGrade: 16 }
  const base = {
    classes: [calc],
    grades: { [OLD]: { 'old-a': calcGrades } },
    lessons: { 'old-a': { sessions: { m: { manual: true, date: '2026-03-01' } } } },
    tasks: [],
  }
  const withPreset = {
    ...base,
    classes: [calc, { id: 'new-a', semesterId: NEW, name: 'analise', color: 'preset', ects: 6 }, { id: 'new-b', semesterId: NEW, name: 'Redes' }],
    grades: { ...base.grades, [NEW]: { 'new-a': { components: [{ id: 'p1', name: 'Exame', weight: 0.5, grade: null }, { id: 'p2', name: 'Projeto', weight: 0.5, grade: null }], targetGrade: 9.5 } } },
    tasks: [{ id: 'preset-task', semesterId: NEW, classId: 'new-a' }],
  }
  const carryWith = (state, choice, lessonSessions) => carryClasses(state, {
    oldSemesterId: OLD, newSemesterId: NEW, carry: { classes: { 'old-a': choice }, lessonSessions },
  })
  const classesOf = result => result.classes.filter(c => c.semesterId === NEW)

  it('continues a class with its identity, grades and lessons', () => {
    const sessions = [{ key: 'cal:e:2026-04-01', date: '2026-04-01', manual: false }]
    const result = carryWith(base, CONTINUE, { 'old-a': sessions })
    expect(classesOf(result)).toEqual([{ ...calc, semesterId: NEW }])
    expect(result.grades[NEW]['old-a']).toEqual(calcGrades)
    expect(Object.keys(result.lessons['old-a'].sessions)).toEqual(['m', 'cal:e:2026-04-01'])
  })

  it('merges a continued class with the same class from the preset instead of duplicating it', () => {
    const result = carryWith(withPreset, CONTINUE)
    expect(classesOf(result).map(c => [c.id, c.name, c.color, c.ects])).toEqual([
      ['old-a', 'analise', 'mine', 9], ['new-b', 'Redes', undefined, undefined],
    ])
    expect(result.grades[NEW]['new-a']).toBeUndefined()
    expect(result.grades[NEW]['old-a'].components.map(c => [c.name, c.grade])).toEqual([['Exame', 16], ['Projeto', null]])
    expect(result.tasks[0].classId).toBe('old-a')
  })

  it('starts a class fresh with its look and grade parts but no grades or lessons', () => {
    const result = carryWith(base, FRESH)
    const [fresh] = classesOf(result)
    expect(fresh).toMatchObject({ name: 'Análise', color: 'mine', ects: 9 })
    expect(fresh.id).not.toBe('old-a')
    expect(result.grades[NEW][fresh.id]).toEqual({ components: [{ id: 'g', name: 'Exame', weight: 1, grade: null }], targetGrade: 12 })
    expect(result.lessons).toEqual({})
    expect(result.classIdByOldId['old-a']).toBe(fresh.id)
  })

  it('leaves a finished class behind and points its carried tasks at the preset class', () => {
    const result = carryWith(withPreset, FINISH)
    expect(classesOf(result).map(c => c.id)).toEqual(['new-a', 'new-b'])
    expect(result.classIdByOldId).toEqual({ 'old-a': 'new-a' })
    expect(result.lessons).toEqual({})
  })
})
