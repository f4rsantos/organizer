import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

const AUTO_DISMISS_MS = 8000

export function ToastStack({ toasts, onDismiss }) {
  if (!toasts?.length) return null

  return (
    <div className="fixed bottom-4 left-4 z-[60] flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onDismiss={() => onDismiss(toast.id)} />
      ))}
    </div>
  )
}

function ToastItem({ toast, onDismiss }) {
  return (
    <div
      className={cn(
        'pointer-events-auto flex items-start gap-3 rounded-2xl bg-foreground px-4 py-3 text-background shadow-xl',
        'animate-in fade-in-0 zoom-in-95 duration-(--dur-spring) ease-(--spring)',
      )}
      style={{ '--toast-auto-dismiss-ms': `${AUTO_DISMISS_MS}ms` }}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate">{toast.title}</p>
        {toast.body && <p className="text-xs text-background/70 truncate">{toast.body}</p>}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 text-background/60 hover:text-background transition-colors"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export { AUTO_DISMISS_MS }
