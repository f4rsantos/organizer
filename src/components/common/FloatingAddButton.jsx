import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function FloatingAddButton({ onClick, label, className }) {
  return (
    <Button size="icon" aria-label={label} onClick={onClick}
      className={cn('h-14 w-14 rounded-full shadow-lg transition-transform duration-(--dur-snappy) ease-(--spring-snappy) hover:scale-105 active:scale-[0.92]', className)}>
      <Plus className="h-6 w-6" />
    </Button>
  )
}
