const NO_TIME = '99:99'

function isListed(task, today, keepIds) {
  if (!task?.dueDate || task.recurrence) return false
  if (task.done) return keepIds.has(task.id) && task.dueDate <= today
  return task.dueDate <= today
}

export function dueTodayTasks(tasks, today, keepIds = new Set()) {
  return (tasks ?? [])
    .filter(task => isListed(task, today, keepIds))
    .map(task => ({ task, overdue: task.dueDate < today }))
    .sort((a, b) => Number(b.overdue) - Number(a.overdue)
      || (a.task.startTime ?? NO_TIME).localeCompare(b.task.startTime ?? NO_TIME))
}
