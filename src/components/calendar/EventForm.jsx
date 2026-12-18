import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CalendarDays, CalendarRange, Clock, Mic, RefreshCw, Repeat, Share2, Trash2 } from 'lucide-react'
import { DateChip, PopoverChip, ToggleChip } from '@/components/tasks/TaskFormChips'
import { Segmented } from '@/components/common/Segmented'
import { formatDueDate } from '@/lib/dueDate'
import { ClassColorDot } from '@/components/settings/ClassColorDot'
import { ShareToTeamDialog } from '@/components/collab/ShareToTeamDialog'
import { useCollabActions } from '@/hooks/useCollabActions'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { parseTaskText } from '@/lib/parser/nlpParse'
import { useSpeechInput } from '@/hooks/useSpeechInput'
import { pushEventDeletion } from '@/apps/googleCalendar/useGoogleCalendarSync'
import { loadGoogleClientId } from '@/apps/googleCalendar/googleAuth'
import { isSubmitEnter } from '@/lib/enterToSubmit'
import { format } from 'date-fns'

const REPEAT_FREQS = ['daily', 'weekly', 'monthly']
const REPEAT_LABEL_KEYS = { daily: 'repeatFreqDaily', weekly: 'repeatFreqWeekly', monthly: 'repeatFreqMonthly' }

const EMPTY = { title: '', date: '', startDate: '', endDate: '', multiDay: false, color: '#6366f1', note: '', startTime: '', endTime: '', syncToGoogle: false, recurrence: null }

function formFromEvent(event) {
  if (!event) return EMPTY
  const multiDay = Boolean(event.startDate && event.endDate)
  return {
    title: event.title ?? '',
    date: event.date ?? event.startDate ?? '',
    startDate: event.startDate ?? '',
    endDate: event.endDate ?? '',
    multiDay,
    color: event.color ?? '#6366f1',
    note: event.note ?? '',
    startTime: event.startTime ?? '',
    endTime: event.endTime ?? '',
    syncToGoogle: Boolean(event.syncToGoogle),
    recurrence: event.recurrence ?? null,
  }
}

