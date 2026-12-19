import React from 'react'
import { Clock, Minus, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Segmented } from '@/components/common/Segmented'
import { fmtMins } from './formatters'

const MAX_TIMER_MINS = 600
const DEFAULT_TIMER_MINS = 25

function clampNumber(raw, min, max) {
  const num = Number(raw)
  if (Number.isNaN(num)) return min
  return Math.max(min, Math.min(max, Math.round(num)))
}

function BreakDial({ t, label, unit, value, onChange, min = 1, max = 120 }) {
  const [local, setLocal] = React.useState(String(value))
  React.useEffect(() => { setLocal(String(value)) }, [value])
  const commit = next => {
    const clamped = clampNumber(next, min, max)
    setLocal(String(clamped))
    onChange(clamped)
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-center gap-0.5 rounded-full bg-secondary p-0.5">
        <Button variant="ghost" size="icon-sm" aria-label={`${t.decrease} ${label}`} disabled={value <= min}
          className="hover:bg-card" onClick={() => commit(value - 1)}>
          <Minus className="h-3.5 w-3.5" />
        </Button>
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          aria-label={label}
          className="w-9 bg-transparent text-center text-sm font-semibold tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          value={local}
          onChange={e => setLocal(e.target.value)}
          onBlur={() => commit(local)}
        />
        <Button variant="ghost" size="icon-sm" aria-label={`${t.increase} ${label}`} disabled={value >= max}
          className="hover:bg-card" onClick={() => commit(value + 1)}>
          <Plus className="h-3.5 w-3.5" />
        </Button>
        {unit && <span className="pr-2 text-xs text-muted-foreground">{unit}</span>}
      </div>
    </div>
  )
}

function ModeToggle({ checked, label, onClick }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
      {label}
      <Switch checked={checked} aria-label={label} onCheckedChange={onClick} />
    </label>
  )
}

function NestedOptions({ children }) {
  return <div className="ml-1 space-y-2.5 border-l-2 border-border pl-4">{children}</div>
}

function ScheduledTimeRow({ t, totalMins, onRemove }) {
  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-secondary pl-3 pr-1 text-sm tabular-nums">
      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
      {fmtMins(totalMins)}
      <button onClick={onRemove} aria-label={`${t.remove} ${fmtMins(totalMins)}`}
        className="grid h-6 w-6 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-destructive">
        <X className="h-3.5 w-3.5" />
      </button>
    </span>
  )
}

function TimerSettings({ t, focus, updateFocusSettings }) {
  return (
    <div>
      <BreakDial
        t={t}
        label={t.focusTimerFor}
        value={focus.timerMins ?? DEFAULT_TIMER_MINS}
        max={MAX_TIMER_MINS}
        onChange={v => updateFocusSettings({ timerMins: v })}
      />
    </div>
  )
}

function ScheduledBreakSettings({ t, focus, newTimeH, newTimeM, setNewTimeH, setNewTimeM, updateFocusSettings }) {
  const addScheduledTime = () => {
    const mins = newTimeH * 60 + newTimeM
    if (focus.scheduledTimes.includes(mins)) return
    updateFocusSettings({ scheduledTimes: [...focus.scheduledTimes, mins].sort((a, b) => a - b) })
  }

  const removeScheduledTime = mins => {
    updateFocusSettings({ scheduledTimes: focus.scheduledTimes.filter(x => x !== mins) })
  }

  return (
    <NestedOptions>
      <BreakDial
        t={t}
        label={t.focusScheduledBreakFor}
        value={focus.scheduledBreakMins}
        onChange={v => updateFocusSettings({ scheduledBreakMins: v })}
      />
      <BreakDial t={t} label="h" value={newTimeH} onChange={setNewTimeH} min={0} max={23} />
      <BreakDial t={t} label="m" value={newTimeM} onChange={setNewTimeM} min={0} max={59} />
      <div className="flex flex-wrap gap-1.5">
        {focus.scheduledTimes.map(mins => (
          <ScheduledTimeRow key={mins} t={t} totalMins={mins} onRemove={() => removeScheduledTime(mins)} />
        ))}
        <button onClick={addScheduledTime}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-line-strong px-3 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary">
          <Plus className="h-3.5 w-3.5" />
          {fmtMins(newTimeH * 60 + newTimeM)}
        </button>
      </div>
    </NestedOptions>
  )
}

