import { useEffect, useMemo, useState, useRef } from 'react'
import { useStore } from '@/store/useStore'
import { useFirebaseSync } from '@/hooks/useFirebaseSync'
import { useCollabSync } from '@/hooks/useCollabSync'
import { useCollabDeepLink } from '@/hooks/useCollabDeepLink'
import { useGoogleCalendarSync } from '@/apps/googleCalendar/useGoogleCalendarSync'
import { AppShell } from '@/components/layout/AppShell'
import { TabBar, SideBar, NativeNavAccessories } from '@/components/layout/TabBar'
import { NavAddButton } from '@/components/layout/NavAddButton'
import { NativeTabBar } from '@/components/layout/NativeTabBar'
import { useLiquidGlass } from '@/hooks/useLiquidGlass'
import { useIsDesktopLayout } from '@/hooks/useIsDesktopLayout'
import { Onboarding } from '@/components/layout/Onboarding'
import { NextSemesterDialog } from '@/components/layout/NextSemesterDialog'
import { PresetUpdateDialog } from '@/components/layout/PresetUpdateDialog'
import { TasksTab } from '@/components/tasks/TasksTab'
import { KanbanTab } from '@/components/kanban/KanbanTab'
import { GradesTab } from '@/components/grades/GradesTab'
import { CalendarTab } from '@/components/calendar/CalendarTab'
import { FocusTab } from '@/components/focus/FocusTab'
import { FloatingFocusWidget } from '@/components/focus/FloatingFocusWidget'
import { SettingsTab } from '@/components/settings/SettingsTab'
import { getAppTabs, getAppById } from '@/apps/registry'
import { StorageWarningModal } from '@/components/common/StorageWarningModal'
import { useTheme } from '@/hooks/useTheme'
import { DaySweepHost } from '@/components/sweep/DaySweepHost'
import { useStandby } from '@/hooks/useStandby'
import { useWidgetSync } from '@/hooks/useWidgetSync'
import { useLiveActivities } from '@/hooks/useLiveActivities'
import { consumeLaunchTab } from '@/lib/widgets/bridge'
import { useHydrateState } from '@/hooks/useHydrateState'
import { StandbyOverlay } from '@/components/standby/StandbyOverlay'
import { GlobalTomatoLayer } from '@/components/pomodoro/GlobalTomatoLayer'
import { BreakActivityHost } from '@/components/breakActivity/BreakActivityHost'
import { useTodayLanding } from '@/apps/today/useTodayLanding'
import { SpotlightOverlay } from '@/apps/quickAction/SpotlightOverlay'
import { QuickActionUndoToast } from '@/components/tasks/quickAction/QuickActionUndoToast'
import { UndoToast } from '@/components/common/UndoToast'
import { NotificationsHost } from '@/components/notifications/NotificationsHost'
import { CollabAliasPromptModal } from '@/components/collab/CollabAliasPromptModal'
import { SyncRulesUpdateHost } from '@/components/settings/SyncRulesUpdateHost'
import { ProactiveSuggestionHost } from '@/components/ai/ProactiveSuggestionHost'
import { cn } from '@/lib/utils'
import { getAppStorageBytes, getLoadWarnings } from '@/store/persist'
import { loadFirebaseConfig } from '@/lib/firebase'
import { useStrings } from '@/lib/strings'
import { collabErrorTextForCode } from '@/lib/collab/errors'
import { matchesShortcut, defaultQuickActionShortcut } from '@/lib/shortcuts'
import { GlobalTooltips } from '@/components/common/GlobalTooltips'

const IS_NATIVE = typeof __NATIVE_BUILD__ !== 'undefined' && __NATIVE_BUILD__ === true
const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.navigator.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true)

const STORAGE_LIMIT = 5 * 1024 * 1024
const TRIPLE_TAP_WINDOW_MS = 450
const SYNTHETIC_MOUSE_MS = 500

const CORE_TABS = ['tasks', 'kanban', 'grades', 'calendar', 'focus', 'notes', 'settings']

function enabledPluginTabIds(state) {
  return getAppTabs()
    .filter(pt => !CORE_TABS.includes(pt.id))
    .filter(pt => getAppById(pt.id)?.isEnabled(state))
    .map(pt => pt.id)
}

function fullscreenAppFor(activeTab, tabs) {
  if (!tabs.includes(activeTab)) return null
  return getAppTabs().find(tab => tab.id === activeTab && tab.fullscreen)?.component ?? null
}

function hasNewerVersionWarning() {
  return getLoadWarnings().includes('newer-version')
    || sessionStorage.getItem('organizer:remote-newer') === '1'
}

