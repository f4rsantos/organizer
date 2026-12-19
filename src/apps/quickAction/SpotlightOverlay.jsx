import { useEffect, useRef, useState } from 'react'
import { QuickActionBar } from '@/components/tasks/QuickActionBar'
import { useLiquidGlass } from '@/hooks/useLiquidGlass'
import { cn } from '@/lib/utils'

const PLAIN_BACKDROP = 'bg-black/50 backdrop-blur-sm'
const GLASS_BACKDROP = 'bg-black/20'
const PLAIN_PANEL = 'bg-popover shadow-2xl ring-1 ring-foreground/5'
const GLASS_PANEL = 'bg-background/45 backdrop-blur-2xl backdrop-saturate-150 ring-1 ring-white/25 dark:ring-white/10 shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_16px_48px_rgb(0_0_0/0.28)]'

export function SpotlightOverlay({ open, onClose }) {
  const [show, setShow] = useState(false)
  const glass = useLiquidGlass()
  const openedAt = useRef(0)

  useEffect(() => {
    if (open) {
      openedAt.current = Date.now()
      return
    }
    const timer = setTimeout(() => setShow(false), 200)
    return () => clearTimeout(timer)
  }, [open])

  const handleBackdropClick = () => {
    if (Date.now() - openedAt.current < 400) return
    onClose()
  }

  if (!open && !show) return null

  return (
    <div data-native-chrome-cover
      className={cn('fixed inset-0 z-[60] flex items-center justify-center p-safe transition-opacity duration-200', glass ? GLASS_BACKDROP : PLAIN_BACKDROP, open ? 'opacity-100' : 'opacity-0')}
      onClick={handleBackdropClick}>
      <div className={cn('w-full max-w-xl px-4 transition-[opacity,transform] duration-(--dur-liquid) ease-(--spring-liquid) [transform-origin:calc(50%_+_var(--press-x,50vw)_-_50vw)_calc(50%_+_var(--press-y,50vh)_-_50vh)]', open ? 'scale-100' : 'scale-75 opacity-0')}
        onClick={e => e.stopPropagation()}>
        <div className={cn('overflow-hidden rounded-3xl p-1', glass ? GLASS_PANEL : PLAIN_PANEL)}>
          <QuickActionBar onDone={onClose} onCancel={onClose} />
        </div>
      </div>
    </div>
  )
}
