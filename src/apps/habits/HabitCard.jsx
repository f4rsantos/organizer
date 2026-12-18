import { format } from 'date-fns'
import { BarChart3, Check, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { cn } from '@/lib/utils'

const DAILY_CADENCES = new Set([1, 'custom'])

function stripLabel(day, index, habit, t) {
  if (DAILY_CADENCES.has(habit.cadenceDays ?? 1)) return t.weekdaysShort[index]?.[0] ?? ''
  return format(day.start, 'd MMM')
}

function StripDay({ day, label, color, onToggle, t }) {
  const interactive = day.current && !day.rest
  const faded = day.future || day.before
  return (
    <div className="grid justify-items-center gap-1">
      <span className={cn('text-[11px] font-medium', day.current ? 'text-foreground' : 'text-muted-foreground')}>{label}</span>
      <button type="button" disabled={!interactive} onClick={onToggle}
        aria-label={day.done ? t.habitUndoToday : t.habitClickPrompt} aria-pressed={day.done}
        style={day.done ? { backgroundColor: color, borderColor: color } : undefined}
        className={cn('grid h-8 w-8 place-items-center rounded-full border-[1.5px] transition-[background-color,border-color,transform] duration-(--dur-snappy) ease-(--spring-snappy)',
          day.done ? 'text-primary-foreground' : 'border-line-strong text-transparent',
          interactive && 'active:scale-90 hover:border-primary',
          interactive && !day.done && 'border-primary/60',
          day.rest && 'border-dashed opacity-40',
          faded && !day.done && 'opacity-35')}>
        <Check className="h-4 w-4" strokeWidth={2.75} />
      </button>
    </div>
  )
}

function HabitMenu({ t, onHistory, onEdit, onDelete }) {
  return (
    <Menu>
      <MenuTrigger aria-label={t.moreActions}
        className="-my-1 grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-popup-open:bg-secondary">
        <MoreHorizontal className="h-4 w-4" />
      </MenuTrigger>
      <MenuContent>
        <MenuItem icon={BarChart3} onClick={onHistory}>{t.habitSeeProgress}</MenuItem>
        <MenuItem icon={Pencil} onClick={onEdit}>{t.habitEdit}</MenuItem>
        <MenuSeparator />
        <MenuItem icon={Trash2} danger onClick={onDelete}>{t.habitDelete}</MenuItem>
      </MenuContent>
    </Menu>
  )
}

export function HabitCard({ habit, strip, streak, message, selected, t, onToggle, onHistory, onEdit, onDelete }) {
  const color = habit.color ?? 'var(--primary)'
  return (
    <article className={cn('grid gap-3 rounded-3xl bg-card p-4 transition-[box-shadow]', selected && 'md:ring-2 md:ring-inset md:ring-primary/40')}>
      <header className="flex items-center gap-2">
        <button type="button" onClick={onHistory} className="min-w-0 flex-1 truncate text-left text-sm font-semibold">
          {habit.title}
        </button>
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{t.habitStreakCaption(streak)}</span>
        <HabitMenu t={t} onHistory={onHistory} onEdit={onEdit} onDelete={onDelete} />
      </header>
      <div className="grid grid-cols-7 gap-1">
        {strip.map((day, index) => (
          <StripDay key={day.key} day={day} label={stripLabel(day, index, habit, t)} color={color} t={t} onToggle={onToggle} />
        ))}
      </div>
      {message && <p className="text-sm font-medium">{message}</p>}
    </article>
  )
}
