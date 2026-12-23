import { Fragment, useState } from 'react'
import { PageHeading } from '@/components/common/PageHeading'
import { ArrowDown, ArrowUp, Check, ListChecks, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Segmented } from '@/components/common/Segmented'
import { useWeekContext } from '@/hooks/useWeekContext'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'
import { shortDate } from '@/lib/dateLabels'
import { BEFORE_SEMESTER, groupRowsByWeek, lessonTableRows } from '@/lib/classes/lessonTable'
import { OTHER_LESSON_TYPE } from '@/lib/classes/classEvents'
import { LessonSheet } from './LessonSheet'
import { lessonTypeLabel, progressColor, studyTypeLabel } from './labels'
import { HeaderBell } from '@/components/notifications/ConnectedNotificationBell'

const DEFAULT_SORT = { key: 'date', dir: 'desc' }
const FIXED_COLUMNS = 6

function percent(pct) {
  return `${Math.round(pct * 100)}%`
}

function CompactSelect({ value, onChange, options, className, prefix }) {
  return (
    <Select value={value} onValueChange={onChange} items={options}>
      <SelectTrigger className={cn('h-8 w-auto max-w-full gap-2 whitespace-nowrap text-xs', className)}>
        {prefix && <span className="text-muted-foreground">{prefix}</span>}
        <SelectValue className="font-semibold" />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} sideOffset={4}>
        {options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

function ProgressLine({ pct, color, className, ...props }) {
  return (
    <span className={cn('block overflow-hidden rounded-full bg-secondary', className)} {...props}>
      <span className="block h-full rounded-full transition-[width] duration-(--dur-spring) ease-(--spring)"
        style={{ width: percent(pct), backgroundColor: color }} />
    </span>
  )
}

function StripTile({ active, onClick, dotColor, label, pct, lineColor }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={cn('grid min-w-36 shrink-0 gap-2 rounded-2xl px-3 pt-3 pb-2.5 text-left transition-colors',
        active ? 'bg-accent text-accent-foreground' : 'bg-card hover:bg-secondary')}>
      <span className="flex items-center gap-1.5 text-sm font-medium">
        {dotColor && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <span className="text-xs tabular-nums opacity-70">{percent(pct)}</span>
      </span>
      <ProgressLine pct={pct} color={lineColor} className="h-[3px]" />
    </button>
  )
}

function ClassProgressStrip({ t, summaries, activeId, onSelect }) {
  const done = summaries.reduce((sum, { progress }) => sum + progress.done, 0)
  const total = summaries.reduce((sum, { progress }) => sum + progress.total, 0)
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
      <StripTile active={activeId === 'all'} onClick={() => onSelect('all')} label={t.kanbanAllClasses}
        pct={total ? done / total : 0} lineColor="var(--primary)" />
      {summaries.map(({ cls, progress }) => {
        const active = activeId === cls.id
        return (
          <StripTile key={cls.id} active={active} onClick={() => onSelect(active ? 'all' : cls.id)}
            dotColor={cls.color} label={cls.name} pct={progress.pct} lineColor={progressColor(progress.pct, cls.color)} />
        )
      })}
    </div>
  )
}

function StepMark({ checked, label, onToggle }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={() => onToggle(!checked)}
      className={cn('mx-auto grid h-6 w-6 place-items-center rounded-full border-[1.5px] transition-[background-color,border-color,transform] duration-(--dur-snappy) ease-(--spring-snappy) active:scale-90',
        checked ? 'border-primary bg-primary text-primary-foreground' : 'border-line-strong text-transparent hover:border-primary')}>
      <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
    </button>
  )
}

function RowProgress({ progress, color, label }) {
  return (
    <ProgressLine pct={progress} color={progressColor(progress, color)} className="h-1.5 w-full min-w-12"
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} />
  )
}

function WeekRow({ label, span }) {
  return (
    <tr className="bg-secondary/50">
      <td colSpan={span} className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</td>
    </tr>
  )
}

function SortHeader({ label, sortKey, sort, onSort, className }) {
  const active = sort.key === sortKey
  const Arrow = sort.dir === 'asc' ? ArrowUp : ArrowDown
  const next = active && sort.dir === 'desc' ? 'asc' : 'desc'
  return (
    <th className={cn('px-3 py-2 text-left font-medium', className)}>
      <button type="button" onClick={() => onSort({ key: sortKey, dir: next })}
        className={cn('inline-flex items-center gap-1 hover:text-foreground', active && 'text-foreground')}>
        {label}
        {active && <Arrow className="h-3 w-3" />}
      </button>
    </th>
  )
}

