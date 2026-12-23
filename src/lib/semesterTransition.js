import { nanoid } from './ids'
import { remapTaskWeeks } from './weekContext'
import { classNameKey, CONTINUE, FINISH, frozenLessonRecord } from './classes/classCarry'

export const CARRY_KEYS = ['kanban', 'events', 'tasks']

function eventEndDate(event) {
  return event.endDate ?? event.date ?? event.startDate ?? null
}

function taskEndDate(task) {
  return [task.dueDate, task.weekEnd].find(value => typeof value === 'string') ?? null
}

function taskInNewWeeks(task, weekCtx) {
  if (!weekCtx) return task
  const [moved] = remapTaskWeeks([task], weekCtx)
  return { ...moved, weekStart: Math.max(1, moved.weekStart), weekEnd: Math.max(1, moved.weekEnd) }
}

export function isKanbanCarryCandidate(task, oldSemesterId) {
  return task.semesterId === oldSemesterId && !task.done && task.kanban != null
}

export function isTaskCarryCandidate(task, oldSemesterId, fromDate) {
  if (task.semesterId !== oldSemesterId || task.done) return false
  const end = taskEndDate(task)
  return end != null && end >= fromDate
}

export function isEventCarryCandidate(event, oldSemesterId, fromDate) {
  if (event.semesterId !== oldSemesterId) return false
  const end = eventEndDate(event)
  return end != null && end >= fromDate
}

export function countCarryCandidates(state, oldSemesterId, fromDate) {
  const tasks = state.tasks ?? []
  const events = state.events ?? []
  return {
    kanban: tasks.filter(t => isKanbanCarryCandidate(t, oldSemesterId)).length,
    tasks: tasks.filter(t => isTaskCarryCandidate(t, oldSemesterId, fromDate)).length,
    events: events.filter(e => isEventCarryCandidate(e, oldSemesterId, fromDate)).length,
  }
}

export function remapCarriedTasks(tasks, { oldSemesterId, newSemesterId, fromDate, carry, classIdByOldId, weekCtx }) {
  return tasks.map(task => {
    const carried =
      (carry.kanban && isKanbanCarryCandidate(task, oldSemesterId)) ||
      (carry.tasks && isTaskCarryCandidate(task, oldSemesterId, fromDate))
    if (!carried) return task
    const classId = task.classId ? classIdByOldId[task.classId] ?? null : null
    return taskInNewWeeks({ ...task, semesterId: newSemesterId, classId }, weekCtx)
  })
}

export function remapCarriedEvents(events, { oldSemesterId, newSemesterId, fromDate, carry }) {
  if (!carry.events) return events
  return events.map(event =>
    isEventCarryCandidate(event, oldSemesterId, fromDate)
      ? { ...event, semesterId: newSemesterId }
      : event
  )
}

function ungraded(component) {
  const cleared = { ...component, grade: null }
  return component.subcomponents ? { ...cleared, subcomponents: component.subcomponents.map(ungraded) } : cleared
}

function clearedGrades(gradeData) {
  const { finalGrade: _finalGrade, ...kept } = gradeData
  return { ...kept, components: (kept.components ?? []).map(ungraded) }
}

function mergedGrades(current, preset) {
  if (!current?.components?.length) return preset ?? current
  const names = new Set(current.components.map(component => component.name))
  const added = (preset?.components ?? []).filter(component => !names.has(component.name))
  return { ...current, components: [...current.components, ...added] }
}

function withoutKeys(record, keys) {
  return Object.fromEntries(Object.entries(record ?? {}).filter(([key]) => !keys.has(key)))
}

export function carryClasses(state, { oldSemesterId, newSemesterId, carry }) {
  const leaving = state.classes.filter(cls => cls.semesterId === oldSemesterId)
  const preset = new Map(
    state.classes.filter(cls => cls.semesterId === newSemesterId).map(cls => [classNameKey(cls.name), cls]),
  )
  const oldGrades = state.grades?.[oldSemesterId] ?? {}
  const newGrades = { ...(state.grades?.[newSemesterId] ?? {}) }
  const lessons = withoutKeys(state.lessons, new Set(leaving.map(cls => cls.id)))
  const classIdByOldId = {}
  const keptIdByPresetId = {}
  const kept = []

  for (const cls of leaving) {
    const choice = carry.classes?.[cls.id] ?? FINISH
    const nameKey = classNameKey(cls.name)
    const match = preset.get(nameKey)
    if (choice === FINISH) {
      classIdByOldId[cls.id] = match?.id ?? null
      continue
    }

    const continues = choice === CONTINUE
    const id = continues ? cls.id : (match?.id ?? nanoid())
    const presetGrades = match && newGrades[match.id]
    if (match) {
      delete newGrades[match.id]
      preset.delete(nameKey)
      keptIdByPresetId[match.id] = id
    }
    const grades = continues
      ? mergedGrades(oldGrades[cls.id], presetGrades)
      : (presetGrades ?? (oldGrades[cls.id] && clearedGrades(oldGrades[cls.id])))
    if (grades) newGrades[id] = grades
    if (continues) {
      const record = frozenLessonRecord(state.lessons?.[cls.id], carry.lessonSessions?.[cls.id])
      if (Object.keys(record.sessions).length) lessons[id] = record
    }
    classIdByOldId[cls.id] = id
    kept.push({ ...cls, id, name: match?.name ?? cls.name, semesterId: newSemesterId })
  }

  const elsewhere = state.classes.filter(cls => (
    cls.semesterId !== newSemesterId && (carry.classes?.[cls.id] ?? FINISH) !== CONTINUE
  ))
  return {
    classes: [...elsewhere, ...kept, ...preset.values()],
    grades: { ...state.grades, [newSemesterId]: newGrades },
    lessons: state.lessons ? lessons : (Object.keys(lessons).length ? lessons : null),
    tasks: state.tasks.map(task => (
      keptIdByPresetId[task.classId] ? { ...task, classId: keptIdByPresetId[task.classId] } : task
    )),
    classIdByOldId,
  }
}