export function EventForm({ open, onOpenChange, event, semesterId, defaultDate, defaultStartTime, defaultEndTime, defaultEndDate }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const addEvent = useStore(s => s.addEvent)
  const updateEvent = useStore(s => s.updateEvent)
  const deleteEvent = useStore(s => s.deleteEvent)
  const { teams, shareEventToTeam, updateSharedEvent, deleteSharedEvent } = useCollabActions()
  const [shareOpen, setShareOpen] = useState(false)
  const [shareTeamId, setShareTeamId] = useState('')
  const sharedMeta = event?.sharedMeta ?? null
  const isSharedRemote = Boolean(sharedMeta?.remote)
  const isShared = isSharedRemote || Boolean(event?.sharedRef)
  const googleCalendarEnabled = useStore(s => s.settings?.apps?.googleCalendar === true) && Boolean(loadGoogleClientId())
  const initialForm = () => {
    if (event) return formFromEvent(event)
    const spansDays = Boolean(defaultEndDate)
    return {
      ...EMPTY,
      date: defaultDate ?? '',
      multiDay: spansDays,
      startDate: spansDays ? defaultDate ?? '' : '',
      endDate: spansDays ? defaultEndDate : '',
      startTime: defaultStartTime ?? '',
      endTime: defaultEndTime ?? '',
    }
  }
  const initialTouched = () => (event
    ? { date: true, startTime: Boolean(event.startTime), endTime: Boolean(event.endTime) }
    : { date: Boolean(defaultDate), startTime: Boolean(defaultStartTime), endTime: Boolean(defaultEndTime) })

  const [form, setForm] = useState(initialForm)
  const [touched, setTouched] = useState(initialTouched)
  const [rawTitle, setRawTitle] = useState(() => (event ? formFromEvent(event).title : ''))

  const set = patch => setForm(f => ({ ...f, ...patch }))

  const handleTitleChange = e => {
    const title = e.target.value
    setRawTitle(title)
    set({ title })
  }

  const parseTitle = rawValue => {
    if (!rawValue) return form
    const parsed = parseTaskText(rawValue, { now: new Date(), t, lang })
    const touchedNow = touched
    const next = { ...form, title: parsed.title || rawValue }
    if (!touchedNow.date && parsed.date) next.date = parsed.date
    if (!touchedNow.startTime && parsed.startTime) next.startTime = parsed.startTime
    if (!touchedNow.endTime && parsed.endTime) next.endTime = parsed.endTime

    if (!touchedNow.endTime && parsed.startTime && !parsed.endTime) {
      const baseDate = next.date || format(new Date(), 'yyyy-MM-dd')
      const d = new Date(`${baseDate}T${parsed.startTime}`)
      if (!isNaN(d.getTime())) {
        if (parsed.duration) {
          d.setMinutes(d.getMinutes() + parsed.duration)
        } else {
          d.setHours(d.getHours() + 1)
        }
        next.endTime = format(d, 'HH:mm')
      }
    }
    setForm(next)
    setRawTitle(next.title)
    return next
  }

  const handleTitleBlur = () => parseTitle(rawTitle)

  const applyTitle = title => {
    setRawTitle(title)
    set({ title })
    parseTitle(title)
  }

  const { isSupported: speechSupported, isListening, start: startListening, stop: stopListening } = useSpeechInput({
    lang,
    onResult: applyTitle,
  })

  const handleDateChange = e => {
    setTouched(x => ({ ...x, date: true }))
    set({ date: e.target.value })
  }

  const handleStartTimeChange = e => {
    setTouched(x => ({ ...x, startTime: true }))
    set({ startTime: e.target.value })
  }

  const handleEndTimeChange = e => {
    setTouched(x => ({ ...x, endTime: true }))
    set({ endTime: e.target.value })
  }

  const buildPayload = f => {
    const base = {
      title: f.title.trim(), color: f.color, note: f.note.trim(), allDay: true, semesterId: semesterId ?? null,
      syncToGoogle: googleCalendarEnabled && f.syncToGoogle,
    }
    if (f.multiDay) {
      const spanHasTime = Boolean(f.startTime)
      return {
        ...base,
        date: null,
        startDate: f.startDate,
        endDate: f.endDate || f.startDate,
        allDay: !spanHasTime,
        startTime: spanHasTime ? f.startTime : null,
        endTime: spanHasTime && f.endTime ? f.endTime : null,
        recurrence: null,
      }
    }
    const hasTime = Boolean(f.startTime)
    return {
      ...base,
      date: f.date,
      startDate: null,
      endDate: null,
      allDay: !hasTime,
      startTime: hasTime ? f.startTime : null,
      endTime: hasTime && f.endTime ? f.endTime : null,
      recurrence: f.recurrence,
    }
  }

  const handleRepeatToggle = () => {
    setForm(f => ({
      ...f,
      recurrence: f.recurrence ? null : { freq: 'weekly', interval: 1, until: null },
    }))
  }

  const handleRecurrenceChange = patch => {
    setForm(f => ({ ...f, recurrence: { ...f.recurrence, ...patch } }))
  }

  const [localInterval, setLocalInterval] = useState('')
  const [prevInterval, setPrevInterval] = useState(form.recurrence?.interval)
  if (form.recurrence && form.recurrence.interval !== prevInterval) {
    setLocalInterval(String(form.recurrence.interval))
    setPrevInterval(form.recurrence.interval)
  }

  const handleIntervalBlur = () => {
    let val = Number(localInterval)
    if (isNaN(val) || val < 1) val = 1
    handleRecurrenceChange({ interval: val })
    setLocalInterval(String(val))
  }

  const valid = rawTitle.trim() && (form.multiDay ? form.startDate : form.date)

  const submit = async () => {
    if (!valid) return
    const finalForm = rawTitle !== form.title ? parseTitle(rawTitle) : form
    const payload = buildPayload(finalForm)
    if (isSharedRemote) {
      await updateSharedEvent({ teamId: sharedMeta.teamId, sharedEventId: sharedMeta.sharedEventId, patch: payload })
    } else if (event) {
      updateEvent(event.id, payload)
    } else {
      addEvent(payload)
    }
    onOpenChange(false)
  }

  const remove = async () => {
    if (event) {
      if (isSharedRemote) {
        await deleteSharedEvent({ teamId: sharedMeta.teamId, sharedEventId: sharedMeta.sharedEventId })
        onOpenChange(false)
        return
      }
      if (event.googleEventId) void pushEventDeletion(event.googleEventId)
      deleteEvent(event.id)
    }
    onOpenChange(false)
  }

  const handleShare = async () => {
    if (!shareTeamId) return
    await shareEventToTeam({ event, teamId: shareTeamId })
    setShareOpen(false)
    setShareTeamId('')
    onOpenChange(false)
  }

  const openShare = async () => {
    if (!teams.length) return
    if (teams.length === 1) {
      await shareEventToTeam({ event, teamId: teams[0].teamId })
      onOpenChange(false)
      return
    }
    setShareOpen(true)
  }

  const timeDisplay = form.startTime ? [form.startTime, form.endTime].filter(Boolean).join(' – ') : t.eventAllDay
  const startLabel = form.multiDay ? t.eventStartTimeFirstDay : t.eventStartTime
  const endLabel = form.multiDay ? t.eventEndTimeLastDay : t.eventEndTime

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{event ? t.editEvent : t.newEvent}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4"
          onKeyDown={e => { if (valid && isSubmitEnter(e)) { e.preventDefault(); submit() } }}>
          <div className="flex items-center gap-2 border-b border-border transition-colors focus-within:border-primary">
            <input autoFocus value={rawTitle} onChange={handleTitleChange} onBlur={handleTitleBlur}
              placeholder={t.eventTitle} aria-label={t.eventTitle} data-own-focus=""
              className="min-w-0 flex-1 bg-transparent pt-2 pb-3 text-xl font-semibold tracking-tight outline-none placeholder:font-medium placeholder:text-ink-subtle md:text-[22px]" />
            {speechSupported && (
              <Button type="button" variant="ghost" size="icon"
                className={isListening ? 'text-primary' : 'text-muted-foreground'}
                aria-label={isListening ? t.voiceInputStopAria : t.voiceInputAria}
                onClick={() => (isListening ? stopListening() : startListening())}>
                <Mic className="h-4 w-4" />
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {form.multiDay ? (
              <>
                <DateChip icon={CalendarDays} value={form.startDate} display={formatDueDate(form.startDate)}
                  placeholder={t.eventDate} clearLabel={t.remove} onChange={e => set({ startDate: e.target.value })} />
                <DateChip icon={CalendarRange} value={form.endDate} display={formatDueDate(form.endDate)}
                  placeholder={t.eventRange} clearLabel={t.remove} onChange={e => set({ endDate: e.target.value })} />
              </>
            ) : (
              <DateChip icon={CalendarDays} value={form.date} display={formatDueDate(form.date)}
                placeholder={t.eventDate} clearLabel={t.remove} onChange={handleDateChange} />
            )}
            <PopoverChip icon={Clock} label={`${startLabel} · ${endLabel}`} display={timeDisplay}>
              <div className="grid gap-1.5">
                <Label>{startLabel}</Label>
                <Input type="time" value={form.startTime} onChange={handleStartTimeChange} />
              </div>
              <div className="grid gap-1.5">
                <Label>{endLabel}</Label>
                <Input type="time" value={form.endTime} min={form.multiDay ? undefined : form.startTime}
                  disabled={!form.startTime} onChange={handleEndTimeChange} />
              </div>
            </PopoverChip>
            <ToggleChip icon={CalendarRange} on={form.multiDay} onToggle={() => set({ multiDay: !form.multiDay })}>
              {t.eventMultiDay}
            </ToggleChip>
            {!form.multiDay && (
              <ToggleChip icon={Repeat} on={Boolean(form.recurrence)} onToggle={handleRepeatToggle}>
                {form.recurrence ? t[REPEAT_LABEL_KEYS[form.recurrence.freq]] : t.repeat}
              </ToggleChip>
            )}
            <div className="flex h-10 min-w-0 items-center gap-2 rounded-full border border-border pl-1.5 pr-3 text-sm font-medium">
              <ClassColorDot color={form.color} onChange={c => set({ color: c })} compact />
              <span className="truncate">{t.eventColor}</span>
            </div>
            {googleCalendarEnabled && (
              <ToggleChip icon={RefreshCw} on={form.syncToGoogle} label={t.eventSyncToGoogleDesc}
                onToggle={() => set({ syncToGoogle: !form.syncToGoogle })}>
                {t.eventSyncToGoogle}
              </ToggleChip>
            )}
          </div>

          {!form.multiDay && form.recurrence && (
            <div className="ml-1 grid gap-3 border-l-2 border-border pb-1 pl-4">
              <Segmented label={t.repeatFreqLabel} value={form.recurrence.freq}
                onChange={freq => handleRecurrenceChange({ freq })}
                options={REPEAT_FREQS.map(freq => ({ value: freq, label: t[REPEAT_LABEL_KEYS[freq]] }))} />
              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0 space-y-1.5">
                  <Label>{t.repeatEvery(form.recurrence.freq)}</Label>
                  <Input type="number" min="1" value={localInterval}
                    onChange={e => setLocalInterval(e.target.value)} onBlur={handleIntervalBlur} />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <Label>{t.repeatUntil}</Label>
                  <Input type="date" value={form.recurrence.until ?? ''}
                    onChange={e => handleRecurrenceChange({ until: e.target.value || null })} />
                </div>
              </div>
            </div>
          )}

          <textarea value={form.note} placeholder={t.eventNotePlaceholder} aria-label={t.eventNote} rows={2}
            onChange={e => set({ note: e.target.value })}
            className="min-h-16 w-full resize-none rounded-2xl bg-secondary/60 px-3.5 py-2.5 text-sm outline-none placeholder:text-ink-subtle focus-visible:shadow-[inset_0_0_0_1px_var(--line-strong)]"
            data-own-focus="" />
        </div>
        <DialogFooter className="gap-2">
          {event && (
            <Button variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive sm:mr-auto" onClick={remove}>
              <Trash2 className="h-4 w-4" /> {t.delete}
            </Button>
          )}
          {event && !isShared && teams.length > 0 && (
            <Button variant="ghost" className="gap-1.5" onClick={openShare}>
              <Share2 className="h-4 w-4" /> {t.collabShare}
            </Button>
          )}
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{t.cancel}</Button>
          <Button disabled={!valid} onClick={submit}>{t.save}</Button>
        </DialogFooter>
      </DialogContent>

      <ShareToTeamDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        title={t.collabShareEvent}
        teams={teams}
        value={shareTeamId}
        onValueChange={setShareTeamId}
        onConfirm={handleShare}
      />
    </Dialog>
  )
}
