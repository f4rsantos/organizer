import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function OverlayPage({ title, subtitle, closeLabel, onClose, children }) {
  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return createPortal(
    <div data-native-chrome-cover className="fixed inset-0 z-50 overflow-y-auto bg-background p-safe">
      <div className="mx-auto grid w-full max-w-2xl gap-6 px-4 pt-6 pb-12 md:px-8 md:pt-10">
        <header className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h1 className="font-heading text-2xl font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          <Button variant="ghost" size="icon" aria-label={closeLabel} onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </header>
        {children}
      </div>
    </div>,
    document.body,
  )
}
