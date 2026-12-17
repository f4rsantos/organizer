import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

function QuietLink({ onClick, children }) {
  return (
    <button type="button" onClick={onClick}
      className="rounded-full px-1 py-1.5 text-sm text-destructive/80 underline-offset-4 transition-colors hover:text-destructive hover:underline">
      {children}
    </button>
  )
}

export function DangerZone({ semesterId }) {
  const [dialog, setDialog] = useState(null)
  const deleteSemester = useStore(s => s.deleteSemester)
  const clearPomodoros = useStore(s => s.clearPomodoros)
  const erasePomodoroStats = useStore(s => s.erasePomodoroStats)
  const pomodoroEnabled = useStore(s => s.settings?.pomodoro?.enabled ?? false)
  const pomodoroTrackStats = useStore(s => s.settings?.pomodoro?.trackStats ?? false)
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)

  return (
    <div className="grid justify-items-start gap-0.5 px-2">
      {pomodoroEnabled && <QuietLink onClick={() => setDialog('pomodoros')}>{t.clearPomodoros}</QuietLink>}
      {pomodoroEnabled && pomodoroTrackStats && <QuietLink onClick={() => setDialog('stats')}>{t.pomodoroEraseStats}</QuietLink>}
      <QuietLink onClick={() => setDialog('semester')}>{t.deleteSemester}</QuietLink>

      <ConfirmDialog open={dialog === 'pomodoros'} onOpenChange={v => !v && setDialog(null)}
        title={t.clearPomodorosTitle} description={t.clearPomodorosDesc}
        onConfirm={() => clearPomodoros()} />

      <ConfirmDialog open={dialog === 'stats'} onOpenChange={v => !v && setDialog(null)}
        title={t.pomodoroEraseStatsTitle} description={t.pomodoroEraseStatsDesc}
        onConfirm={() => erasePomodoroStats()} />

      <ConfirmDialog open={dialog === 'semester'} onOpenChange={v => !v && setDialog(null)}
        title={t.deleteSemesterTitle} description={t.deleteSemesterDesc}
        onConfirm={() => deleteSemester(semesterId)} />
    </div>
  )
}
