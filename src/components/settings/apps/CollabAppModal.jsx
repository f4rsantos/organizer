import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { loadFirebaseConfig, hasSeenCollabGuide, markCollabGuideSeen } from '@/lib/firebase'
import { CollabConnectButton, CollabGuideModal } from '../CollabConnectPanel'
import { CollabPanel } from '../CollabPanel'
import { cn } from '@/lib/utils'

export function CollabAppModal({ open, onOpenChange }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const collabEnabled = useStore(s => s.settings?.collabEnabled === true)
  const firebaseConnected = !!loadFirebaseConfig()
  const [guideDismissed, setGuideDismissed] = useState(false)

  const showGuide = open && firebaseConnected && collabEnabled
    && !guideDismissed && !hasSeenCollabGuide()

  const dismissGuide = () => {
    markCollabGuideSeen()
    setGuideDismissed(true)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn('w-[95vw] overflow-hidden', collabEnabled ? 'sm:max-w-5xl' : 'sm:max-w-md')}>
        <DialogHeader>
          <DialogTitle>{t.collabApp}</DialogTitle>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain -mx-4 px-4">
          <div className={cn('grid items-start gap-6', collabEnabled && 'md:grid-cols-[20rem_minmax(0,1fr)]')}>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <CollabConnectButton firebaseConnected={firebaseConnected} collabEnabled={collabEnabled} />
              </div>
              {collabEnabled && <CollabPanel section="setup" />}
            </div>
            {collabEnabled && (
              <section className="grid min-w-0 gap-2">
                <h3 className="px-1 text-sm font-semibold">{t.collabYourTeams}</h3>
                <CollabPanel section="teams" />
              </section>
            )}
          </div>
          <CollabGuideModal open={showGuide} onOpenChange={o => { if (!o) dismissGuide() }} onEnable={dismissGuide} confirmLabel={t.collabGuideGotIt} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
