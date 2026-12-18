import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store/useStore'
import { useIsDesktopLayout } from '@/hooks/useIsDesktopLayout'
import { fmtClockLabel, fmtMins } from './focusTab/formatters'
import { CenterPomodoro } from './focusTab/CenterPomodoro'
import { FocusWheel } from './focusTab/FocusWheel'
import { FocusSettingsPanel } from './focusTab/FocusSettingsPanel'
import { FocusPomodoroStats } from './focusTab/FocusPomodoroStats'
import { useFocusPresentation } from './focusTab/useFocusPresentation'
import { HeaderBell } from '@/components/notifications/ConnectedNotificationBell'

export function FocusTab() {
  const updateFocusSettings = useStore(s => s.updateFocusSettings)
  const [showSettings, setShowSettings] = useState(false)
  const isDesktop = useIsDesktopLayout()
  const [newTimeH, setNewTimeH] = useState(16)
  const [newTimeM, setNewTimeM] = useState(30)

  const {
    t, lang, focus, clock, pomodoroEnabled, smoothGrowth, growingFace,
    isBreak, ringPct, focusPct, centerSize, activeFocusText, displayBreakLabel, handleReset,
  } = useFocusPresentation()

  const { running, phase, cycleElapsed, totalElapsed, nextScheduled,
    start, pause, resume, skipBreak } = clock

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-6 md:px-8 md:pt-10">
        <h1 className="text-2xl font-semibold tracking-tight">{t.focus}</h1>
        <HeaderBell />
      </div>
      <div className="grid flex-1 md:grid-cols-[minmax(0,1fr)_22rem] md:items-start md:gap-8 md:px-8 md:pb-8">
      <div className="relative flex flex-col items-center justify-center gap-6 px-6 py-8 select-none overflow-hidden md:justify-start md:min-h-full">
        {pomodoroEnabled && <FocusPomodoroStats />}

        <FocusWheel data-tomato-obstacle pct={ringPct} isBreak={isBreak}
          label={fmtClockLabel(clock)}
          centerOverlay={pomodoroEnabled && phase === 'focus' && (running || cycleElapsed > 0)
            ? <CenterPomodoro
                pct={Math.min(1, Math.max(0, focusPct))}
                growth={smoothGrowth}
                faceIdx={growingFace}
                size={centerSize}
              />
            : null}
          sublabel={isBreak ? displayBreakLabel : running ? activeFocusText : t.focusReady} />

        <div data-tomato-obstacle className="relative z-20 flex items-center gap-3">
          {!running && totalElapsed === 0 && !isBreak && (
            <Button onClick={start} className="w-28">{t.focusStart}</Button>
          )}
          {running && !isBreak && (
            <Button variant="outline" onClick={pause} className="w-28">{t.focusPause}</Button>
          )}
          {!running && totalElapsed > 0 && !isBreak && (
            <>
              <Button onClick={resume} className="w-28">{t.focusResume}</Button>
              <Button variant="ghost" size="sm" onClick={handleReset}>{t.focusReset}</Button>
            </>
          )}
          {isBreak && (
            <Button variant="outline" onClick={skipBreak}>{t.focusSkipBreak}</Button>
          )}
        </div>

        {focus.useScheduled && nextScheduled !== null && !isBreak && (
          <p className="relative z-20 text-xs text-muted-foreground">
            {t.focusNextBreak} {fmtMins(nextScheduled)}
          </p>
        )}

        <div data-tomato-obstacle className="relative z-20 flex items-center justify-center md:hidden">
          <button type="button" onClick={() => setShowSettings(v => !v)} aria-label={t.focusSettingsTitle} aria-expanded={showSettings}
            className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground">
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        {showSettings && !isDesktop && (
          <FocusSettingsPanel
            t={t}
            lang={lang}
            focus={focus}
            newTimeH={newTimeH}
            newTimeM={newTimeM}
            setNewTimeH={setNewTimeH}
            setNewTimeM={setNewTimeM}
            updateFocusSettings={updateFocusSettings}
          />
        )}
      </div>
      {isDesktop && (
        <div className="pt-8">
          <FocusSettingsPanel
            t={t}
            lang={lang}
            focus={focus}
            newTimeH={newTimeH}
            newTimeM={newTimeM}
            setNewTimeH={setNewTimeH}
            setNewTimeM={setNewTimeM}
            updateFocusSettings={updateFocusSettings}
          />
        </div>
      )}
      </div>
    </div>
  )
}
