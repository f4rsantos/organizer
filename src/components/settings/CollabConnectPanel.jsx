import { useState } from 'react'
import { Users, Unplug } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { markCollabRulesEnabled, markCollabGuideSeen } from '@/lib/firebase'
import { deleteTeam, leaveTeam } from '@/lib/collab/firebase'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { RulesBox } from '@/components/settings/RulesBox'

export function CollabGuideModal({ open, onOpenChange, onEnable, confirmLabel }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg overflow-hidden">
        <DialogHeader>
          <DialogTitle>{t.collabGuideTitle}</DialogTitle>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain -mx-4 px-4 space-y-3 text-sm">
          <p className="text-muted-foreground">{t.collabGuideIntro}</p>
          <div className="rounded-2xl border border-border bg-secondary/60 p-3">
            <p className="text-xs font-medium mb-1">{t.collabGuideImportantTitle}</p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
              <li>{t.collabGuideImportant1}</li>
              <li>{t.collabGuideImportant2}</li>
              <li>{t.collabGuideImportant3}</li>
            </ul>
          </div>
          <ol className="list-decimal pl-5 space-y-1 text-muted-foreground">
            <li>{t.collabGuideStep1}</li>
            <li>{t.collabGuideStep2}</li>
            <li>{t.collabGuideStep3}</li>
            <li>{t.collabGuideStep4}</li>
          </ol>
          <RulesBox label={t.collabGuideRulesLabel} />
          <div className="rounded-2xl border border-border bg-secondary/60 p-3">
            <p className="text-xs font-medium mb-1">{t.collabGuideChecklistTitle}</p>
            <p className="text-xs text-muted-foreground">{t.collabGuideChecklistBody}</p>
          </div>
          <Button className="w-full" onClick={onEnable}>{confirmLabel ?? t.collabEnableNow}</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function CollabConnectButton({ firebaseConnected }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const collabEnabled = useStore(s => s.settings?.collabEnabled === true)
  const updateSettings = useStore(s => s.updateSettings)
  const removeCollabMembership = useStore(s => s.removeCollabMembership)
  const clearTaskSharedRefByTeam = useStore(s => s.clearTaskSharedRefByTeam)
  const clearCollabRuntimeTeam = useStore(s => s.clearCollabRuntimeTeam)
  const wipeCollabData = useStore(s => s.wipeCollabData)
  const [openGuide, setOpenGuide] = useState(false)
  const [confirmOff, setConfirmOff] = useState(false)


  const handleDisconnect = async () => {
    const state = useStore.getState()
    const memberships = state.collab?.memberships ?? []
    const collabUserId = state.collab?.userId ?? null
    const runtimeTeams = state.collabRuntime?.teams ?? {}

    for (const membership of memberships) {
      const runtime = runtimeTeams[membership.teamId]
      const config = { apiKey: membership.apiKey, projectId: membership.projectId }
      // Host status is decided by the person id, which the team doc keys
      // members by and which is identical on every device of this user.
      if (collabUserId && runtime?.hostPersonId === collabUserId) {
        try {
          await deleteTeam({ config, teamId: membership.teamId })
        } catch {
          // local membership is cleared below regardless
        }
      } else {
        try {
          await leaveTeam({ config, teamId: membership.teamId })
        } catch {
          // local membership is cleared below regardless
        }
      }

      clearTaskSharedRefByTeam(membership.teamId)
      clearCollabRuntimeTeam(membership.teamId)
      removeCollabMembership(membership.teamId)
    }

    wipeCollabData()
  }

  const handleEnable = () => {
    markCollabRulesEnabled()
    markCollabGuideSeen()
    updateSettings({ collabEnabled: true })
    setOpenGuide(false)
  }

  const handleClick = async () => {
    if (collabEnabled) {
      setConfirmOff(true)
      return
    }
    // The guide is all host-side Firebase setup. Without a project there is
    // nothing to follow, so enable straight away and let them join by link.
    if (!firebaseConnected) {
      handleEnable()
      return
    }
    setOpenGuide(true)
  }

  return (
    <>
      <Button
        variant="outline"
        className="col-span-2 gap-2 w-full"
        onClick={handleClick}
      >
        {collabEnabled
          ? <Unplug className="h-4 w-4" />
          : <Users className="h-4 w-4" />
        }
        {collabEnabled ? t.collabDisconnect : t.collabConnect}
      </Button>

      {!firebaseConnected && (
        <p className="col-span-2 text-xs text-muted-foreground">{t.collabFirebaseOnlyForCreating}</p>
      )}

      <CollabGuideModal open={openGuide} onOpenChange={setOpenGuide} onEnable={handleEnable} />
      <ConfirmDialog open={confirmOff} onOpenChange={setConfirmOff}
        title={t.appDisableTitle} description={t.collabDisableDesc} onConfirm={handleDisconnect} />
    </>
  )
}
