import { TomatoIcon } from '@/components/icons/TomatoIcon'
import { fmtDuration, getPeriodPomodoros, summarizePomodoros } from './utils'

export function PomodoroPeriodBadge({ pomodoros, period, t, onClick }) {
  const { completed, focusSecs } = summarizePomodoros(getPeriodPomodoros(pomodoros, period))

  return (
    <button type="button" onClick={onClick} title={t.pomodoroStatsTitle}
      className="flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium ring-1 ring-inset ring-border transition-[background-color,transform] duration-(--dur-snappy) ease-(--spring-snappy) hover:bg-card active:scale-[0.97]">
      <TomatoIcon className="h-4 w-4 text-primary" />
      <span>{t.pomodoroPeriodCount(completed, period)}</span>
      {focusSecs > 0 && <span className="font-normal tabular-nums text-muted-foreground">{fmtDuration(focusSecs)}</span>}
    </button>
  )
}
