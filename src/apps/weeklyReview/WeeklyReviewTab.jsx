import { CalendarDays, CircleCheck, GraduationCap, Timer } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeading } from '@/components/common/PageHeading'
import { HeaderBell } from '@/components/notifications/ConnectedNotificationBell'
import { useStrings } from '@/lib/strings'
import { useStore } from '@/store/useStore'
import { useWeeklyReview } from './useWeeklyReview'

function ReviewLine({ icon: Icon, label, value, detail }) {
  return (
    <li className="flex items-center gap-4 rounded-3xl bg-card p-5">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{label}</p>
        {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
      </div>
      <span className="shrink-0 text-3xl font-semibold tracking-tight tabular-nums">{value}</span>
    </li>
  )
}

export function WeeklyReviewTab() {
  const t = useStrings(useStore(s => s.lang ?? 'en'))
  const review = useWeeklyReview(t)

  return (
    <div className="h-tab-pane overflow-y-auto">
      <div className="mx-auto grid max-w-2xl gap-6 px-4 pt-6 pb-8 md:px-8 md:pt-10">
        <header className="flex items-start justify-between gap-2">
          <PageHeading overline={review?.range} title={t.weeklyReview} />
          <HeaderBell />
        </header>
        {!review && <EmptyState icon={CalendarDays} title={t.noSemester} description={t.goToSettings} />}
        {review && (
          <ul className="grid gap-3">
            <ReviewLine icon={CircleCheck} label={t.weeklyReviewTasksLabel} {...review.tasks} />
            {review.focus && <ReviewLine icon={Timer} label={t.weeklyReviewFocusLabel} {...review.focus} />}
            {review.grades && <ReviewLine icon={GraduationCap} label={t.weeklyReviewGradesLabel} {...review.grades} />}
          </ul>
        )}
      </div>
    </div>
  )
}
