import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import { MoreHorizontal, PanelLeft, Plus } from 'lucide-react'
import { navSlotLimit, splitNavOverflow } from '@/lib/navOverflow'
import { navDock } from '@/lib/navDock'
import { useShallow } from 'zustand/react/shallow'
import { cn } from '@/lib/utils'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { selectActiveAgentRunPill } from '@/store/selectors'
import { useNavTabs } from './useNavTabs'
import { useLiquidLens } from './useLiquidLens'
import { useScrollShrink } from './useScrollShrink'
import { NavAddButton } from './NavAddButton'
import { SIDE_ICON_CLASS, SIDE_IDLE_CLASS, SIDE_ITEM_CLASS, SIDE_LABEL_CLASS } from './sideNavClasses'
import { LiquidHighlight } from '@/components/common/LiquidHighlight'
import { useNotificationBell } from '@/hooks/useNotificationBell'
import { ConnectedNotificationBell } from '@/components/notifications/ConnectedNotificationBell'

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
    orientation !== 'bottom' ? (
      <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}
        title={orientation === 'collapsed' ? folder.label : undefined}
        className={cn(SIDE_ITEM_CLASS, 'w-full', holdsActive ? 'bg-accent text-accent-foreground group-data-[open=false]/sidebar:bg-transparent group-data-[open=false]/sidebar:text-primary' : SIDE_IDLE_CLASS)}>
        {(showIcon || orientation === 'collapsed') && <Icon strokeWidth={1.75} className={SIDE_ICON_CLASS} />}
        <span className={SIDE_LABEL_CLASS}>{folder.label}</span>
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
    <div ref={menuRef} className={cn('relative', orientation === 'bottom' && 'min-w-0 flex-1')}>
      {trigger}
      {open && (
        <>
          <div className="fixed inset-0 z-40 cursor-pointer" onClick={() => setOpen(false)} onPointerDown={() => setOpen(false)} />
          <div className={cn('absolute z-50 min-w-40 rounded-2xl border border-border bg-popover p-1 shadow-lg animate-in fade-in-0 zoom-in-90 duration-(--dur-spring) ease-(--spring) motion-reduce:animate-none', anchor, orientation === 'collapsed' ? 'origin-bottom-left' : 'origin-bottom')}>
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
        <div className="max-md:hidden"><ConnectedNotificationBell side="bottom" align="end" /></div>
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

const NAV_MORE_ID = '__more__'

export function TabBar({ activeTab, onTabChange }) {
  const { items: allItems, labelMode } = useNavTabs()
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const showIcon = labelMode !== 'names'
  const showLabel = labelMode !== 'icons'
  const dockedAction = useSyncExternalStore(navDock.subscribe, () => navDock.get(activeTab))
  const slotLimit = navSlotLimit({ docked: Boolean(dockedAction), iconsOnly: labelMode === 'icons' })
  const items = splitNavOverflow(allItems, slotLimit, { id: NAV_MORE_ID, label: t.navMore, icon: MoreHorizontal })
  const activeIndex = items.findIndex(item => item.id === activeTab || item.items?.some(child => child.id === activeTab))
  const ActiveIcon = items[activeIndex]?.icon
  const lensRef = useLiquidLens(activeIndex, items.length)
  const [shrunk, setShrunk] = useScrollShrink(activeTab)
  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center px-safe pb-safe md:hidden">
      <div className="pointer-events-auto flex w-full justify-center pb-1">
        <AgentRunPill orientation="bottom" activeTab={activeTab} />
      </div>
      <div className="flex w-[calc(100%-1.5rem)] items-stretch gap-2 mb-3.5">
      <div data-shrunk={shrunk} className="group/nav relative min-w-0 flex-1">
        <span aria-hidden="true"
          className="absolute inset-y-0 left-0 w-full rounded-full border border-border/70 bg-popover/80 shadow-lg backdrop-blur-xl backdrop-saturate-150 transition-[width] duration-(--dur-liquid) ease-(--spring-liquid) group-data-[shrunk=true]/nav:w-(--nav-h) motion-reduce:transition-none" />
        <div aria-hidden={shrunk} inert={shrunk}
          className="pointer-events-auto relative flex w-full px-1 transition-[opacity,filter,transform] duration-(--dur-spring) ease-(--spring) origin-left group-data-[shrunk=true]/nav:pointer-events-none group-data-[shrunk=true]/nav:scale-90 group-data-[shrunk=true]/nav:opacity-0 group-data-[shrunk=true]/nav:blur-sm group-data-[shrunk=false]/nav:delay-75 motion-reduce:transition-none"
          ref={el => el?.parentElement?.parentElement?.style.setProperty('--nav-h', `${el.offsetHeight}px`)}>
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
        <div className="@container pointer-events-none absolute inset-0">
          <button type="button" aria-label={t.showNavigation} tabIndex={shrunk ? 0 : -1} onClick={() => setShrunk(false)}
            style={{ '--tab-center': (activeIndex + 0.5) / Math.max(items.length, 1) }}
            className="pointer-events-none grid h-full w-(--nav-h) translate-x-[calc(100cqw*var(--tab-center)-var(--nav-h)/2)] place-items-center rounded-full text-primary opacity-0 transition-[opacity,translate,scale] duration-(--dur-liquid) ease-(--spring-liquid) group-data-[shrunk=true]/nav:pointer-events-auto group-data-[shrunk=true]/nav:translate-x-0 group-data-[shrunk=true]/nav:opacity-100 active:scale-90 motion-reduce:transition-none">
            {ActiveIcon && <ActiveIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {dockedAction && (
        <button type="button" aria-label={dockedAction.label} onClick={dockedAction.onClick}
          className="pointer-events-auto grid w-(--nav-h) shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-(--dur-snappy) ease-(--spring-snappy) active:scale-[0.92] animate-in zoom-in-75 fade-in-0 duration-(--dur-spring)">
          <Plus className="h-6 w-6" />
        </button>
      )}
      </div>
    </nav>
  )
}

function SideNavButton({ item, active, showIcon, collapsed, onSelect, className }) {
  return (
    <button type="button" onClick={() => onSelect(item.id)} aria-current={active ? 'page' : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(SIDE_ITEM_CLASS, active ? 'text-accent-foreground group-data-[open=false]/sidebar:text-primary' : SIDE_IDLE_CLASS, className)}>
      {(showIcon || collapsed) && <item.icon strokeWidth={1.75}
        className={cn(SIDE_ICON_CLASS, 'group-active/side:scale-90', active && 'scale-110')} />}
      <span className={SIDE_LABEL_CLASS}>{item.label}</span>
    </button>
  )
}

function SideBarHeader({ t, canToggle, onToggle }) {
  return (
    <div className="relative mb-4 flex h-10 shrink-0 items-center overflow-hidden">
      <p className={cn(SIDE_LABEL_CLASS, 'px-3 font-heading text-xl font-semibold tracking-tight')}>{t.appName}</p>
      {canToggle && (
        <button type="button" onClick={onToggle} aria-label={t.toggleNavigation} title={t.toggleNavigation}
          className="absolute right-0 grid h-10 w-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground group-data-[open=false]/sidebar:bg-transparent group-data-[open=false]/sidebar:not-hover:text-muted-foreground/40">
          <PanelLeft strokeWidth={1.75} className={SIDE_ICON_CLASS} />
        </button>
      )}
    </div>
  )
}

function sideBarSize(open, mobileSide) {
  if (mobileSide) return open ? 'w-58 pl-[calc(0.5rem+env(safe-area-inset-left,0px))] pr-2' : 'w-[calc(2.75rem+env(safe-area-inset-left,0px))] pl-safe'
  return open ? 'w-58 px-3 shadow-[inset_-1px_0_0_var(--border)]' : 'w-11 px-0'
}

export function SideBar({ activeTab, onTabChange, open, onToggle, mobileSide = false }) {
  const { items, labelMode } = useNavTabs()
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const { shouldShowBell } = useNotificationBell()
  const showsBell = shouldShowBell && !mobileSide
  const isIconsOnly = labelMode === 'icons'
  const expanded = open && !isIconsOnly
  const orientation = expanded ? 'sidebar' : 'collapsed'
  const settingsItem = items.find(item => item.id === 'settings')
  const mainItems = items.filter(item => item !== settingsItem)
  const buttonProps = { showIcon: labelMode !== 'names', collapsed: !expanded, onSelect: onTabChange }

  return (
    <nav aria-label={t.appName} data-open={expanded}
      className={cn('group/sidebar relative z-30 shrink-0 flex-col gap-1 pt-8 pb-3 transition-[width,padding,box-shadow] duration-(--dur-liquid) ease-(--spring-liquid) motion-reduce:transition-none',
        mobileSide ? 'flex pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]' : 'hidden md:flex',
        sideBarSize(expanded, mobileSide))}>
      <LiquidHighlight selector='[aria-current="page"]' activeKey={`${activeTab}:${labelMode}`} className="rounded-2xl group-data-[open=false]/sidebar:opacity-0" />
      <SideBarHeader t={t} canToggle={!isIconsOnly} onToggle={onToggle} />
      {mainItems.map(item => {
        if (item.isFolder) return <FolderMenu key={item.id} folder={item} activeTab={activeTab} onTabChange={onTabChange} orientation={orientation} labelMode={labelMode} />
        if (item.isAdd) return <NavAddButton key={item.id} variant={expanded ? 'sidebar' : 'sidebar-collapsed'} labelMode={labelMode} />
        return <SideNavButton key={item.id} item={item} active={activeTab === item.id} {...buttonProps} />
      })}
      <div className="flex-1 cursor-pointer" onClick={isIconsOnly ? undefined : onToggle} />
      <AgentRunPill orientation={orientation} activeTab={activeTab} />
      {settingsItem && (
        <SideNavButton item={settingsItem} active={activeTab === settingsItem.id} {...buttonProps}
          className={showsBell ? 'mr-11 group-data-[open=false]/sidebar:mr-0 group-data-[open=false]/sidebar:mb-11' : undefined} />
      )}
      {showsBell && (
        <div className="absolute right-3 bottom-3 grid h-10 w-10 place-items-center group-data-[open=false]/sidebar:right-0.5">
          <ConnectedNotificationBell />
        </div>
      )}
    </nav>
  )
}