function NewerVersionBanner() {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const [visible, setVisible] = useState(hasNewerVersionWarning)
  if (!visible) return null
  return (
    <div className="fixed top-0 inset-x-0 z-50 flex items-center justify-between gap-3 bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100 py-2 text-xs px-4-safe pt-2-safe">
      <span>{t.newerVersionWarning}</span>
      <button className="shrink-0 font-medium underline" onClick={() => setVisible(false)}>×</button>
    </div>
  )
}

function CollabErrorToast() {
  const lastError = useStore(s => s.collabRuntime?.lastError ?? null)
  const clearCollabError = useStore(s => s.clearCollabError)
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const isIconsOnly = (useStore(s => s.settings?.navbar?.labelMode) ?? 'both') === 'icons'
  useEffect(() => {
    if (!lastError) return
    const id = setTimeout(() => clearCollabError(), 6000)
    return () => clearTimeout(id)
  }, [lastError, clearCollabError])
  if (!lastError) return null
  return (
    <div className={cn("fixed inset-x-0 z-50 flex justify-center px-4-safe", isIconsOnly ? "bottom-above-tab-bar-compact" : "bottom-above-tab-bar")}>
      <div className="flex items-center gap-3 rounded-lg bg-destructive text-destructive-foreground px-4 py-2 text-xs shadow-lg max-w-sm">
        <span className="flex-1">{collabErrorTextForCode(lastError.code, t, t.collabSyncFailed)}</span>
        <button className="shrink-0 font-medium" onClick={clearCollabError}>×</button>
      </div>
    </div>
  )
}

function SyncLockedBanner({ onOpenSettings }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const isIconsOnly = (useStore(s => s.settings?.navbar?.labelMode) ?? 'both') === 'icons'
  return (
    <div className={cn("fixed inset-x-0 z-50 flex justify-center px-4-safe", isIconsOnly ? "bottom-above-tab-bar-compact" : "bottom-above-tab-bar")}>
      <button onClick={onOpenSettings}
        className="flex w-full max-w-sm items-center gap-3 rounded-lg bg-destructive px-4 py-2 text-left text-xs text-destructive-foreground shadow-lg">
        <span className="flex-1">{t.encRemoteAlreadyEncrypted}</span>
        <span className="shrink-0 font-medium underline">{t.encUnlockTitle}</span>
      </button>
    </div>
  )
}

const LAST_TAB_KEY = 'organizer:lastTab'

function readLastTab() {
  try {
    return sessionStorage.getItem(LAST_TAB_KEY)
  } catch {
    return null
  }
}

function writeLastTab(tab) {
  try {
    sessionStorage.setItem(LAST_TAB_KEY, tab)
  } catch {
    return
  }
}

const GLASS_SCROLL_TABS = new Set(['settings', 'grades', 'focus'])

function TabPanel({ id, activeTab, children }) {
  const isActive = id === activeTab
  return (
    <div aria-hidden={!isActive} data-tab-panel data-glass-scroll={GLASS_SCROLL_TABS.has(id) || undefined} className={cn(
      'transition-opacity duration-150 h-full w-full',
      isActive ? 'opacity-100' : 'pointer-events-none opacity-0 invisible absolute inset-0'
    )}>
      {children}
    </div>
  )
}