function BreakSettings({ t, lang, focus, updateFocusSettings, ...scheduledProps }) {
  const displayBreakLabel = (focus.breakLabel ?? '').trim() || (lang === 'pt' ? 'momento pomodoro' : 'pomodoro time')

  return (
    <>
      <ModeToggle
        checked={focus.useInterval}
        label={t.focusIntervalMode}
        onClick={() => updateFocusSettings({ useInterval: !focus.useInterval })}
      />

      {focus.useInterval && (
        <NestedOptions>
          <BreakDial
            t={t}
            label={t.focusIntervalEvery}
            value={focus.intervalMins}
            onChange={v => updateFocusSettings({ intervalMins: v })}
          />
          <BreakDial
            t={t}
            label={t.focusIntervalBreakFor}
            value={focus.intervalBreakMins}
            onChange={v => updateFocusSettings({ intervalBreakMins: v })}
          />
        </NestedOptions>
      )}

      <ModeToggle
        checked={focus.useScheduled}
        label={t.focusScheduledMode}
        onClick={() => updateFocusSettings({ useScheduled: !focus.useScheduled })}
      />

      {focus.useScheduled && (
        <ScheduledBreakSettings t={t} focus={focus} updateFocusSettings={updateFocusSettings} {...scheduledProps} />
      )}

      <div className="space-y-1.5 border-t border-border pt-4">
        <span className="text-xs font-medium text-muted-foreground">{t.focusBreakLabel}</span>
        <Input
          className="text-sm"
          placeholder={displayBreakLabel}
          value={focus.breakLabel ?? ''}
          onChange={e => updateFocusSettings({ breakLabel: e.target.value })}
        />
      </div>
    </>
  )
}

export function FocusSettingsPanel({
  t,
  lang,
  focus,
  newTimeH,
  newTimeM,
  setNewTimeH,
  setNewTimeM,
  updateFocusSettings,
}) {
  const modeOptions = [
    { value: 'timer', label: t.focusTimerMode },
    { value: 'breaks', label: t.focusBreaksMode },
  ]
  const mode = focus.useTimer === true ? 'timer' : 'breaks'

  return (
    <div className="relative z-20 w-full max-w-sm space-y-4 rounded-3xl bg-card p-5 shadow-xl md:max-w-none md:shadow-none">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <h2 className="font-heading text-base font-semibold">{t.focusSettingsTitle}</h2>
        <Segmented label={t.focusSettingsTitle} options={modeOptions} value={mode}
          onChange={next => updateFocusSettings({ useTimer: next === 'timer' })} />
      </div>

      {mode === 'timer'
        ? <TimerSettings t={t} focus={focus} updateFocusSettings={updateFocusSettings} />
        : (
          <BreakSettings
            t={t}
            lang={lang}
            focus={focus}
            updateFocusSettings={updateFocusSettings}
            newTimeH={newTimeH}
            newTimeM={newTimeM}
            setNewTimeH={setNewTimeH}
            setNewTimeM={setNewTimeM}
          />
        )}

      <div className="space-y-1.5">
        <span className="text-xs font-medium text-muted-foreground">{t.focusFocusLabel}</span>
        <Input
          className="text-sm"
          placeholder={lang === 'pt' ? 'ex: a focar…' : 'e.g. keep going…'}
          value={focus.focusLabel ?? ''}
          onChange={e => updateFocusSettings({ focusLabel: e.target.value })}
        />
      </div>
    </div>
  )
}
