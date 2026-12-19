import { useEffect, useState } from 'react'
import { addDays } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useWeekContext } from '@/hooks/useWeekContext'
import { isSweepDue, moveToDay, sweepTasks } from '@/lib/daySweep'
import { readJson, writeJson } from '@/lib/safeStorage'
import { useStrings } from '@/lib/strings'
import { toDateKey } from '@/lib/taskReminders'
import { undoToasts } from '@/lib/undoToast'
import { useStore } from '@/store/useStore'

const LAST_SWEEP_KEY = 'organizer:lastDaySweep'
const CHECK_EVERY_MS = 60_000

function useSweepPrompt() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const check = () => {
      const state = useStore.getState()
      const now = new Date()
      if (!isSweepDue({ settings: state.settings, now, lastDay: readJson(LAST_SWEEP_KEY, null) })) return
      if (sweepTasks(state.tasks, toDateKey(now)).length === 0) return
      writeJson(LAST_SWEEP_KEY, toDateKey(now))
      setOpen(true)
    }
    check()
    const id = setInterval(check, CHECK_EVERY_MS)
    return () => clearInterval(id)
  }, [])
  return [open, setOpen]
}

export function DaySweepHost() {
  const t = useStrings(useStore(s => s.lang ?? 'en'))
  const tasks = useStore(s => s.tasks)
  const classes = useStore(s => s.classes)
  const updateTask = useStore(s => s.updateTask)
  const deleteTask = useStore(s => s.deleteTask)
  const restoreTask = useStore(s => s.restoreTask)
  const { dateToWeek } = useWeekContext()
  const [open, setOpen] = useSweepPrompt()
  const today = new Date()
  const left = open ? sweepTasks(tasks, toDateKey(today)) : []
  if (open && left.length === 0) setOpen(false)

  const carry = task => updateTask(task.id, moveToDay(task, toDateKey(addDays(today, 1)), dateToWeek))
  const letGo = task => {
    const index = tasks.findIndex(item => item.id === task.id)
    deleteTask(task.id)
    undoToasts.show({ message: t.taskDeleted, undo: () => restoreTask(task, index) })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.sweepTitle}</DialogTitle>
          <DialogDescription>{t.sweepIntro}</DialogDescription>
        </DialogHeader>
        <ul className="grid gap-1">
          {left.map(task => (
            <li key={task.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-secondary px-4 py-2.5">
              <span className="min-w-0 flex-1 basis-32">
                <span className="block truncate text-sm font-semibold">{task.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{classes.find(cls => cls.id === task.classId)?.name}</span>
              </span>
              <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => letGo(task)}>{t.sweepLetGo}</Button>
              <Button size="sm" variant="outline" onClick={() => carry(task)}>{t.sweepTomorrow}</Button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>{t.sweepNotNow}</Button>
          <Button onClick={() => left.forEach(carry)}>{t.sweepAllTomorrow}</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
