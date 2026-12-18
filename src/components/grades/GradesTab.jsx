import { GraduationCap, BookOpen } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { EmptyState } from '@/components/common/EmptyState'
import { ClassGradeCard } from './ClassGradeCard'
import { PreviousSemestersSection } from './PreviousSemestersSection'
import { GradesHero } from './GradesHero'
import { accumulatedScore, failingFirst, passThresholdOf } from '@/lib/gradeUtils'
import { HeaderBell } from '@/components/notifications/ConnectedNotificationBell'

export function GradesTab() {
  const semesters = useStore(s => s.semesters)
  const activeSemesterId = useStore(s => s.activeSemesterId)
  const allClasses = useStore(s => s.classes)
  const grades = useStore(s => s.grades)
  const passThreshold = useStore(s => passThresholdOf(s.settings))
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)

  const semester = semesters.find(s => s.id === activeSemesterId) ?? null
  const classes = allClasses.filter(c => c.semesterId === activeSemesterId)

  if (!semester) {
    return <EmptyState icon={GraduationCap} title={t.noSemester} description={t.goToSettings} />
  }

  return (
    <div className="h-tab-pane overflow-y-auto">
    <div className="mx-auto max-w-5xl space-y-5 p-4 pt-6 pb-8 md:px-8 md:pt-10">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{semester.name}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{t.grades}</h1>
        </div>
        <HeaderBell />
      </header>

      {classes.length === 0
        ? <EmptyState icon={BookOpen} title={t.noClassesYet} description={t.addClassesInSettings} />
        : (
          <>
            <GradesHero semId={activeSemesterId} classes={classes} />
            <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
              {failingFirst(classes, cls => accumulatedScore(grades[activeSemesterId]?.[cls.id]?.components ?? []), passThreshold).map(cls => (
                <ClassGradeCard key={cls.id} cls={cls} semId={activeSemesterId}
                  gradeData={grades[activeSemesterId]?.[cls.id]} />
              ))}
            </div>
            <PreviousSemestersSection semId={activeSemesterId} />
          </>
        )
      }
    </div>
    </div>
  )
}
