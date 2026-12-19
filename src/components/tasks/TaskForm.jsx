import { useMemo, useState } from 'react'
import { differenceInCalendarWeeks, parseISO } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { BookOpen, CalendarDays, Clock, Flag, Layers, Mic, Repeat, Users } from 'lucide-react'
import { DateChip, PopoverChip, SelectChip, ToggleChip } from './TaskFormChips'
import { Segmented } from '@/components/common/Segmented'
import { formatDueDate } from '@/lib/dueDate'
import { cn } from '@/lib/utils'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { weekDateRange } from '@/lib/semesterUtils'
import { parseTaskText } from '@/lib/parser/nlpParse'
import { useSpeechInput } from '@/hooks/useSpeechInput'
import { getMemberList, getMemberDisplayName } from '@/lib/collab/teamColors'
import { useTeamUserId } from '@/hooks/useTeamIdentity'

const REPEAT_FREQS = ['daily', 'weekly', 'monthly']

function NestedOptions({ className, children }) {
  return <div className={cn('ml-1 border-l-2 border-border pb-1 pl-4', className)}>{children}</div>
}

function dateToWeek(dateStr, semesterStartDate) {
  if (!dateStr || !semesterStartDate) return null
  const week = differenceInCalendarWeeks(parseISO(dateStr), parseISO(semesterStartDate), { weekStartsOn: 1 }) + 1
  return week
}

