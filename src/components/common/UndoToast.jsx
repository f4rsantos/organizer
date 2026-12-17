import { useEffect, useSyncExternalStore } from 'react'
import { Undo2 } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { undoToasts } from '@/lib/undoToast'
import { cn } from '@/lib/utils'

const UNDO_WINDOW_MS = 8000

export function UndoToast() {
  const toast = useSyncExternalStore(undoToasts.subscribe, undoToasts.current)
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const isIconsOnly = useStore(s => (s.settings?.navbar?.labelMode ?? 'both') === 'icons')

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => undoToasts.dismiss(toast.id), UNDO_WINDOW_MS)
    return () => clearTimeout(id)
  }, [toast])

  if (!toast) return null

  return (
    <div role="status" className={cn('pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4-safe',
      isIconsOnly ? 'bottom-above-tab-bar-compact' : 'bottom-above-tab-bar')}>
      <div key={toast.id}
        className="pointer-events-auto flex items-center gap-4 rounded-full bg-foreground py-2 pr-2 pl-5 text-sm text-background shadow-xl animate-in fade-in-0 zoom-in-95 duration-(--dur-spring) ease-(--spring)">
        <span>{toast.message}</span>
        <button type="button" onClick={() => undoToasts.undo()}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold transition-colors hover:bg-background/15">
          <Undo2 className="h-4 w-4" /> {t.qaUndo}
        </button>
      </div>
    </div>
  )
}
