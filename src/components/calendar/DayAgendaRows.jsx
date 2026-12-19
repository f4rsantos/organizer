import { Share2, StickyNote, Users } from 'lucide-react'
import { TaskCheckbox } from '@/components/tasks/TaskRowParts'
import { dayTimeRange } from '@/lib/calendar/dayAgenda'
import { CLASS_COLORS } from '@/lib/constants'
import { cn } from '@/lib/utils'

const ICON_BUTTON = 'grid h-9 w-9 shrink-0 place-items-center self-center rounded-full transition-colors hover:bg-foreground/10'

function EventTime({ range, allDayLabel }) {
  if (!range) return <span className="w-12 shrink-0 text-xs font-medium leading-5 text-muted-foreground">{allDayLabel}</span>
  return (
    <span className="grid w-12 shrink-0 content-start tabular-nums">
      <span className="text-sm font-semibold leading-5">{range.start ?? '…'}</span>
      {(range.end || range.continues === 'after') && (
        <span className="text-xs text-muted-foreground">{range.end ?? '…'}</span>
      )}
    </span>
  )
}

function EventText({ event }) {
  const shared = Boolean(event.sharedMeta || event.sharedRef)
  return (
    <span className="grid min-w-0 flex-1 content-start gap-0.5 text-left">
      <span className="flex items-center gap-1.5 text-sm font-semibold leading-5">
        <span className="min-w-0 break-words">{event.title}</span>
        {shared && <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
      </span>
      {event.note && <span className="break-words text-xs text-muted-foreground">{event.note}</span>}
    </span>
  )
}

export function AgendaEventRow({ event, day, t, onEdit, onOpenNote, hasNote, onShare }) {
  const color = event.color ?? CLASS_COLORS[0]
  const body = (
    <>
      <EventTime range={dayTimeRange(event, day)} allDayLabel={t.eventAllDay} />
      <EventText event={event} />
    </>
  )
  const bodyClass = 'flex min-w-0 flex-1 gap-3 py-2.5 pl-4'
  return (
    <div className="flex items-stretch gap-1 rounded-2xl pr-1.5"
      style={{ backgroundColor: `color-mix(in oklab, ${color} 13%, var(--card))`, boxShadow: `inset 3px 0 0 ${color}` }}>
      {onEdit ? <button type="button" onClick={onEdit} className={bodyClass}>{body}</button> : <div className={bodyClass}>{body}</div>}
      {onOpenNote && (
        <button type="button" onClick={onOpenNote} title={hasNote ? t.calendarOpenNote : t.calendarCreateNote}
          className={cn(ICON_BUTTON, hasNote ? 'text-primary' : 'text-muted-foreground')}>
          <StickyNote className="h-4 w-4" />
        </button>
      )}
      {onShare && (
        <button type="button" onClick={onShare} title={t.collabShareEvent} className={cn(ICON_BUTTON, 'text-muted-foreground')}>
          <Share2 className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

function taskTime(task) {
  if (!task.startTime) return null
  return task.endTime ? `${task.startTime} – ${task.endTime}` : task.startTime
}

export function AgendaTaskRow({ task, cls, onEdit, onToggle }) {
  const facts = [cls?.name, taskTime(task)].filter(Boolean).join(' · ')
  const text = (
    <>
      <span className={cn('block break-words text-sm', task.done ? 'text-ink-subtle line-through decoration-1' : 'font-semibold')}>{task.title}</span>
      {facts && (
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {cls && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: cls.color }} />}
          {facts}
        </span>
      )}
    </>
  )
  return (
    <div className="flex items-center gap-3 rounded-2xl px-2 py-1.5 transition-colors hover:bg-secondary">
      {onToggle && <TaskCheckbox checked={Boolean(task.done)} label={task.title} onToggle={onToggle} />}
      {onEdit
        ? <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">{text}</button>
        : <div className="min-w-0 flex-1">{text}</div>}
    </div>
  )
}
