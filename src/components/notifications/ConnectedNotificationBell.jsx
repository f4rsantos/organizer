import { useNotificationBell } from '@/hooks/useNotificationBell'
import { cn } from '@/lib/utils'
import { NotificationBell } from './NotificationBell'

export function ConnectedNotificationBell({ side = 'right', align = 'end' }) {
  const { t, shouldShowBell, hasUnread, unread, upcoming, onClearUnread } = useNotificationBell()
  if (!shouldShowBell) return null
  return (
    <NotificationBell
      label={t.notifications}
      side={side}
      align={align}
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

export function HeaderBell({ className }) {
  return (
    <div className={cn('shrink-0 md:hidden', className)}>
      <ConnectedNotificationBell side="bottom" align="end" />
    </div>
  )
}
