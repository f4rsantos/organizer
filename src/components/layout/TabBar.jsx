import { useState, useRef, useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { cn } from '@/lib/utils'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { selectActiveAgentRunPill } from '@/store/selectors'
import { useNavTabs } from './useNavTabs'
import { useLiquidLens } from './useLiquidLens'
import { useScrollShrink } from './useScrollShrink'
import { NavAddButton } from './NavAddButton'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { useNotificationBell } from '@/hooks/useNotificationBell'

function AgentRunPill({ orientation, activeTab }) {
  const pill = useStore(useShallow(selectActiveAgentRunPill))
  const setActiveTab = useStore(s => s.setActiveTab)
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)

  if (!pill) return null
  if (activeTab === 'aiAssistant') return null
  if (pill.phase === 'working') return null

  const label = pill.phase === 'failed' ? t.aiPillFailed
    : pill.phase === 'interrupted' ? t.aiPillInterrupted
    : t.aiPillReplyReady

  const tone = pill.phase === 'failed' || pill.phase === 'interrupted' ? 'text-destructive' : 'text-primary'

  return (
    <button
      onClick={() => setActiveTab?.('aiAssistant')}
      title={label}
      className={cn(
        'text-xs font-medium transition-colors hover:underline',
        tone,
        orientation === 'collapsed' ? 'block' : 'block px-3 py-1',
      )}>
      {label}
    </button>
  )
}

function NavNotificationBell() {
  const { t, shouldShowBell, hasUnread, unread, upcoming, onClearUnread } = useNotificationBell()
  if (!shouldShowBell) return null
  return (
    <NotificationBell
      unread={unread}
      upcoming={upcoming}
      hasUnread={hasUnread}
      unreadLabel={t.notificationBellUnread}
      upcomingLabel={t.notificationBellUpcoming}
      emptyLabel={t.notificationBellEmpty}
      clearLabel={t.notificationBellClear}
      onClearUnread={onClearUnread}
    />
  )
}

