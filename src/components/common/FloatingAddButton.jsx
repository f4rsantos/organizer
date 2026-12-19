import { useEffect, useRef } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { navDock } from '@/lib/navDock'
import { cn } from '@/lib/utils'

function useDockedAction(tabId, label, onClick) {
  const clickRef = useRef(onClick)
  useEffect(() => { clickRef.current = onClick })
  useEffect(() => {
    if (!tabId) return undefined
    return navDock.register(tabId, { label, onClick: () => clickRef.current?.() })
  }, [tabId, label])
}

export function FloatingAddButton({ onClick, label, className, dockFor = null }) {
  useDockedAction(dockFor, label, onClick)
  return (
    <Button size="icon" aria-label={label} onClick={onClick}
      className={cn(
        'h-14 w-14 rounded-full shadow-lg transition-transform duration-(--dur-snappy) ease-(--spring-snappy) hover:scale-105 active:scale-[0.92]',
        className,
        dockFor && 'max-md:hidden',
      )}>
      <Plus className="h-6 w-6" />
    </Button>
  )
}
