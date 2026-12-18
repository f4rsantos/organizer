import { useState } from 'react'
import { shortDate } from '@/lib/dateLabels'
import { toDateKey } from '@/lib/taskReminders'
import { FocusBars } from './FocusBars'
import { fmtDuration, getMonthlyTrend, getWeeklyFocus, periodDayCount } from './utils'

const TREND_MONTHS = 6
const SHORT_MONTH_LENGTH = 3

function WeeklyAverages({ weeks, t }) {
  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-semibold">{t.pomodoroInsightsWeeklyBreakdownTitle}</h3>
      {weeks.length === 0 && <p className="text-sm text-muted-foreground">{t.pomodoroInsightsNoWeeklyData}</p>}
      <ul className="divide-y divide-border">
        {weeks.map(week => (
          <li key={week.weekTs} className="grid grid-cols-[1fr_auto_5rem] gap-4 py-2 text-sm tabular-nums">
            <span className="text-muted-foreground">{shortDate(t, toDateKey(new Date(week.weekTs)))}</span>
            <span className="font-medium">{fmtDuration(week.totalSecs)}</span>
            <span className="text-right text-muted-foreground">{fmtDuration(week.avgDaySecs)}{t.pomodoroInsightsPerDaySuffix}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function PomodoroFocusHistory({ pomodoros, period, periodFocusSecs, t }) {
  const [now] = useState(() => Date.now())
  const { days, weeks } = getWeeklyFocus(pomodoros, now)
  const months = getMonthlyTrend(pomodoros, TREND_MONTHS)
  const weekSecs = days.reduce((sum, day) => sum + day.secs, 0)
  const weekAverage = `${fmtDuration(weekSecs / days.length)} ${t.pomodoroInsightsAvgWeekLabel}`
  const periodAverage = `${fmtDuration(periodFocusSecs / periodDayCount(period, pomodoros, now))} ${t.pomodoroInsightsAvgPeriodLabel}`
  const todayIndex = new Date(now).getDay()

  const dayBars = days.map((day, index) => ({
    key: day.dayTs,
    secs: day.secs,
    label: t.pomodoroInsightsDayLabels[index],
    name: shortDate(t, toDateKey(new Date(day.dayTs))),
    current: index === todayIndex,
  }))
  const monthBars = months.map((month, index) => ({
    key: month.monthTs,
    secs: month.secs,
    label: t.months[month.month].slice(0, SHORT_MONTH_LENGTH),
    name: `${t.months[month.month]} ${month.year}`,
    current: index === months.length - 1,
  }))

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <FocusBars title={t.pomodoroInsightsDailyTitle} caption={weekAverage} bars={dayBars} emptyLabel={t.pomodoroInsightsNoWeeklyData} />
        <FocusBars title={t.pomodoroTrendTitle} caption={period === 'week' ? null : periodAverage} bars={monthBars} emptyLabel={t.pomodoroTrendNoData} />
      </div>
      <WeeklyAverages weeks={weeks} t={t} />
    </>
  )
}