function FolderMenu({ folder, activeTab, onTabChange, orientation, labelMode }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const Icon = folder.icon
  const holdsActive = folder.items.some(i => i.id === activeTab)
  const anchor = orientation === 'sidebar' ? 'left-0 bottom-full mb-2'
    : orientation === 'collapsed' ? 'left-full bottom-0 ml-2'
    : 'right-2 bottom-full mb-2'
  const showIcon = labelMode !== 'names'
  const showLabel = labelMode !== 'icons'

  useEffect(() => {
    if (!open) return
    const onDown = e => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const trigger =
    orientation === 'collapsed' ? (
      <button onClick={() => setOpen(v => !v)}
        title={folder.label}
        className={cn('flex items-center justify-center rounded-lg px-3 py-2.5 transition-colors',
          holdsActive ? 'text-primary' : 'text-muted-foreground/40 hover:text-muted-foreground')}>
        <Icon className="h-4 w-4" />
      </button>
    ) : orientation === 'sidebar' ? (
      <button onClick={() => setOpen(v => !v)}
        className={cn('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors w-full text-left',
          holdsActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}>
        {showIcon && <Icon className={cn('h-4 w-4 shrink-0', holdsActive && 'text-primary')} />} {showLabel && <span className="truncate">{folder.label}</span>}
      </button>
    ) : (
      <button onClick={() => setOpen(v => !v)}
        className={cn('flex w-full min-w-0 flex-col items-center transition-colors',
          holdsActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
          showLabel ? 'gap-1 py-3 text-xs' : 'py-2')}>
        {showIcon && <Icon className={cn('h-5 w-5 transition-transform duration-150', holdsActive && 'scale-110')} />}
        {showLabel && <span className="font-medium truncate max-w-full">{folder.label}</span>}
      </button>
    )

  return (
    <div ref={menuRef} className={cn('relative', orientation === 'bottom' && 'min-w-0 flex-1', orientation === 'collapsed' && 'w-full flex justify-center')}>
      {trigger}
      {open && (
        <>
          <div className="fixed inset-0 z-40 cursor-pointer" onClick={() => setOpen(false)} onPointerDown={() => setOpen(false)} />
          <div className={cn('absolute z-50 min-w-40 rounded-xl border border-border bg-background p-1 shadow-lg', anchor)}>
            {folder.items.map(({ id, label, icon: ItemIcon, isAdd }) => (
              isAdd
                ? <NavAddButton key={id} variant="menu" />
                : <button key={id} onClick={() => { onTabChange(id); setOpen(false) }}
                    className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors text-left',
                      activeTab === id ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-secondary')}>
                    <ItemIcon className="h-4 w-4 shrink-0" /> {label}
                  </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function NativeNavAccessories({ placement, activeTab }) {
  if (placement === 'top') {
    return (
      <div className="fixed right-4 top-native-tab-bar z-40 flex items-center gap-2">
        <AgentRunPill orientation="sidebar" activeTab={activeTab} />
        <NavNotificationBell />
      </div>
    )
  }
  return (
    <div className="fixed inset-x-0 bottom-native-tab-bar z-40 flex justify-center px-safe pointer-events-none">
      <div className="pointer-events-auto">
        <AgentRunPill orientation="bottom" activeTab={activeTab} />
      </div>
    </div>
  )
}

export function TabBar({ activeTab, onTabChange }) {
  const { items, labelMode } = useNavTabs()
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const showIcon = labelMode !== 'names'
  const showLabel = labelMode !== 'icons'
  const activeIndex = items.findIndex(item => item.id === activeTab || item.items?.some(child => child.id === activeTab))
  const ActiveIcon = items[activeIndex]?.icon
  const lensRef = useLiquidLens(activeIndex, items.length)
  const [shrunk, setShrunk] = useScrollShrink(activeTab)
  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center px-safe pb-safe md:hidden">
      <div className="pointer-events-auto flex w-full justify-center pb-1">
        <AgentRunPill orientation="bottom" activeTab={activeTab} />
      </div>
      <div data-shrunk={shrunk} className="group/nav relative mx-3 mb-3.5 w-[calc(100%-1.5rem)]">
        <span aria-hidden="true"
          className="absolute inset-y-0 left-0 w-full rounded-full border border-border/70 bg-popover/80 shadow-lg backdrop-blur-xl backdrop-saturate-150 transition-[width] duration-(--dur-liquid) ease-(--spring-liquid) group-data-[shrunk=true]/nav:w-(--nav-h) motion-reduce:transition-none" />
        <div aria-hidden={shrunk} inert={shrunk}
          className="pointer-events-auto relative flex w-full px-1 transition-[opacity,filter,transform] duration-(--dur-spring) ease-(--spring) origin-left group-data-[shrunk=true]/nav:pointer-events-none group-data-[shrunk=true]/nav:scale-90 group-data-[shrunk=true]/nav:opacity-0 group-data-[shrunk=true]/nav:blur-sm group-data-[shrunk=false]/nav:delay-75 motion-reduce:transition-none"
          ref={el => el?.parentElement?.style.setProperty('--nav-h', `${el.offsetHeight}px`)}>
          <span ref={lensRef} aria-hidden="true" className="liquid-lens" style={{ width: `${100 / Math.max(items.length, 1)}%` }} />
          {items.map(item => (
            item.isFolder
              ? <FolderMenu key={item.id} folder={item} activeTab={activeTab} onTabChange={onTabChange} orientation="bottom" labelMode={labelMode} />
              : item.isAdd
                ? <NavAddButton key={item.id} variant="bottom" labelMode={labelMode} />
                : <button key={item.id} onClick={() => onTabChange(item.id)}
                    className={cn(
                      'group relative flex min-w-0 flex-1 flex-col items-center transition-colors duration-150',
                      showLabel ? 'gap-1 py-3 text-xs' : 'py-3.5',
                      activeTab === item.id ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                    )}>
                    {showIcon && <item.icon className={cn('h-5 w-5 transition-transform duration-(--dur-snappy) ease-(--spring-snappy) group-active:scale-[0.86]', activeTab === item.id && 'scale-110')} />}
                    {showLabel && <span className={cn('max-w-full truncate', activeTab === item.id ? 'font-semibold' : 'font-medium')}>{item.label}</span>}
                  </button>
          ))}
        </div>
        <button type="button" aria-label={t.showNavigation} tabIndex={shrunk ? 0 : -1} onClick={() => setShrunk(false)}
          className="absolute inset-y-0 left-0 grid w-(--nav-h) scale-75 place-items-center rounded-full text-primary opacity-0 transition-[opacity,transform] duration-(--dur-spring) ease-(--spring) pointer-events-none group-data-[shrunk=true]/nav:pointer-events-auto group-data-[shrunk=true]/nav:scale-100 group-data-[shrunk=true]/nav:opacity-100 group-data-[shrunk=true]/nav:delay-100 active:scale-90 motion-reduce:transition-none">
          {ActiveIcon && <ActiveIcon className="h-5 w-5" />}
        </button>
      </div>
    </nav>
  )
}

export function SideBar({ activeTab, onTabChange, open, onToggle, mobileSide = false }) {
  const { items, labelMode } = useNavTabs()
  const vis = mobileSide ? 'flex pt-safe pb-safe pl-safe' : 'hidden md:flex'
  const isIconsOnly = labelMode === 'icons'

  if (!open || isIconsOnly) {
    return (
      <nav className={cn(vis, 'flex-col items-center gap-1 w-10 shrink-0 pt-8')}>
        {items.map(item => (
          item.isFolder
            ? <FolderMenu key={item.id} folder={item} activeTab={activeTab} onTabChange={onTabChange} orientation="collapsed" labelMode={labelMode} />
            : item.isAdd
              ? <NavAddButton key={item.id} variant="sidebar-collapsed" />
              : <button key={item.id} onClick={() => onTabChange(item.id)}
                  title={item.label}
                  className={cn('flex items-center justify-center rounded-lg px-3 py-2.5 transition-colors duration-150',
                    activeTab === item.id ? 'text-primary' : 'text-muted-foreground/40 hover:text-muted-foreground'
                  )}>
                  <item.icon className="h-4 w-4" />
                </button>
        ))}
        <div className="flex-1 cursor-pointer w-full" onClick={onToggle} />
        {!mobileSide && (
          <div className="pb-1">
            <NavNotificationBell />
          </div>
        )}
        <AgentRunPill orientation="collapsed" activeTab={activeTab} />
      </nav>
    )
  }

  const showIcon = labelMode !== 'names'
  const showLabel = labelMode !== 'icons'
  return (
    <nav className={cn(vis, 'flex-col gap-1 w-56 shrink-0 pt-8 px-4')}>
      {items.map(item => (
        item.isFolder
          ? <FolderMenu key={item.id} folder={item} activeTab={activeTab} onTabChange={onTabChange} orientation="sidebar" labelMode={labelMode} />
          : item.isAdd
            ? <NavAddButton key={item.id} variant="sidebar" labelMode={labelMode} />
            : <button key={item.id} onClick={() => onTabChange(item.id)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 text-left',
                  activeTab === item.id
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}>
                {showIcon && <item.icon className={cn('h-4 w-4 shrink-0', activeTab === item.id && 'text-primary')} />}
                {showLabel && item.label}
              </button>
      ))}
      <div className="flex-1 cursor-pointer" onClick={onToggle} />
      <div className="flex items-center justify-between px-1 pb-2">
        {!mobileSide ? <NavNotificationBell /> : <span />}
        <AgentRunPill orientation="sidebar" activeTab={activeTab} />
      </div>
    </nav>
  )
}