function CellInput({ value, placeholder, onSave, className }) {
  return (
    <input defaultValue={value ?? ''} placeholder={placeholder}
      onBlur={e => { if (e.target.value.trim() !== (value ?? '')) onSave(e.target.value.trim()) }}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
      className={cn('w-full rounded-md bg-transparent px-1.5 py-1 outline-none transition-colors placeholder:text-muted-foreground/50 hover:bg-accent/40 focus:bg-accent/60', className)} />
  )
}

function DateCell({ t, session, onSave }) {
  if (!session.manual) return <span className="px-1.5 text-muted-foreground">{shortDate(t, session.date)}</span>
  return (
    <input type="date" value={session.date} aria-label={t.classesLessonDate}
      onChange={e => { if (e.target.value) onSave(e.target.value) }}
      className="w-[7.5rem] rounded-lg bg-transparent px-1.5 py-1 text-xs text-muted-foreground outline-none transition-colors hover:bg-secondary focus:bg-secondary" />
  )
}

function AddLessonMenu({ t, summaries, classId, onAdd }) {
  if (classId !== 'all') {
    return (
      <Button size="sm" variant="outline" onClick={() => onAdd(classId)}>
        <Plus />{t.classesAddLesson}
      </Button>
    )
  }
  const options = summaries.map(({ cls }) => ({ value: cls.id, label: cls.name }))
  return (
    <Select value={null} onValueChange={onAdd} items={options}>
      <SelectTrigger className="h-8 w-auto gap-2 whitespace-nowrap text-xs">
        <Plus className="h-3.5 w-3.5" />
        <SelectValue placeholder={t.classesAddLesson} />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} sideOffset={4}>
        {options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

function typeOptions(t, lessonTypes, current) {
  const known = lessonTypes.some(entry => entry.id === current)
  const entries = known ? lessonTypes : [...lessonTypes, { id: current }]
  return entries.map(({ id }) => ({ value: id, label: lessonTypeLabel(t, id, lessonTypes) }))
}

function LessonTableRow({ t, row, studySteps, lessonTypes, onPatch, onOpen }) {
  const { cls, session, progress } = row
  return (
    <tr className="group border-t border-border/70 transition-colors hover:bg-secondary/60">
      <td className="px-2 py-1.5">
        <CellInput key={`${session.key}:n:${session.number ?? ''}`} value={session.number} placeholder="—"
          onSave={number => onPatch({ number })} className="w-10 tabular-nums" />
      </td>
      <td className="whitespace-nowrap px-2 py-1.5 tabular-nums">
        <DateCell t={t} session={session} onSave={date => onPatch({ date })} />
      </td>
      <td className="max-w-[8rem] px-2 py-1.5">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: cls.color }} />
          <span className="truncate">{cls.name}</span>
        </span>
      </td>
      <td className="px-2 py-1.5">
        <CompactSelect value={session.type} onChange={type => onPatch({ type })}
          options={typeOptions(t, lessonTypes, session.type)} className="border-transparent bg-transparent shadow-none hover:bg-secondary" />
      </td>
      <td className="px-2 py-1.5">
        <span className="flex items-center gap-1">
          <CellInput key={`${session.key}:${session.theme}`} value={session.theme} placeholder={t.classesThemePlaceholder}
            onSave={theme => onPatch({ theme })} className="min-w-[6.5rem]" />
          <Button variant="ghost" size="icon" onClick={onOpen} title={t.classesLessonDetails} aria-label={t.classesLessonDetails}
            className="h-7 w-7 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 touch:opacity-100">
            <ListChecks className="h-3.5 w-3.5" />
          </Button>
        </span>
      </td>
      {studySteps.map(step => (
        <td key={step.id} className="px-1.5 py-1.5 text-center">
          <StepMark checked={Boolean(session.studied?.[step.id])} label={studyTypeLabel(t, step)}
            onToggle={done => onPatch({ studied: { ...session.studied, [step.id]: done } })} />
        </td>
      ))}
      <td className="w-24 px-3 py-1.5">
        <RowProgress progress={progress} color={cls.color} label={t.classesColProgress} />
      </td>
    </tr>
  )
}

function useTableFilters() {
  const [classId, setClassId] = useState('all')
  const [type, setType] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState(DEFAULT_SORT)
  return { classId, setClassId, type, setType, status, setStatus, sort, setSort }
}

