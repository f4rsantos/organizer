import { useMemo } from 'react'
import { classesPanelApp } from '@/apps/classesPanel'
import { useStudyCalendar } from '@/hooks/useStudyCalendar'
import { carrySummary } from '@/lib/classes/classCarry'
import { lessonSessions } from '@/lib/classes/lessons'
import { countsTowardCourseAvg } from '@/lib/presets'
import { useStore } from '@/store/useStore'

export function useNextSemesterPlan(semester) {
  const allClasses = useStore(s => s.classes)
  const semesterGrades = useStore(s => s.grades?.[semester.id])
  const lessons = useStore(s => s.lessons)
  const tracksLessons = useStore(classesPanelApp.isEnabled)
  const workMode = useStore(s => s.settings?.workMode ?? false)
  const { today, nowTime, events } = useStudyCalendar()

  const classes = useMemo(() => allClasses.filter(cls => cls.semesterId === semester.id), [allClasses, semester.id])
  const sessionsByClass = useMemo(() => {
    if (!tracksLessons) return {}
    return Object.fromEntries(classes.map(cls => [
      cls.id, lessonSessions({ cls, events, record: lessons?.[cls.id], today, nowTime }),
    ]))
  }, [tracksLessons, classes, events, lessons, today, nowTime])
  const summaries = Object.fromEntries(classes.map(cls => [
    cls.id, carrySummary(semesterGrades?.[cls.id], sessionsByClass[cls.id]),
  ]))

  return {
    classes, sessionsByClass, summaries, workMode,
    countsInAverage: !workMode && countsTowardCourseAvg(semester.presetKey),
  }
}