export function TaskForm({
  semesterId,
  classes,
  weekCount,
  defaultWeek,
  startDate,
  rangeFor = null,
  dateToWeekFn = null,
  onDone,
  initialData = null,
  onSubmitTask,
  submitLabel,
  defaultEisenhower = null,
}) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const taskDefaultToCalendar = useStore(s => s.settings?.taskDefaultToCalendar ?? false)
  const taskTimesEnabled = useStore(s => s.settings?.taskTimes ?? false)
  const [form, setForm] = useState({
    title: initialData?.title ?? '',
    classId: initialData?.classId ?? null,
    priority: initialData?.priority ?? null,
    dueDate: initialData?.dueDate ?? '',
    startTime: initialData?.startTime ?? '',
    endTime: initialData?.endTime ?? '',
    weekStart: initialData?.weekStart ?? (defaultWeek ?? 1),
    weekEnd: initialData?.weekEnd ?? (defaultWeek ?? 1),
    views: {
      list: initialData?.views?.list ?? true,
      kanban: initialData?.views?.kanban ?? false,
      calendar: initialData?.views?.calendar ?? taskDefaultToCalendar,
    },
    recurrence: initialData?.recurrence ?? null,
    assigneeUserId: initialData?.assigneeUserId ?? null,
  })
  const runtimeTeams = useStore(s => s.collabRuntime?.teams ?? {})
  const teamUserId = useTeamUserId()
  const userId = teamUserId(form.sharedRef?.teamId ?? form.sharedMeta?.teamId ?? null)
  const sharedTeamId = initialData?.sharedMeta?.teamId ?? initialData?.sharedRef?.teamId ?? null
  const teamMembers = useMemo(() => {
    if (!sharedTeamId) return []
    const team = runtimeTeams[sharedTeamId]
    return getMemberList(team)
  }, [sharedTeamId, runtimeTeams])
  const [weeksManuallySet, setWeeksManuallySet] = useState(false)
  const [touched, setTouched] = useState({ classId: Boolean(initialData?.classId), dueDate: Boolean(initialData?.dueDate) })
  const addTask = useStore(s => s.addTask)

  const resolveWeek = dueDate => (dateToWeekFn ? dateToWeekFn(dueDate) : dateToWeek(dueDate, startDate))

  const [rawTitle, setRawTitle] = useState(initialData?.title ?? '')

  const handleTitleChange = e => {
    const title = e.target.value
    setRawTitle(title)
    setForm(f => ({ ...f, title }))
  }

  const parseTitle = rawValue => {
    if (!rawValue) return form
    const parsed = parseTaskText(rawValue, { classes, t, lang })
    const next = { ...form, title: rawValue }
    if (!touched.classId && parsed.classId) next.classId = parsed.classId
    if (parsed.recurrence && !form.recurrence) next.recurrence = parsed.recurrence
    if (parsed.duration && !form.duration) next.duration = parsed.duration
    if (!touched.dueDate && parsed.date) {
      next.dueDate = parsed.date
      if (!weeksManuallySet) {
        const w = resolveWeek(parsed.date)
        if (w != null && w >= 1 && w <= weekCount) { next.weekStart = w; next.weekEnd = w }
      }
    }
    setForm(next)
    return next
  }

  const handleTitleBlur = () => parseTitle(rawTitle)

  const handleDueDateChange = e => {
    const dueDate = e.target.value
    setForm(f => {
      if (!weeksManuallySet && dueDate) {
        const w = resolveWeek(dueDate)
        if (w != null && w >= 1 && w <= weekCount)
          return { ...f, dueDate, weekStart: w, weekEnd: w }
      }
      return { ...f, dueDate }
    })
  }

  const rangeLabel = w => (rangeFor ? rangeFor(w) : (startDate ? weekDateRange(startDate, w) : null))

  const handleWeekStart = v => {
    setWeeksManuallySet(true)
    setForm(f => ({ ...f, weekStart: Number(v), weekEnd: Math.max(Number(v), f.weekEnd) }))
  }

  const handleWeekEnd = v => {
    setWeeksManuallySet(true)
    setForm(f => ({ ...f, weekEnd: Number(v) }))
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

  const applyTitle = title => {
    setRawTitle(title)
    setForm(f => ({ ...f, title }))
    parseTitle(title)
  }

  const { isSupported: speechSupported, isListening, start: startListening, stop: stopListening } = useSpeechInput({
    lang,
    onResult: applyTitle,
  })

  const handleSubmit = e => {
    e.preventDefault()
    if (!rawTitle.trim()) return
    const finalForm = rawTitle !== form.title ? parseTitle(rawTitle) : form
    const payload = {
      semesterId,
      ...finalForm,
      dueDate: finalForm.dueDate || null,
      startTime: taskTimesEnabled ? (finalForm.startTime || null) : (initialData?.startTime ?? null),
      endTime: taskTimesEnabled ? (finalForm.startTime && finalForm.endTime ? finalForm.endTime : null) : (initialData?.endTime ?? null),
    }
    if (defaultEisenhower && !initialData) payload.eisenhower = defaultEisenhower
    if (onSubmitTask) onSubmitTask(payload)
    else addTask(payload)
    onDone?.()
  }

  const repeatLabels = { daily: t.repeatFreqDaily, weekly: t.repeatFreqWeekly, monthly: t.repeatFreqMonthly }
  const weeks = Array.from({ length: weekCount }, (_, i) => i + 1)
  const selectedClass = classes.find(c => c.id === form.classId) ?? null
  const assignee = teamMembers.find(m => m.userId === form.assigneeUserId) ?? null
  const priorityLabels = { high: t.high, medium: t.medium, low: t.low }
  const weekDisplay = form.weekStart === form.weekEnd ? t.weekLabel(form.weekStart) : `W${form.weekStart}–${form.weekEnd}`
  const showTimes = taskTimesEnabled && form.views.calendar && form.dueDate
  const calendarDisplay = form.views.calendar && form.startTime
    ? [form.startTime, form.endTime].filter(Boolean).join(' – ')
    : t.calendar
  const weekOption = w => {
    const r = rangeLabel(w)
    return <SelectItem key={w} value={String(w)}>{r ? `W${w} · ${r.start}–${r.end}` : `W${w}`}</SelectItem>
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="flex items-center gap-2 border-b border-border transition-colors focus-within:border-primary">
        <input placeholder={t.whatNeedsDone} value={rawTitle} onChange={handleTitleChange} onBlur={handleTitleBlur} autoFocus
          aria-label={t.task} data-own-focus=""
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

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <SelectChip icon={BookOpen} dot={selectedClass?.color} isSet={Boolean(selectedClass)} label={t.class}
          value={form.classId ?? '__other__'}
          display={selectedClass?.name ?? t.class}
          onValueChange={v => { setTouched(x => ({ ...x, classId: true })); setForm(f => ({ ...f, classId: v === '__other__' ? null : v })) }}>
          <SelectItem value="__other__">{t.other}</SelectItem>
          {classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
        </SelectChip>

        <DateChip icon={CalendarDays} value={form.dueDate} display={formatDueDate(form.dueDate)} placeholder={t.dueDate}
          clearLabel={t.remove}
          onChange={e => { setTouched(x => ({ ...x, dueDate: true })); handleDueDateChange(e) }} />

        <SelectChip icon={Flag} isSet={Boolean(form.priority)} label={t.priority}
          value={form.priority ?? '__none__'}
          display={priorityLabels[form.priority] ?? t.priority}
          onValueChange={v => setForm(f => ({ ...f, priority: v === '__none__' ? null : v }))}>
          <SelectItem value="__none__">{t.none}</SelectItem>
          <SelectItem value="high">{t.high}</SelectItem>
          <SelectItem value="medium">{t.medium}</SelectItem>
          <SelectItem value="low">{t.low}</SelectItem>
        </SelectChip>

        <PopoverChip icon={Layers} label={`${t.fromWeek} · ${t.toWeek}`} display={weekDisplay}>
          <div className="grid gap-1.5">
            <Label>{t.fromWeek}</Label>
            <Select value={String(form.weekStart)} onValueChange={handleWeekStart}>
              <SelectTrigger className="w-full"><span>W{form.weekStart}</span></SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>{weeks.map(weekOption)}</SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>{t.toWeek}</Label>
            <Select value={String(form.weekEnd)} onValueChange={handleWeekEnd}>
              <SelectTrigger className="w-full"><span>W{form.weekEnd}</span></SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>{weeks.filter(w => w >= form.weekStart).map(weekOption)}</SelectContent>
            </Select>
          </div>
        </PopoverChip>

        {teamMembers.length > 0 && (
          <SelectChip icon={Users} dot={assignee?.color} isSet={Boolean(assignee)} label={t.collabAssignee}
            value={form.assigneeUserId ?? '__none__'}
            display={assignee ? getMemberDisplayName(assignee, userId, t) : t.collabUnassigned}
            onValueChange={v => setForm(f => ({ ...f, assigneeUserId: v === '__none__' ? null : v }))}>
            <SelectItem value="__none__">{t.collabUnassigned}</SelectItem>
            {teamMembers.map(m => (
              <SelectItem key={m.userId} value={m.userId}>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: m.color }} />
                  {getMemberDisplayName(m, userId, t)}
                </span>
              </SelectItem>
            ))}
          </SelectChip>
        )}

        <ToggleChip icon={Clock} on={form.views.calendar}
          onToggle={() => setForm(f => ({ ...f, views: { ...f.views, calendar: !f.views.calendar } }))}>
          {calendarDisplay || t.showOnCalendar}
        </ToggleChip>

        <ToggleChip icon={Repeat} on={Boolean(form.recurrence)} onToggle={handleRepeatToggle}>
          {form.recurrence ? repeatLabels[form.recurrence.freq] : t.repeat}
        </ToggleChip>
      </div>

      {showTimes && (
        <NestedOptions className="grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-1.5">
            <Label>{t.eventStartTime}</Label>
            <Input type="time" value={form.startTime}
              onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label>{t.eventEndTime}</Label>
            <Input type="time" value={form.endTime} disabled={!form.startTime}
              onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} />
          </div>
        </NestedOptions>
      )}

      {form.recurrence && (
        <NestedOptions className="grid gap-3">
          <Segmented label={t.repeatFreqLabel} value={form.recurrence.freq}
            onChange={freq => handleRecurrenceChange({ freq })}
            options={REPEAT_FREQS.map(freq => ({ value: freq, label: repeatLabels[freq] }))} />
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 space-y-1.5">
              <Label>{t.repeatEvery(form.recurrence.freq)}</Label>
              <Input type="number" min="1" value={localInterval}
                onChange={e => setLocalInterval(e.target.value)}
                onBlur={handleIntervalBlur} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label>{t.repeatUntil}</Label>
              <Input type="date" value={form.recurrence.until ?? ''}
                onChange={e => handleRecurrenceChange({ until: e.target.value || null })} />
            </div>
          </div>
        </NestedOptions>
      )}

      <div className="flex justify-end gap-2 pt-1">
        {onDone && <Button type="button" variant="ghost" onClick={onDone}>{t.cancel}</Button>}
        <Button type="submit">{submitLabel ?? t.addTaskBtn}</Button>
      </div>
    </form>
  )
}