export function ClassesTable({ t, summaries, studySteps, lessonTypes, today }) {
  const patchLessonSession = useStore(s => s.patchLessonSession)
  const addManualLesson = useStore(s => s.addManualLesson)
  const filters = useTableFilters()
  const weekCtx = useWeekContext()
  const [open, setOpen] = useState(null)
  const rows = lessonTableRows(summaries, studySteps, filters)
  const openRow = open && summaries.find(s => s.cls.id === open.classId)?.sessions.find(s => s.key === open.key)

  const filterTypes = [{ value: 'all', label: t.classesTypeAll }, ...lessonTypes.map(({ id }) => ({ value: id, label: lessonTypeLabel(t, id, lessonTypes) }))]
  const statusOptions = [
    { value: 'all', label: t.classesTypeAll },
    { value: 'pending', label: t.classesStatusPending },
    { value: 'done', label: t.classesStatusDone },
  ]
  const headerProps = { sort: filters.sort, onSort: filters.setSort }
  const groups = filters.sort.key === 'date'
    ? groupRowsByWeek(rows, weekCtx.dateToWeek)
    : [{ week: null, rows }]
  const columnCount = FIXED_COLUMNS + studySteps.length
  const weekHeading = week => {
    if (week === BEFORE_SEMESTER) return t.classesBeforeSemester
    const range = weekCtx.weekDateRange(week)
    return range ? `${t.weekLabel(week)} · ${range.start} – ${range.end}` : t.weekLabel(week)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <PageHeading title={t.classesPanel} />
        <HeaderBell />
      </div>
      <ClassProgressStrip t={t} summaries={summaries.filter(s => s.sessions.length > 0)} activeId={filters.classId} onSelect={filters.setClassId} />
      <div className="flex flex-wrap items-center gap-2">
        <CompactSelect value={filters.type} onChange={filters.setType} options={filterTypes}
          prefix={t.classesColType} className="h-9 rounded-full px-3 text-sm ring-1 ring-inset ring-border" />
        <Segmented label={t.classesColProgress} options={statusOptions} value={filters.status} onChange={filters.setStatus} />
        <span className="ml-auto">
          <AddLessonMenu t={t} summaries={summaries} classId={filters.classId}
            onAdd={classId => addManualLesson(classId, { date: today, type: filters.type === 'all' ? OTHER_LESSON_TYPE : filters.type })} />
        </span>
      </div>
      <div className="overflow-x-auto rounded-3xl bg-card">
        <table className="w-full text-sm">
          <thead className="bg-card text-xs text-muted-foreground">
            <tr>
              <SortHeader label={t.classesColNumber} sortKey="number" {...headerProps} />
              <SortHeader label={t.classesColDate} sortKey="date" {...headerProps} />
              <SortHeader label={t.classesColClass} sortKey="class" {...headerProps} />
              <SortHeader label={t.classesColType} sortKey="type" {...headerProps} />
              <th className="px-3 py-2 text-left font-medium">{t.classesColTheme}</th>
              {studySteps.map(step => (
                <th key={step.id} className="max-w-[4.25rem] px-1.5 py-2 text-center font-medium">
                  <span className="block truncate" title={studyTypeLabel(t, step)}>{studyTypeLabel(t, step)}</span>
                </th>
              ))}
              <SortHeader label={t.classesColProgress} sortKey="progress" {...headerProps} />
            </tr>
          </thead>
          <tbody>
            {groups.map(group => (
              <Fragment key={`${group.week}:${group.rows[0].session.key}`}>
                {group.week !== null && <WeekRow label={weekHeading(group.week)} span={columnCount} />}
                {group.rows.map(row => (
                  <LessonTableRow key={`${row.cls.id}:${row.session.key}`} t={t} row={row}
                    studySteps={studySteps} lessonTypes={lessonTypes}
                    onOpen={() => setOpen({ classId: row.cls.id, key: row.session.key })}
                    onPatch={patch => patchLessonSession(row.cls.id, row.session.key, patch)} />
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="py-10 text-center text-sm text-muted-foreground">{t.classesNoMatches}</p>}
      </div>
      {openRow && (
        <LessonSheet notesOnly t={t} classId={open.classId} session={openRow} studyTypes={studySteps} lessonTypes={lessonTypes}
          onClose={() => setOpen(null)} />
      )}
    </div>
  )
}
