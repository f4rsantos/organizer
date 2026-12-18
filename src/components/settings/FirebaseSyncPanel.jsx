import { useEffect, useState } from 'react'
import { Cloud, CloudOff, Loader2, ShieldAlert, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import {
  loadFirebaseConfig, clearFirebaseConfig,
  loadCollabRulesTag, pullFromFirebase, inspectRemoteState, pushEnabledContainer, pushWraps,
  fetchStateContainer, publishRotation,
} from '@/lib/firebase'
import { forceSaveState } from '@/store/persist'
import { stripTransient, getHint, putDek } from '@/lib/crypto'
import { isUnlocked, unlockWithSecret, openStore } from '@/lib/crypto/encryptionService'
import {
  enableSyncEncryption, updatePassphrase, replaceRecoveryCode, updateHint, rotateSyncKey,
} from '@/lib/crypto/syncEnable'
import { EnableEncryptionDialog } from '@/components/crypto/EnableEncryptionDialog'
import { KeyManagementPanel } from '@/components/crypto/KeyManagementPanel'
import { PlaintextSyncWarning } from '@/components/crypto/PlaintextSyncWarning'
import { SecretPrompt } from '@/components/crypto/SecretPrompt'
import { RulesBox } from '@/components/settings/RulesBox'
import { FirebaseSetupGuide } from '@/components/settings/FirebaseSetupGuide'
import { OverlayPage } from '@/components/settings/OverlayPage'
import { useFirebaseConnect } from '@/hooks/useFirebaseConnect'

function UnauthenticatedWarning({ t }) {
  return (
    <div className="flex gap-3 rounded-3xl bg-danger-soft p-5">
      <ShieldAlert className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm font-medium text-destructive">{t.firebaseOpenRulesWarningTitle}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">{t.firebaseOpenRulesWarningDesc}</p>
        <RulesBox label={t.firebaseRulesTemplateLink} />
      </div>
    </div>
  )
}

function EncryptionSection({ config, t, remote, onRemoteChange }) {
  const [enabling, setEnabling] = useState(false)

  const encryptionOn = remote?.encrypted && remote?.hasWraps && isUnlocked()

  const handleEnable = async ({ passphrase, hint }) => {
    const state = stripTransient(JSON.parse(JSON.stringify(useStore.getState())))
    const result = await enableSyncEncryption({
      passphrase,
      hint,
      state,
      pushContainer: payload => pushEnabledContainer(config, payload),
    })
    await forceSaveState(useStore.getState())
    return result
  }

  const handleDone = async () => {
    setEnabling(false)
    onRemoteChange(await inspectRemoteState(config))
  }

  const pushWrapsToRemote = wraps => pushWraps(config, wraps)

  if (enabling) {
    return (
      <EnableEncryptionDialog
        t={t}
        onEnable={handleEnable}
        onDone={handleDone}
        onCancel={() => setEnabling(false)}
      />
    )
  }

  if (encryptionOn) {
    return (
      <KeyManagementPanel
        t={t}
        hint={getHint(remote.wraps)}
        onChangePassphrase={async args => {
          const result = await updatePassphrase({ ...args, wraps: remote.wraps, pushWraps: pushWrapsToRemote })
          onRemoteChange(await inspectRemoteState(config))
          return result
        }}
        onRegenerateRecoveryCode={async args => {
          const result = await replaceRecoveryCode({ ...args, wraps: remote.wraps, pushWraps: pushWrapsToRemote })
          onRemoteChange(await inspectRemoteState(config))
          return result
        }}
        onSaveHint={async hint => {
          await updateHint({ wraps: remote.wraps, hint, pushWraps: pushWrapsToRemote })
          onRemoteChange(await inspectRemoteState(config))
          return true
        }}
        onRotateKey={async args => {
          const container = await fetchStateContainer(config)
          if (!container) throw new Error('sync-doc-missing')
          const result = await rotateSyncKey({
            ...args,
            container,
            wraps: remote.wraps,
            publishRotation: payload => publishRotation(config, payload),
            commitDek: async dek => {
              await openStore()
              await putDek(dek)
            },
          })
          await forceSaveState(useStore.getState())
          onRemoteChange(await inspectRemoteState(config))
          return result
        }}
      />
    )
  }

  if (remote?.encrypted) {
    return (
      <p className="text-sm leading-relaxed text-destructive">
        {remote?.hasWraps ? t.encRemoteAlreadyEncrypted : t.encRemoteUnrecoverable}
      </p>
    )
  }

  return <PlaintextSyncWarning t={t} onEnable={() => setEnabling(true)} />
}

function UnlockRemotePrompt({ config, t, remote, onUnlocked }) {
  const handleUnlock = async ({ slot, secret }) => {
    await unlockWithSecret({
      wraps: remote.wraps,
      slot,
      secret,
      expectedDekId: remote.dekId,
    })
    const pulled = await pullFromFirebase(config)
    if (pulled?.state) useStore.getState().importData(pulled.state, { preferLocalSettings: false })
    onUnlocked()
  }

  return (
    <div className="space-y-3 rounded-3xl bg-danger-soft p-5">
      <div className="flex items-center gap-2">
        <KeyRound className="h-4 w-4 text-destructive" />
        <span className="text-sm font-medium">{t.encUnlockTitle}</span>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{t.encRemoteAlreadyEncrypted}</p>
      <SecretPrompt t={t} hint={getHint(remote.wraps)} onUnlock={handleUnlock}
        submitLabel={t.encUnlockTitle} autoFocus={false} />
    </div>
  )
}

function ConnectedView({ config, syncStatus, t, onDisconnect }) {
  const [remote, setRemote] = useState(null)
  const [unlocked, setUnlocked] = useState(() => isUnlocked())

  useEffect(() => {
    let cancelled = false
    inspectRemoteState(config)
      .then(info => {
        if (cancelled) return
        setRemote(info)
        setUnlocked(isUnlocked())
      })
      .catch(() => { if (!cancelled) setRemote(null) })
    return () => { cancelled = true }
  }, [config, syncStatus])

  const needsRemoteUnlock = Boolean(
    remote?.encrypted && remote?.hasWraps && !unlocked,
  )
  const unrecoverable = Boolean(remote?.encrypted && !remote?.hasWraps)

  return (
    <div className="grid gap-4">
      <section className="grid gap-3 rounded-3xl bg-card p-5">
        <div className="flex items-center gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
            {syncStatus === 'syncing' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Cloud className="h-5 w-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold">{syncStatus === 'syncing' ? t.firebaseSyncing : t.firebaseConnected}</p>
            <p className="truncate font-mono text-xs text-muted-foreground">{config.projectId}</p>
          </div>
          <Button variant="outline" onClick={onDisconnect}>
            <CloudOff /> {t.firebaseDisconnect}
          </Button>
        </div>
        {syncStatus === 'error' && <p className="text-sm text-destructive">{t.firebaseError}</p>}
        {syncStatus === 'remote-newer' && <p className="text-sm leading-relaxed text-destructive">{t.firebaseRemoteNewer}</p>}
        {syncStatus === 'key-required' && !needsRemoteUnlock && (
          <p className="text-sm leading-relaxed text-destructive">{t.encRemoteAlreadyEncrypted}</p>
        )}
      </section>

      {loadCollabRulesTag() !== 1 && <UnauthenticatedWarning t={t} />}

      {unrecoverable && (
        <p className="text-sm leading-relaxed text-destructive">{t.encRemoteUnrecoverable}</p>
      )}

      {needsRemoteUnlock && (
        <UnlockRemotePrompt config={config} t={t} remote={remote}
          onUnlocked={async () => {
            setUnlocked(true)
            setRemote(await inspectRemoteState(config))
          }} />
      )}

      {remote && !needsRemoteUnlock && !unrecoverable && (
        <EncryptionSection config={config} t={t} remote={remote} onRemoteChange={setRemote} />
      )}
    </div>
  )
}

export function ConnectUnlockPrompt({ t, pending, onUnlocked, onCancel }) {
  const handleUnlock = async ({ slot, secret }) => {
    await unlockWithSecret({
      wraps: pending.remote.wraps,
      slot,
      secret,
      expectedDekId: pending.remote.dekId,
    })
    onUnlocked()
  }

  return (
    <div className="space-y-3 rounded-3xl bg-card p-5">
      <div className="flex items-center gap-2">
        <KeyRound className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium">{t.encUnlockTitle}</span>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{t.encRemoteAlreadyEncrypted}</p>
      <SecretPrompt t={t} hint={getHint(pending.remote.wraps)} onUnlock={handleUnlock}
        submitLabel={t.encUnlockTitle} />
      <button onClick={onCancel}
        className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors">
        {t.cancel}
      </button>
    </div>
  )
}

export function FirebaseGuideModal({ onClose, syncStatus }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const [config, setConfig] = useState(() => loadFirebaseConfig())
  const connection = useFirebaseConnect({ t, onConnected: setConfig })

  const handleDisconnect = () => {
    forceSaveState(useStore.getState())
    clearFirebaseConfig()
    setConfig(null)
    connection.reset()
  }

  const body = () => {
    if (connection.pending) {
      return <ConnectUnlockPrompt t={t} pending={connection.pending}
        onUnlocked={connection.completePending} onCancel={connection.cancelPending} />
    }
    if (config) return <ConnectedView config={config} syncStatus={syncStatus} t={t} onDisconnect={handleDisconnect} />
    return <FirebaseSetupGuide t={t} connection={connection} />
  }

  return (
    <OverlayPage title={config ? t.firebaseSync : t.firebaseSetupTitle} subtitle={t.dataSyncDesc} closeLabel={t.close} onClose={onClose}>
      {body()}
    </OverlayPage>
  )
}