export default function App() {
  const hydrated = useHydrateState()
  useTodayLanding(hydrated)
  useTheme()
  useCollabSync()
  useCollabDeepLink()
  useGoogleCalendarSync()
  useWidgetSync()
  useLiveActivities()
  const standbyActive = useStandby()
  const onboardingDone = useStore(s => s.onboardingDone)
  const completeOnboarding = useStore(s => s.completeOnboarding)
  const pluginTabsKey = useStore(s => enabledPluginTabIds(s).join(','))
  const tabs = useMemo(
    () => [...CORE_TABS, ...(pluginTabsKey ? pluginTabsKey.split(',') : [])],
    [pluginTabsKey],
  )
  const [activeTab, setActiveTab] = useState(() => {
    const state = useStore.getState()
    const known = [...CORE_TABS, ...enabledPluginTabIds(state)]
    const requested = new URLSearchParams(window.location.search).get('tab')
    if (known.includes(requested)) return requested
    const preferred = state.settings?.defaultTab ?? 'last'
    if (preferred !== 'last' && known.includes(preferred)) return preferred
    const remembered = readLastTab()
    return known.includes(remembered) ? remembered : 'tasks'
  })
  const FullscreenApp = fullscreenAppFor(activeTab, tabs)
  const returnTab = useRef('tasks')
  useEffect(() => {
    writeLastTab(activeTab)
    useStore.getState().setCurrentTab(activeTab)
    if (!FullscreenApp) returnTab.current = activeTab
  }, [activeTab, FullscreenApp])

  // State loads from IndexedDB after the first render, so the tab chosen by the
  // initializer predates defaultTab being known. Resolve it once on hydration.
  const defaultTabApplied = useRef(false)
  if (hydrated && !defaultTabApplied.current) {
    defaultTabApplied.current = true
    if (!new URLSearchParams(window.location.search).get('tab')) {
      const state = useStore.getState()
      const preferred = state.settings?.defaultTab ?? 'last'
      const known = [...CORE_TABS, ...enabledPluginTabIds(state)]
      if (preferred !== 'last' && known.includes(preferred) && preferred !== activeTab) {
        setActiveTab(preferred)
      }
    }
  }
  useEffect(() => {
    const apply = () => {
      consumeLaunchTab().then(tab => {
        if (tab) useStore.getState().setActiveTab(tab)
      })
    }
    apply()
    const onVisible = () => {
      if (document.visibilityState === 'visible') apply()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])
  const navbarMobilePosition = useStore(s => s.settings?.navbar?.mobilePosition ?? 'bottom')
  const navbarLabelMode = useStore(s => s.settings?.navbar?.labelMode ?? 'both')
  const isIconsOnly = navbarLabelMode === 'icons'
  const requestedTab = useStore(s => s.activeTab)
  const clearRequestedTab = useStore(s => s.setActiveTab)
  const canOpenRequestedTab = Boolean(requestedTab) && tabs.includes(requestedTab)
  if (canOpenRequestedTab && requestedTab !== activeTab) setActiveTab(requestedTab)
  useEffect(() => {
    if (canOpenRequestedTab) clearRequestedTab(null)
  }, [canOpenRequestedTab, clearRequestedTab])
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showStorageWarning, setShowStorageWarning] = useState(false)
  const [standalone, setStandalone] = useState(isStandalone)
  useEffect(() => {
    const mq = window.matchMedia?.('(display-mode: standalone)')
    const sync = () => setStandalone(isStandalone())
    sync()
    mq?.addEventListener?.('change', sync)
    return () => mq?.removeEventListener?.('change', sync)
  }, [])
  const safeTop = IS_NATIVE || standalone
  const mobileSide = navbarMobilePosition === 'side'
  const liquidGlass = useLiquidGlass()
  const isDesktopLayout = useIsDesktopLayout()
  const nativeTabBarActive = liquidGlass && !mobileSide
  const nativeTabBarPlacement = isDesktopLayout ? 'top' : 'bottom'
  const { status: syncStatus, pullIfStale, pullNow } = useFirebaseSync()

  const quickActionAppEnabled = useStore(s => s.settings?.apps?.quickAction !== false)
  const quickActionShortcutRaw = useStore(s => s.settings?.apps?.quickActionShortcut)
  const quickActionShortcut = quickActionShortcutRaw === undefined ? defaultQuickActionShortcut() : quickActionShortcutRaw
  const [spotlightOpen, setSpotlightOpen] = useState(false)

  useEffect(() => {
    if (!quickActionAppEnabled) return
    const handleKeyDown = e => {
      if (matchesShortcut(e, quickActionShortcut)) {
        e.preventDefault()
        setSpotlightOpen(v => !v)
        return
      }
      if (e.key === 'Escape') {
        setSpotlightOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [quickActionAppEnabled, quickActionShortcut])

  const aiAssistantEnabled = useStore(s => s.settings?.apps?.aiAssistant === true)
  const aiAssistantShortcut = useStore(s => s.settings?.apps?.aiAssistantShortcut)

  useEffect(() => {
    if (!aiAssistantEnabled || !aiAssistantShortcut) return
    const handleKeyDown = e => {
      if (matchesShortcut(e, aiAssistantShortcut)) {
        e.preventDefault()
        useStore.getState().requestAiContext(activeTab)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [aiAssistantEnabled, aiAssistantShortcut, activeTab])

  const quickActionTripleTap = useStore(s => s.settings?.apps?.quickActionTripleTap ?? false)

  useEffect(() => {
    if (!quickActionAppEnabled || !quickActionTripleTap) return
    let taps = []
    let lastTouch = 0

    const registerTap = (e) => {
      if (e.target.closest?.('button, input, textarea, a, select, [role="button"], [contenteditable]')) return
      const now = Date.now()
      taps = taps.filter(ts => now - ts < TRIPLE_TAP_WINDOW_MS)
      taps.push(now)
      if (taps.length >= 3) {
        taps = []
        setSpotlightOpen(v => !v)
      }
    }
    const handleTouchEnd = (e) => {
      lastTouch = Date.now()
      registerTap(e)
    }
    const handleMouseDown = (e) => {
      if (Date.now() - lastTouch < SYNTHETIC_MOUSE_MS) return
      registerTap(e)
    }

    window.addEventListener('touchend', handleTouchEnd)
    window.addEventListener('mousedown', handleMouseDown)
    return () => {
      window.removeEventListener('touchend', handleTouchEnd)
      window.removeEventListener('mousedown', handleMouseDown)
    }
  }, [quickActionAppEnabled, quickActionTripleTap])

  useEffect(() => {
    pullIfStale()
  }, [activeTab, pullIfStale])

  useEffect(() => {
    let cancelled = false
    const check = async () => {
      if (loadFirebaseConfig()) return
      const bytes = await getAppStorageBytes()
      if (!cancelled && bytes > STORAGE_LIMIT) setShowStorageWarning(true)
    }
    check()
    const id = setInterval(check, 30_000)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [])

  if (!hydrated) return <AppShell><div className="h-full" /></AppShell>

  if (!onboardingDone) return <AppShell><Onboarding onDone={completeOnboarding} onSyncRestored={pullNow} /></AppShell>

  if (standbyActive) return <AppShell><StandbyOverlay /></AppShell>

  if (FullscreenApp) return <AppShell><FullscreenApp onLeave={() => setActiveTab(returnTab.current)} /><NotificationsHost /></AppShell>

  const contentPadding = nativeTabBarActive ? `native-tab-bar-${nativeTabBarPlacement}`
    : mobileSide ? 'pb-0'
    : isIconsOnly ? 'floating-tab-bar-compact'
    : 'floating-tab-bar'
  return (
    <AppShell>
      <div className="flex h-full overflow-hidden">
        {!nativeTabBarActive && <SideBar activeTab={activeTab} onTabChange={setActiveTab} open={sidebarOpen} onToggle={() => setSidebarOpen(v => !v)} mobileSide={mobileSide && !isDesktopLayout} />}
        <div className={cn('relative min-w-0 flex-1 overflow-hidden md:pb-0', safeTop && 'native-safe-top', contentPadding)}>
          {tabs.map(tab => {
            const pluginTab = getAppTabs().find(pt => pt.id === tab)
            if (pluginTab?.fullscreen) return null
            const PluginComp = pluginTab?.component
            return (
              <TabPanel key={tab} id={tab} activeTab={activeTab}>
                {tab === 'tasks' && <TasksTab />}
                {tab === 'kanban' && <KanbanTab />}
                {tab === 'grades' && <GradesTab />}
                {tab === 'calendar' && <CalendarTab />}
                {tab === 'focus' && <FocusTab />}
                {tab === 'settings' && <SettingsTab syncStatus={syncStatus} />}
                {PluginComp && <PluginComp />}
              </TabPanel>
            )
          })}
          <BreakActivityHost />
        </div>
      </div>
      {nativeTabBarActive && <NativeTabBar activeTab={activeTab} onTabChange={setActiveTab} placement={nativeTabBarPlacement} />}
      {nativeTabBarActive && <NativeNavAccessories placement={nativeTabBarPlacement} activeTab={activeTab} />}
      {nativeTabBarActive && <NavAddButton variant="native" />}
      {!nativeTabBarActive && !mobileSide && <TabBar activeTab={activeTab} onTabChange={setActiveTab} />}
      <GlobalTomatoLayer activeTab={activeTab} />
      <CollabErrorToast />
      {syncStatus === 'key-required' && activeTab !== 'settings' && (
        <SyncLockedBanner onOpenSettings={() => setActiveTab('settings')} />
      )}
      <NewerVersionBanner />
      <NextSemesterDialog />
      <PresetUpdateDialog />
      {showStorageWarning && <StorageWarningModal onDismiss={() => setShowStorageWarning(false)} />}
      <SpotlightOverlay open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />
      <GlobalTooltips />
      <QuickActionUndoToast />
      <UndoToast />
      <NotificationsHost />
      <DaySweepHost />
      <CollabAliasPromptModal />
      <SyncRulesUpdateHost syncStatus={syncStatus} onResolved={pullNow} />
      <ProactiveSuggestionHost />
      <FloatingFocusWidget />
    </AppShell>
  )
}
