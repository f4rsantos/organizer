import { format } from 'date-fns'
import { Flag, Plus } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { useWeatherForecast } from '@/hooks/useWeatherForecast'
import { sortDayAgenda } from '@/lib/calendar/dayAgenda'
import { noteKeyForEvent } from './calendarUtils'
import { AgendaEventRow, AgendaTaskRow } from './DayAgendaRows'
import { WeatherIcon } from './WeatherIcon'

const OVERLINE = 'text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground'

export function DayDetailDialog({ open, onOpenChange, day, holidays, tasks, events, classes, onAddEvent, onEditEvent, onEditTask, onShareEvent, canShare = false }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const showNotes = useStore(s => s.settings?.apps?.notes === true && s.settings?.notesCalendarLink === true)
  const notes = useStore(s => s.notes)
  const openNoteForEvent = useStore(s => s.openNoteForEvent)
  const toggleTask = useStore(s => s.toggleTask)
  const toggleRecurringOccurrence = useStore(s => s.toggleRecurringOccurrence)
  const forecast = useWeatherForecast()
  const weather = day ? forecast?.find(d => d.date === format(day, 'yyyy-MM-dd')) : null
  if (!day) return null

  const dateLabel = `${day.getDate()} ${t.months[day.getMonth()]}`

  const openNote = event => {
    const key = noteKeyForEvent(event, day)
    if (!key) return
    const time = event.startTime ? ` ${event.startTime}` : ''
    const isSeries = Boolean(event.isRecurringOccurrence || event.recurrence)
    const seriesId = event.templateId ?? event.id
    openNoteForEvent({
      key,
      title: `${event.title} - ${dateLabel} ${day.getFullYear()}${time}`,
      seriesKey: isSeries && seriesId ? `event:${seriesId}` : null,
      seriesName: event.title,
    })
    onOpenChange?.(false)
  }

  const hasNote = event => {
    const key = noteKeyForEvent(event, day)
    return Boolean(key && (notes ?? []).some(n => n.linkedEventKey === key))
  }

  const toggle = task => (task.isRecurringOccurrence
    ? toggleRecurringOccurrence(task.templateId, task.occurrenceDate)
    : toggleTask(task.id))

  const isEmpty = !holidays.length && !events.length && !tasks.length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <p className={OVERLINE}>{t.weekdays[(day.getDay() + 6) % 7]}</p>
          <DialogTitle className="flex items-center gap-2 text-xl capitalize">
            {dateLabel}
            {weather && <WeatherIcon code={weather.code} className="h-5 w-5 shrink-0 text-muted-foreground" />}
          </DialogTitle>
        </DialogHeader>
        <div className="-m-1 grid max-h-[55vh] content-start gap-1.5 overflow-y-auto p-1">
          {holidays.map(holiday => (
            <p key={holiday.id} className="flex items-center gap-2 rounded-2xl bg-due-soft px-4 py-2.5 text-sm font-medium">
              <Flag className="h-4 w-4 shrink-0 text-due" />{holiday.name}
            </p>
          ))}
          {sortDayAgenda(events, day).map(event => {
            const editable = !event._remote
            const shareable = editable && canShare && onShareEvent && !event.sharedMeta && !event.sharedRef
            return (
              <AgendaEventRow key={event.id} event={event} day={day} t={t}
                onEdit={editable ? () => onEditEvent(event) : null}
                onOpenNote={editable && showNotes ? () => openNote(event) : null}
                hasNote={hasNote(event)}
                onShare={shareable ? () => onShareEvent(event) : null} />
            )
          })}
          {tasks.length > 0 && <h3 className={`${OVERLINE} mt-3`}>{t.dayDueTitle}</h3>}
          {tasks.map(task => {
            const editable = !task._remote && !task.sharedMeta?.remote
            return (
              <AgendaTaskRow key={task.id} task={task} cls={classes.find(c => c.id === task.classId)}
                onEdit={onEditTask && !task._remote ? () => onEditTask(task) : null}
                onToggle={editable ? () => toggle(task) : null} />
            )
          })}
          {isEmpty && <p className="py-2 text-sm text-muted-foreground">{t.calendarDayEmpty}</p>}
        </div>
        <Button variant="outline" className="justify-self-start self-start" onClick={onAddEvent}>
          <Plus /> {t.addEvent}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
