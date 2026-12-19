import { LogOut, Moon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TaskCheckbox } from '@/components/tasks/TaskRowParts'
import { fmtClockLabel } from '@/components/focus/focusTab/formatters'
import { FocusControls } from '@/components/focus/focusTab/FocusControls'
import { FocusWheel } from '@/components/focus/focusTab/FocusWheel'
import { useFocusPresentation } from '@/components/focus/focusTab/useFocusPresentation'
import { useStrings } from '@/lib/strings'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'
import { useQuietTasks } from './useQuietTasks'

function QuietFocus() {
  const { t, clock, isBreak, ringPct, activeFocusText, displayBreakLabel, handleReset } = useFocusPresentation()
  const focusLabel = clock.running ? activeFocusText : t.focusReady
  return (
    <div className="grid justify-items-center gap-5">
      <FocusWheel pct={ringPct} isBreak={isBreak} label={fmtClockLabel(clock)} sublabel={isBreak ? displayBreakLabel : focusLabel} />
      <div className="flex items-center gap-3">
        <FocusControls t={t} clock={clock} isBreak={isBreak} onReset={handleReset} />
      </div>
    </div>
  )
}

function QuietTask({ item }) {
  return (
    <li className="flex items-center gap-3 px-3 py-2.5 animate-in fade-in slide-in-from-bottom-2 duration-(--dur-spring) ease-(--spring) motion-reduce:animate-none">
      <TaskCheckbox checked={false} label={item.title} onToggle={item.complete} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{item.title}</p>
        <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          {item.color && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />}
          <span className={cn('truncate', item.overdue && 'text-destructive')}>{item.detail}</span>
        </p>
      </div>
    </li>
  )
}

function QuietTasks({ t }) {
  const items = useQuietTasks(t)
  if (items.length === 0) return <p className="text-center text-sm text-muted-foreground">{t.quietAllDone}</p>
  return (
    <section className="grid w-full gap-3">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t.quietNextUp}</h2>
      <ul className="rounded-3xl bg-card p-2">
        {items.map(item => <QuietTask key={item.id} item={item} />)}
      </ul>
    </section>
  )
}

export function QuietScreen() {
  const t = useStrings(useStore(s => s.lang ?? 'en'))
  const updateSettings = useStore(s => s.updateSettings)
  return (
    <div className="h-full overflow-y-auto p-safe animate-in fade-in duration-(--dur-liquid) motion-reduce:animate-none">
      <div className="flex min-h-full flex-col gap-6 p-4 md:p-8">
        <header className="flex items-center justify-between">
          <h1 className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Moon className="h-4 w-4" />{t.quietMode}</h1>
          <Button variant="ghost" size="icon" title={t.quietLeave} aria-label={t.quietLeave} onClick={() => updateSettings({ quietMode: false })}>
            <LogOut className="h-4 w-4" />
          </Button>
        </header>
        <main className="grid flex-1 content-center justify-items-center gap-10 pb-6 md:grid-cols-[auto_minmax(0,24rem)] md:items-center md:justify-center md:gap-16">
          <QuietFocus />
          <QuietTasks t={t} />
        </main>
      </div>
    </div>
  )
}
