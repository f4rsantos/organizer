import { Check, Clock, Kanban, MoreHorizontal, Pencil, Share2, Trash2, TriangleAlert } from 'lucide-react'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { cn } from '@/lib/utils'

const BADGE_TONES = {
  danger: 'bg-danger-soft text-destructive',
  due: 'bg-due-soft text-foreground',
  neutral: 'bg-secondary text-muted-foreground',
}
const BADGE_ICONS = { danger: TriangleAlert, due: Clock }

export function TaskBadge({ tone = 'neutral', children }) {
  const Icon = BADGE_ICONS[tone]
  return (
    <span className={cn('inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-xs font-medium', BADGE_TONES[tone])}>
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  )
}

export function TaskCheckbox({ checked, label, onToggle }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label}
      onClick={e => { e.stopPropagation(); onToggle() }}
      className={cn(
        'relative grid h-6 w-6 shrink-0 place-items-center rounded-full border-[1.5px] transition-[background-color,border-color,transform] duration-(--dur-snappy) ease-(--spring-snappy) after:absolute after:-inset-2.5 active:scale-90',
        checked ? 'border-primary bg-primary text-primary-foreground' : 'border-line-strong text-transparent hover:border-primary',
      )}>
      <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
    </button>
  )
}

export function TaskMetaLine({ facts, assignee }) {
  if (!facts.length && !assignee) return null
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
      <span className="truncate">{facts.join(' · ')}</span>
      {assignee && (
        <span className="flex shrink-0 items-center gap-1">
          {facts.length > 0 && <span aria-hidden="true">·</span>}
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: assignee.color }} />
          {assignee.alias}
        </span>
      )}
    </span>
  )
}

export function TaskActionsMenu({ t, open, onOpenChange, alwaysVisible, onEdit, onAddToBoard, onShare, onDelete }) {
  return (
    <Menu open={open} onOpenChange={onOpenChange}>
      <MenuTrigger
        aria-label={t.moreActions}
        onClick={e => e.stopPropagation()}
        className={cn(
          '-my-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-[opacity,background-color] hover:bg-card hover:text-foreground data-popup-open:bg-card data-popup-open:opacity-100',
          alwaysVisible ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
        )}>
        <MoreHorizontal className="h-4 w-4" />
      </MenuTrigger>
      <MenuContent>
        <MenuItem icon={Pencil} onClick={onEdit}>{t.editTask}</MenuItem>
        {onAddToBoard && <MenuItem icon={Kanban} onClick={onAddToBoard}>{t.addToKanban}</MenuItem>}
        {onShare && <MenuItem icon={Share2} onClick={onShare}>{t.collabShareTask}</MenuItem>}
        <MenuSeparator />
        <MenuItem icon={Trash2} danger onClick={onDelete}>{t.delete}</MenuItem>
      </MenuContent>
    </Menu>
  )
}
