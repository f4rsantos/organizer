import { useStore } from '@/store/useStore'
import { StandbyPane, StandbyPanePager } from './StandbyPanes'

export function StandbyOverlay() {
  const standby = useStore(s => s.settings?.standby)
  const count = standby?.panelCount ?? 3
  const panes = (standby?.panes ?? ['wheel-time', 'calendar', 'tasks-by-category']).slice(0, count)

  return (
    <div data-native-chrome-cover className="fixed inset-0 z-[100] bg-background flex p-safe">
      {panes.map((entry, i) => (
        <div key={i} className="flex flex-1 items-center justify-center overflow-hidden p-6 shadow-[inset_1px_0_0_var(--border)] first:shadow-none">
          {Array.isArray(entry)
            ? <StandbyPanePager panes={entry} />
            : <StandbyPane pane={entry} />}
        </div>
      ))}
    </div>
  )
}
