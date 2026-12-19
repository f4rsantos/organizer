import { useMemo, useState } from 'react'
import { Search, Settings2, Users } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { CollabAppModal } from './apps/CollabAppModal'
import { appKeywords } from '@/lib/settings/settingsSearch'
import { APP_PLUGINS, getAppById } from '@/apps/registry'

const COLLAB = { id: 'collab', labelKey: 'collabApp', descKey: 'collabAppDesc', icon: Users, keywords: ['collab', 'colaboração', 'teams', 'share', 'firebase'] }

function AppTile({ app, t, onToggle, onOpenSettings }) {
  const Icon = app.icon
  const canOpen = app.active && app.hasSettings
  return (
    <div className={cn('relative grid grid-rows-[auto_1fr_auto] gap-3 rounded-3xl p-4 transition-colors',
      app.active ? 'bg-card' : 'shadow-[inset_0_0_0_1px_var(--border)]')}>
      <div className="flex items-start justify-between gap-2">
        <span className={cn('grid h-9 w-9 place-items-center rounded-full transition-colors',
          app.active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]')}>
          <Icon className="h-4 w-4" />
        </span>
        {canOpen && (
          <button type="button" onClick={onOpenSettings} aria-label={`${t[app.labelKey]} · ${t.settings}`}
            className="-mt-1 -mr-1 grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
            <Settings2 className="h-4 w-4" />
          </button>
        )}
      </div>
      <button type="button" onClick={canOpen ? onOpenSettings : () => onToggle(!app.active)} className="grid min-w-0 content-start gap-0.5 text-left">
        <span className={cn('text-sm font-semibold', !app.active && 'text-muted-foreground')}>{t[app.labelKey]}</span>
        {app.descKey && <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{t[app.descKey]}</span>}
      </button>
      <Switch aria-label={t[app.labelKey]} checked={app.active} onCheckedChange={onToggle} />
    </div>
  )
}

function setAppEnabled(plugin, value) {
  const state = useStore.getState()
  plugin.setEnabled(state.updateSettings, state.settings?.apps ?? {}, value, state)
}

export function AppsGrid() {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const state = useStore(s => s)
  const disableApp = useStore(s => s.disableApp)
  const collabEnabled = useStore(s => s.settings?.collabEnabled === true)
  const [modal, setModal] = useState(null)
  const [confirmOff, setConfirmOff] = useState(null)
  const [query, setQuery] = useState('')

  const entries = useMemo(() => {
    const all = [
      { ...COLLAB, active: collabEnabled, hasSettings: true },
      ...APP_PLUGINS.filter(p => !p.isVisible || p.isVisible(state)).map(p => ({
        id: p.id, labelKey: p.labelKey, descKey: p.descKey, icon: p.icon, keywords: appKeywords(p, t).map(k => k.toLowerCase()),
        active: p.isEnabled(state), hasSettings: Boolean(p.SettingsModal),
      })),
    ]
    const q = query.trim().toLowerCase()
    if (!q) return all
    return all.filter(a => t[a.labelKey].toLowerCase().includes(q) || a.keywords.some(k => k.includes(q)))
  }, [collabEnabled, state, query, t])

  const toggle = (id, value) => {
    if (id === COLLAB.id) { setModal(id); return }
    const plugin = getAppById(id)
    if (!value) { setConfirmOff(id); return }
    setAppEnabled(plugin, value)
    if (value && plugin.needsSetup) setModal(id)
  }

  const disableConfirmed = () => {
    const plugin = getAppById(confirmOff)
    disableApp(plugin.id, plugin.cleanup)
    setAppEnabled(plugin, false)
  }

  const ActiveModal = getAppById(modal)?.SettingsModal ?? null

  return (
    <>
      <div className="relative mb-3">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={e => setQuery(e.target.value)} placeholder={t.appsSearch} className="h-10 rounded-full bg-card pl-10" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {entries.map(app => (
          <AppTile key={app.id} app={app} t={t} onToggle={v => toggle(app.id, v)} onOpenSettings={() => setModal(app.id)} />
        ))}
      </div>
      {!entries.length && <p className="py-4 text-center text-xs text-muted-foreground">{t.appsNoResults}</p>}
      <CollabAppModal open={modal === COLLAB.id} onOpenChange={v => !v && setModal(null)} />
      {ActiveModal && <ActiveModal open onOpenChange={v => !v && setModal(null)} />}
      <ConfirmDialog open={Boolean(confirmOff)} onOpenChange={v => !v && setConfirmOff(null)}
        title={t.appDisableTitle} description={t.appDisableDesc} onConfirm={disableConfirmed} />
    </>
  )
}
