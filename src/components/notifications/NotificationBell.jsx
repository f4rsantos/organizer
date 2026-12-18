import { Bell, CheckSquare, Sparkles, Timer } from 'lucide-react'
import { cn } from '@/lib/utils'
import { notificationKind } from '@/lib/notifications/kind'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

const KIND_ICONS = { task: CheckSquare, focus: Timer, assistant: Sparkles, general: Bell }

function NotificationRow({ entry, unread }) {
  const Icon = KIND_ICONS[notificationKind(entry)]
  return (
    <li className="flex items-start gap-3 rounded-xl px-2 py-2">
      <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full',
        unread ? 'bg-accent text-primary' : 'bg-secondary text-muted-foreground')}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate text-sm', unread ? 'font-medium text-foreground' : 'text-muted-foreground')}>{entry.title}</span>
        {entry.body && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{entry.body}</span>}
      </span>
    </li>
  )
}

function Section({ title, action, children }) {
  return (
    <section>
      <div className="flex h-7 items-center justify-between px-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{title}</h3>
        {action}
      </div>
      <ul>{children}</ul>
    </section>
  )
}

export function NotificationBell({ label, unread, upcoming, unreadLabel, upcomingLabel, emptyLabel, clearLabel, hasUnread, onClearUnread, side = 'right', align = 'end' }) {
  const empty = unread.length === 0 && upcoming.length === 0
  return (
    <Popover>
      <PopoverTrigger aria-label={label} render={
        <button type="button"
          className={cn('relative grid h-9 w-9 place-items-center rounded-full transition-[background-color,color,transform] duration-(--dur-snappy) ease-(--spring-snappy) hover:bg-card active:scale-90 data-popup-open:bg-card',
            hasUnread ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')} />
      }>
        <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
        {hasUnread && <span aria-hidden="true" className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-primary ring-2 ring-background" />}
      </PopoverTrigger>
      <PopoverContent side={side} align={align} className="grid max-h-[min(28rem,70vh)] w-80 gap-2 overflow-y-auto p-2">
        {empty && (
          <div className="grid place-items-center gap-2 px-4 py-8 text-center text-sm text-muted-foreground">
            <Bell className="h-5 w-5" strokeWidth={1.75} />
            {emptyLabel}
          </div>
        )}
        {unread.length > 0 && (
          <Section title={unreadLabel} action={
            <button type="button" onClick={onClearUnread}
              className="rounded-full px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
              {clearLabel}
            </button>
          }>
            {unread.map(entry => <NotificationRow key={entry.id} entry={entry} unread />)}
          </Section>
        )}
        {upcoming.length > 0 && (
          <Section title={upcomingLabel}>
            {upcoming.map(entry => <NotificationRow key={entry.id} entry={entry} />)}
          </Section>
        )}
      </PopoverContent>
    </Popover>
  )
}
