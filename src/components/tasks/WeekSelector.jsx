import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { weekDateRange, getHolidaysForWeek } from '@/lib/semesterUtils'
import { useStrings } from '@/lib/strings'
import { useStore } from '@/store/useStore'

export function WeekSelector({ week, weekCount, startDate, onChange, semesterHolidays = [], rangeFor = null }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const range = rangeFor ? rangeFor(week) : (startDate ? weekDateRange(startDate, week) : null)
  const weekHolidays = startDate ? getHolidaysForWeek(startDate, week, semesterHolidays) : []

  return (
    <div className="flex items-center justify-center gap-2">
      <Button variant="ghost" size="icon" aria-label={t.previousWeek} className="h-9 w-9 rounded-full text-muted-foreground" onClick={() => onChange(w => Math.max(1, w - 1))} disabled={week <= 1}>
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <div className="min-w-28 text-center">
        <p className="text-sm font-semibold text-foreground">{t.weekLabel(week)}</p>
        {range && <p className="text-xs text-muted-foreground">{range.start} – {range.end}</p>}
        {weekHolidays.length > 0 && (
          <p className="mt-0.5 text-xs font-medium text-due">
            {weekHolidays.map(h => h.name).join(', ')}
          </p>
        )}
      </div>
      <Button variant="ghost" size="icon" aria-label={t.nextWeek} className="h-9 w-9 rounded-full text-muted-foreground" onClick={() => onChange(w => Math.min(weekCount, w + 1))} disabled={week >= weekCount}>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}
