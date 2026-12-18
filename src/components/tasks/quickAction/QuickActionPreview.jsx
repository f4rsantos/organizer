import { CheckSquare, CalendarDays, Columns3, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

const CREATE_ICONS = { task: CheckSquare, event: CalendarDays, kanbanCard: Columns3 }

function rowLabel(row, t) {
  if (row.kind === 'task') return row.alsoCalendar ? t.quickActionPreviewTaskCalendar : t.quickActionPreviewTask
  if (row.kind === 'event') return t.quickActionPreviewEvent
  if (row.kind === 'kanbanCard') return row.column ? t.quickActionPreviewCard(row.column) : t.quickActionPreviewTask
  if (row.missing) return t.qaNoMatch(row.title)
  return row.title
}

function rowDetail(row) {
  const chips = row.kind === 'kanbanCard' ? row.chips.filter(chip => chip !== row.column) : row.chips
  const isCreate = row.kind in CREATE_ICONS
  return { title: isCreate ? row.title : '', chips }
}

export function QuickActionPreview({ rows, t }) {
  if (!rows.length) return null
  return (
    <div className="space-y-1 px-1 pb-1 pt-3">
      <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t.quickActionPreviewTitle}</p>
      <ul>
        {rows.map((row, index) => {
          const Icon = CREATE_ICONS[row.kind] ?? Sparkles
          const detail = rowDetail(row)
          return (
            <li key={`${row.kind}-${index}`}
              className="flex min-h-10 items-center gap-3 rounded-xl px-2 animate-in fade-in-0 slide-in-from-top-1 duration-(--dur-snappy) ease-(--spring-snappy)">
              <Icon className={cn('h-4 w-4 shrink-0', row.missing ? 'text-destructive' : 'text-muted-foreground')} />
              <span className={cn('shrink-0 text-sm first-letter:uppercase', row.missing && 'text-destructive')}>{rowLabel(row, t)}</span>
              <span className="ml-auto flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                {row.color && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: row.color }} />}
                {detail.title && <span className="truncate text-foreground">{detail.title}</span>}
                {detail.chips.length > 0 && <span className="shrink-0 truncate">{detail.chips.join(' · ')}</span>}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
