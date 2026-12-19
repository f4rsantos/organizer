import { useCollabActions } from '@/hooks/useCollabActions'
import { useMergedTasks } from '@/hooks/useMergedTasks'
import { useWeekContext } from '@/hooks/useWeekContext'
import { fireConfetti } from '@/lib/confetti'
import { formatDueDate } from '@/lib/dueDate'
import { quietTasks } from '@/lib/quietTasks'
import { toDateKey } from '@/lib/taskReminders'
import { useStore } from '@/store/useStore'

function dueLabel(task, today, t) {
  if (!task.dueDate) return null
  if (task.dueDate < today) return formatDueDate(task.dueDate)
  return task.startTime ?? t.todayDueToday
}

export function useQuietTasks(t) {
  const { semester, currentWeek } = useWeekContext()
  const tasks = useMergedTasks(semester?.id ?? null)
  const classes = useStore(s => s.classes)
  const toggleTask = useStore(s => s.toggleTask)
  const toggleRecurringOccurrence = useStore(s => s.toggleRecurringOccurrence)
  const { toggleSharedTask } = useCollabActions()
  const today = toDateKey(new Date())

  const complete = task => {
    if (task.sharedMeta?.remote) return toggleSharedTask({ teamId: task.sharedMeta.teamId, sharedTaskId: task.sharedMeta.sharedTaskId })
    if (task.isRecurringOccurrence) return toggleRecurringOccurrence(task.templateId, task.occurrenceDate)
    return toggleTask(task.id)
  }

  const next = quietTasks({ tasks, today, currentWeek })
  return next.map(task => {
    const cls = classes.find(item => item.id === task.classId)
    return {
      id: task.id,
      title: task.title,
      color: cls?.color ?? null,
      detail: [cls?.name, dueLabel(task, today, t)].filter(Boolean).join(' · '),
      overdue: Boolean(task.dueDate) && task.dueDate < today,
      complete: () => {
        if (next.length === 1) fireConfetti()
        complete(task)
      },
    }
  })
}
