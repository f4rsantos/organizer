import { Check } from 'lucide-react'
import { TaskBadge, TaskCheckbox } from '@/components/tasks/TaskRowParts'
import { currentPeriodKey, isCheckedIn, isRestDay } from '@/lib/habits'
import { cn } from '@/lib/utils'
import { TodaySection } from './TodayRow'

function DueTaskRow({ t, row, className, onToggle, onOpen }) {
  const { task, overdue } = row
  const facts = [className, task.startTime].filter(Boolean)
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-card px-3.5 py-3">
      <TaskCheckbox checked={Boolean(task.done)} label={task.title} onToggle={() => onToggle(task)} />
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <span className={cn('block truncate text-sm font-medium', task.done && 'text-muted-foreground line-through')}>{task.title}</span>
        {(facts.length > 0 || overdue) && (
          <span className="mt-0.5 flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
            {facts.length > 0 && <span className="truncate">{facts.join(', ')}</span>}
            {overdue && !task.done && <TaskBadge tone="danger">{t.taskOverduePill}</TaskBadge>}
          </span>
        )}
      </button>
    </li>
  )
}

export function DueTodaySection({ t, rows, classes, onToggle, onOpen }) {
  if (!rows.length) return null
  const classNameOf = id => classes.find(cls => cls.id === id)?.name
  return (
    <TodaySection title={t.todayDueTitle} count={rows.filter(row => !row.task.done).length}>
      <ul className="space-y-2">
        {rows.map(row => (
          <DueTaskRow key={row.task.id} t={t} row={row} className={classNameOf(row.task.classId)}
            onToggle={onToggle} onOpen={onOpen} />
        ))}
      </ul>
    </TodaySection>
  )
}

function HabitPill({ habit, done, onToggle }) {
  return (
    <button type="button" role="checkbox" aria-checked={done} onClick={onToggle}
      className="flex h-9 items-center gap-2 rounded-full pl-1.5 pr-3.5 text-sm shadow-[inset_0_0_0_1px_var(--border)] transition-colors hover:bg-card active:scale-[0.97]">
      <span className={cn('grid h-6 w-6 place-items-center rounded-full border-[1.5px] transition-[background-color,border-color] duration-(--dur-snappy) ease-(--spring-snappy)',
        done ? 'border-transparent text-white' : 'border-line-strong text-transparent')}
        style={done ? { backgroundColor: habit.color ?? 'var(--primary)' } : undefined}>
        <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
      </span>
      {habit.title}
    </button>
  )
}

export function HabitsStrip({ t, habits, now, onToggle }) {
  const today = habits.filter(habit => !isRestDay(habit, now) && currentPeriodKey(habit, now))
  if (!today.length) return null
  return (
    <TodaySection title={t.habits}>
      <div className="flex flex-wrap gap-2">
        {today.map(habit => (
          <HabitPill key={habit.id} habit={habit} done={isCheckedIn(habit, currentPeriodKey(habit, now))}
            onToggle={() => onToggle(habit)} />
        ))}
      </div>
    </TodaySection>
  )
}
