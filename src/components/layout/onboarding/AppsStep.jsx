import { Switch } from '@/components/ui/switch'
import { useStore } from '@/store/useStore'
import { onboardingApps } from '@/apps/registry'
import { cn } from '@/lib/utils'
import { StepHeading } from './StepHeading'

function AppToggle({ app, t, enabled, onToggle }) {
  const Icon = app.icon
  return (
    <label className={cn(
      'flex cursor-pointer items-start gap-3 rounded-3xl p-4 transition-colors',
      enabled ? 'bg-accent' : 'bg-card hover:bg-secondary',
    )}>
      <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors',
        enabled ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground')}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{t[app.labelKey]}</span>
        <span className="block text-xs leading-relaxed text-muted-foreground">{t[app.descKey]}</span>
      </span>
      <Switch checked={enabled} onCheckedChange={onToggle} className="mt-0.5" />
    </label>
  )
}

export function AppsStep({ t }) {
  const state = useStore(s => s)
  const updateSettings = useStore(s => s.updateSettings)
  const apps = onboardingApps(state)

  const toggle = (app, value) => {
    const current = useStore.getState()
    app.setEnabled(updateSettings, current.settings?.apps ?? {}, value, current)
  }

  return (
    <div>
      <StepHeading title={t.obAppsTitle} desc={t.obAppsDesc} />
      <div className="grid gap-2.5 sm:grid-cols-2">
        {apps.map(app => (
          <AppToggle key={app.id} app={app} t={t} enabled={app.isEnabled(state)} onToggle={v => toggle(app, v)} />
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">{t.obAppsLater}</p>
    </div>
  )
}
