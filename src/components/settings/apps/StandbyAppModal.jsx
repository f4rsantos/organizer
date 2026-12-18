import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { StandbySettings } from '../StandbySettings'

export function StandbyAppModal({ open, onOpenChange }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t.standby}</DialogTitle>
          <DialogDescription>{t.standbyDesc}</DialogDescription>
        </DialogHeader>
        <StandbySettings />
      </DialogContent>
    </Dialog>
  )
}
