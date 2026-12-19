import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Segmented } from '@/components/common/Segmented'
import { TomatoIcon } from '@/components/icons/TomatoIcon'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { PomodoroFocusHistory } from './PomodoroFocusHistory'
import { StatTile } from './StatTile'
import { fmtDuration, getPeriodPomodoros, getPomodoroStreaks, getPrevPeriodPomodoros, summarizePomodoros } from './utils'

const SCOPE_PERIOD = 'period'
const SCOPE_ALL = 'all'

function signed(value) {
  return value > 0 ? `+${value}` : `${value}`
}

function Comparison({ current, previous, trackStats, t }) {
  const countChange = current.completed - previous.completed
  const minutesChange = Math.round((current.focusSecs - previous.focusSecs) / 60)
  const changes = [
    countChange !== 0 && signed(countChange),
    trackStats && previous.focusSecs > 0 && minutesChange !== 0 && `${signed(minutesChange)}m`,
  ].filter(Boolean)
  if (changes.length === 0) return null
  return <p className="text-sm tabular-nums text-muted-foreground">{changes.join(' · ')} {t.pomodoroVsSinceLast}</p>
}

function buildSummaryText({ t, current, allTime, streaks }) {
  return [
    t.pomodoroStatsTitle,
    `${t.pomodoroPeriodTotal}: ${t.pomodoroTotal} ${current.completed}, ${t.pomodoroAbandoned} ${current.abandoned}, ${t.pomodoroPeriodFocus} ${fmtDuration(current.focusSecs)}`,
    `${t.pomodoroAllTime}: ${t.pomodoroTotal} ${allTime.completed}, ${t.pomodoroAbandoned} ${allTime.abandoned}, ${t.pomodoroFocusTime} ${fmtDuration(allTime.focusSecs)}`,
    `${t.pomodoroStreakTitle}: ${t.pomodoroCurrentStreak} ${streaks.current}${t.pomodoroStreakDaySuffix}, ${t.pomodoroBestStreak} ${streaks.best}${t.pomodoroStreakDaySuffix}`,
  ].join('\n')
}

export function PomodoroStatsModal({ pomodoros, period, t, onClose, trackStats = false }) {
  const { copied, copy } = useCopyToClipboard()
  const [scope, setScope] = useState(SCOPE_PERIOD)

  const current = summarizePomodoros(getPeriodPomodoros(pomodoros, period))
  const allTime = summarizePomodoros(pomodoros)
  const previousEntries = getPrevPeriodPomodoros(pomodoros, period)
  const streaks = getPomodoroStreaks(pomodoros)
  const shown = scope === SCOPE_ALL ? allTime : current
  const scopes = [
    { value: SCOPE_PERIOD, label: t.pomodoroPeriodName(period) },
    { value: SCOPE_ALL, label: t.pomodoroAllTime },
  ]

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-4">
          <DialogTitle className="pr-8">{t.pomodoroStatsTitle}</DialogTitle>
        </DialogHeader>

        <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-6 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-accent text-primary">
                <TomatoIcon className="h-7 w-7" />
              </span>
              <div>
                <p className="flex items-baseline gap-2">
                  <span className="text-4xl font-semibold tracking-tight tabular-nums">{shown.completed}</span>
                  <span className="text-sm text-muted-foreground">{t.pomodoroTotal}</span>
                </p>
                {scope === SCOPE_PERIOD && previousEntries.length > 0 && (
                  <Comparison current={current} previous={summarizePomodoros(previousEntries)} trackStats={trackStats} t={t} />
                )}
              </div>
            </div>
            <Segmented label={t.pomodoroStatsTitle} value={scope} options={scopes} onChange={setScope} />
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
            {trackStats && <StatTile label={t.pomodoroFocusTime} value={fmtDuration(shown.focusSecs)} />}
            <StatTile label={t.pomodoroAbandoned} value={shown.abandoned} />
            <StatTile label={t.pomodoroCurrentStreak} value={`${streaks.current}${t.pomodoroStreakDaySuffix}`} />
            <StatTile label={t.pomodoroBestStreak} value={`${streaks.best}${t.pomodoroStreakDaySuffix}`} />
          </dl>

          {trackStats && <PomodoroFocusHistory pomodoros={pomodoros} period={period} periodFocusSecs={current.focusSecs} t={t} />}

          <Button type="button" variant="ghost" className="justify-self-start text-muted-foreground"
            onClick={() => copy(buildSummaryText({ t, current, allTime, streaks }))}>
            {copied ? <Check /> : <Copy />}
            {copied ? t.pomodoroCopiedSummary : t.pomodoroCopySummary}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
