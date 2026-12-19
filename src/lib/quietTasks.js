import { parseISO } from 'date-fns'
import { expandTasksForRange } from './recurrence'
import { isTaskInWeek } from './semesterUtils'

const VISIBLE_TASKS = 3
const NO_TIME = '99:99'

function byDue(a, b) {
  return a.dueDate.localeCompare(b.dueDate) || (a.startTime ?? NO_TIME).localeCompare(b.startTime ?? NO_TIME)
}

export function quietTasks({ tasks, today, currentWeek }) {
  const day = parseISO(today)
  const open = tasks.filter(task => task.recurrence || !task.done)
  const dated = expandTasksForRange(open.filter(task => task.dueDate), day, day)
    .filter(task => !task.done && !task.skipped && task.dueDate <= today)
    .sort(byDue)
  const undated = open.filter(task => !task.dueDate && !task.recurrence && isTaskInWeek(task, currentWeek))
  return [...dated, ...undated].slice(0, VISIBLE_TASKS)
}
