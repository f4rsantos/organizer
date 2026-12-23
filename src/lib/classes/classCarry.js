import { flattenComponents } from '../gradeUtils.js'

export const CONTINUE = 'continue'
export const FRESH = 'fresh'
export const FINISH = 'finish'

export function classNameKey(name) {
  return (name ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, '')
}

export function defaultClassCarry(classes, presetClasses) {
  const upcoming = presetClasses && new Set(presetClasses.map(cls => classNameKey(cls.name)))
  return Object.fromEntries(classes.map(cls => [
    cls.id,
    !upcoming || upcoming.has(classNameKey(cls.name)) ? CONTINUE : FINISH,
  ]))
}

export function classesAddedByPreset(classes, presetClasses) {
  const current = new Set(classes.map(cls => classNameKey(cls.name)))
  return (presetClasses ?? []).filter(cls => !current.has(classNameKey(cls.name)))
}

function isGraded(component) {
  return component.grade != null && component.grade !== ''
}

export function carrySummary(gradeData, sessions) {
  return {
    grades: flattenComponents(gradeData?.components ?? []).filter(isGraded).length,
    lessons: sessions?.length ?? 0,
  }
}

export function frozenLessonRecord(record, sessions) {
  const frozen = (sessions ?? []).map(({ key, ...session }) => [key, { ...session, manual: true }])
  return { sessions: { ...(record?.sessions ?? {}), ...Object.fromEntries(frozen) } }
}
