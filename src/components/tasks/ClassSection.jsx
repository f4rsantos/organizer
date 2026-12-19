import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { SvgProgressWheel } from '@/components/common/SvgProgressWheel'
import { Collapse } from '@/components/ui/collapse'
import { TaskItem } from './TaskItem'
import { splitCompletedTasks } from '@/lib/taskUtils'
import { useTeamUserId } from '@/hooks/useTeamIdentity'
import { cn } from '@/lib/utils'

export function ClassSection({ cls, tasks, ratio }) {
  const teamUserId = useTeamUserId()
  const hideCompleted = useStore(s => s.settings?.hideCompletedTasks ?? false)
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const { pending, completed } = splitCompletedTasks(tasks, teamUserId)
  const done = completed.length
  const visible = hideCompleted ? pending : tasks
  const [open, setOpen] = useState(() => {
    if (tasks.length === 0) return false
    return done < tasks.length
  })
  const [completedOpen, setCompletedOpen] = useState(false)

  return (
    <section className="relative overflow-hidden rounded-3xl bg-card">
      <span aria-hidden="true" style={{ backgroundColor: cls.color }}
        className={cn('absolute inset-y-0 left-0 w-[3px] transition-[scale,opacity] duration-(--dur-liquid) ease-(--spring-liquid) motion-reduce:transition-none',
          open ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0')} />
      <button onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left">
        <div className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: cls.color }} />
        <span className="flex-1 truncate text-sm font-semibold">{cls.name}</span>
        <span className="text-xs tabular-nums text-muted-foreground">{done}/{tasks.length}</span>
        <SvgProgressWheel pct={ratio} size={28} strokeWidth={4} />
        <ChevronDown className={cn('h-4 w-4 text-ink-subtle transition-transform duration-(--dur-spring) ease-(--spring)', open && 'rotate-180')} />
      </button>
      <Collapse open={open} className="grid gap-0.5 px-2 pb-2">
          {visible.length === 0 && (!hideCompleted || done === 0)
            ? <p className="px-3 py-3 text-sm text-muted-foreground">{t.noTasks}</p>
            : visible.map(task => <TaskItem key={task.id} task={task} />)
          }
          {hideCompleted && done > 0 && (
            <div className="mt-1 border-t border-border pt-1">
              <button onClick={() => setCompletedOpen(o => !o)} aria-expanded={completedOpen}
                className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-secondary">
                <span className="flex-1 text-xs font-medium text-muted-foreground">{t.completedTasks(done)}</span>
                <ChevronDown className={cn('h-3.5 w-3.5 text-ink-subtle transition-transform duration-(--dur-spring) ease-(--spring)', completedOpen && 'rotate-180')} />
              </button>
              <Collapse open={completedOpen} className="grid gap-0.5">
                {completed.map(task => <TaskItem key={task.id} task={task} />)}
              </Collapse>
            </div>
          )}
      </Collapse>
    </section>
  )
}
