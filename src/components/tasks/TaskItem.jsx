import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Kanban, Menu, Pencil, Share2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ShareToTeamDialog } from '@/components/collab/ShareToTeamDialog'
import { useStore } from '@/store/useStore'
import { cn, sortByOrder } from '@/lib/utils'
import { useStrings } from '@/lib/strings'
import { computeWeekCount } from '@/lib/semesterUtils'
import { TaskForm } from './TaskForm'
import { useCollabActions } from '@/hooks/useCollabActions'
import { useMergedKanbanBoard } from '@/hooks/useMergedKanbanBoard'
import { useWeekContext } from '@/hooks/useWeekContext'
import { useCompactActions } from '@/hooks/useCompactActions'
import { PRIORITY_COLORS } from '@/lib/constants'
import { formatDueDate } from '@/lib/dueDate'
import { getMemberColor } from '@/lib/collab/teamColors'
import { useTeamUserId, entityTeamId } from '@/hooks/useTeamIdentity'

const FREE_BOARD_ID = '__free__'

const PILL_TONES = {
  danger: 'bg-danger-soft text-destructive',
  neutral: 'bg-secondary text-muted-foreground',
  outline: 'text-muted-foreground ring-1 ring-inset ring-border',
}

function TaskPill({ tone = 'neutral', className, children }) {
  return (
    <span className={cn('inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2 text-xs font-medium', PILL_TONES[tone], className)}>
      {children}
    </span>
  )
}

function TaskCheckbox({ checked, label, onToggle }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={onToggle}
      className={cn(
        'relative grid h-6 w-6 shrink-0 place-items-center rounded-full border-[1.5px] transition-[background-color,border-color,transform] duration-(--dur-snappy) ease-(--spring-snappy) after:absolute after:-inset-2.5 active:scale-90',
        checked ? 'border-primary bg-primary text-primary-foreground' : 'border-line-strong text-transparent hover:border-primary',
      )}>
      <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
    </button>
  )
}

const ACTION_BUTTON = 'h-8 w-8 rounded-full text-muted-foreground hover:text-foreground'

export function TaskItem({ task }) {
  const [editOpen, setEditOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [shareTeamId, setShareTeamId] = useState('')
  const [optimisticSharedInKanban, setOptimisticSharedInKanban] = useState(false)
  const menuRef = useRef(null)
  const toggleTask = useStore(s => s.toggleTask)
  const toggleRecurringOccurrence = useStore(s => s.toggleRecurringOccurrence)
  const deleteTask = useStore(s => s.deleteTask)
  const updateTask = useStore(s => s.updateTask)
  const addKanbanCard = useStore(s => s.addKanbanCard)
  const allBoards = useStore(s => s.kanban)
  const teamUserId = useTeamUserId()
  const userId = teamUserId(entityTeamId(task))
  const semesters = useStore(s => s.semesters)
  const allClasses = useStore(s => s.classes)
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const {
    teams,
    getTeamName,
    shareTaskToTeam,
    updateSharedTask,
    toggleSharedTask,
    deleteSharedTask,
    addSharedTaskToKanbanForTeam,
  } = useCollabActions()
  const boardId = task.semesterId ?? FREE_BOARD_ID
  const board = allBoards[boardId]
  const mergedBoard = useMergedKanbanBoard(task.semesterId)
  const classes = useMemo(
    () => allClasses.filter(c => c.semesterId === task.semesterId),
    [allClasses, task.semesterId],
  )
  const weekCtx = useWeekContext()
  const compactActions = useCompactActions()
  const noneMode = weekCtx.mode === 'none'
  const semester = useMemo(
    () => semesters.find(s => s.id === task.semesterId) ?? null,
    [semesters, task.semesterId],
  )
  const taskClassName = useMemo(
    () => classes.find(c => c.id === task.classId)?.name ?? null,
    [classes, task.classId],
  )
  const weekCount = useMemo(
    () => (noneMode
      ? weekCtx.weekCount
      : (semester?.startDate && semester?.endDate ? computeWeekCount(semester.startDate, semester.endDate) : 1)),
    [semester, noneMode, weekCtx.weekCount],
  )
  const isSharedRemote = !!task?.sharedMeta?.remote
  const sharedTeamId = task?.sharedMeta?.teamId
  const sharedTaskId = task?.sharedMeta?.sharedTaskId
  const isSharedLocal = !!task?.sharedRef?.teamId
  const isShared = isSharedRemote || isSharedLocal
  const taskTeamName = useMemo(() => {
    const teamId = task?.sharedMeta?.teamId ?? task?.sharedRef?.teamId
    return teamId ? getTeamName(teamId) : null
  }, [task?.sharedMeta?.teamId, task?.sharedRef?.teamId, getTeamName])

  const runtimeTeams = useStore(s => s.collabRuntime?.teams ?? {})
  const assigneeBadge = useMemo(() => {
    if (!task.assigneeUserId) return null
    const teamId = task.sharedMeta?.teamId ?? task.sharedRef?.teamId
    if (!teamId) return null
    const team = runtimeTeams[teamId]
    const members = team?.members ?? {}
    const member = members[task.assigneeUserId]
    if (!member) return null
    return {
      alias: member.alias || (task.assigneeUserId === userId ? (t.collabMe ?? 'me') : (t.collabRoleMember ?? 'member')),
      color: getMemberColor(members, task.assigneeUserId),
    }
  }, [task.assigneeUserId, task.sharedMeta?.teamId, task.sharedRef?.teamId, runtimeTeams, userId, t])
  const isDoneShared = isSharedRemote
    ? !!task.doneForAll || !!task?.doneBy?.[userId]
    : !!task.done
  const hasMeta = Boolean(task.priority || (task.carriedOver && !isDoneShared) || task.dueDate
    || task.weekStart !== task.weekEnd || isShared || assigneeBadge)

  const todoColumnId = useMemo(() => {
    const columns = sortByOrder(board?.columns ?? [])
    if (!columns.length) return 'col_todo'
    const todo = columns.find(col => col.id.toLowerCase().includes('todo') || col.title.toLowerCase().includes('to do') || col.title.toLowerCase().includes('todo'))
    return todo?.id ?? columns[0]?.id ?? 'col_todo'
  }, [board])

  const todoOrder = useMemo(
    () => (mergedBoard?.cards ?? []).filter(c => c.columnId === todoColumnId).length,
    [mergedBoard, todoColumnId],
  )
  const alreadyInKanban = useMemo(
    () => {
      if (isSharedRemote) {
        return optimisticSharedInKanban || (mergedBoard?.cards ?? []).some(c => c.sharedTaskId === sharedTaskId)
      }
      return Boolean(task.views?.kanban)
    },
    [mergedBoard, isSharedRemote, optimisticSharedInKanban, sharedTaskId, task.views?.kanban],
  )

  const hasSharedCard = isSharedRemote && (mergedBoard?.cards ?? []).some(c => c.sharedTaskId === sharedTaskId)
  const shouldClearOptimistic = optimisticSharedInKanban && (!isSharedRemote || hasSharedCard)
  if (shouldClearOptimistic) setOptimisticSharedInKanban(false)

  useEffect(() => {
    if (!menuOpen) return
    const handler = e => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    document.addEventListener('touchstart', handler)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('touchstart', handler)
    }
  }, [menuOpen])

  const addToKanban = async () => {
    if (alreadyInKanban) return
    if (isSharedRemote) {
      setOptimisticSharedInKanban(true)
      try {
        await addSharedTaskToKanbanForTeam({
          teamId: sharedTeamId,
          sharedTaskId,
          semId: boardId,
          columnId: todoColumnId,
          classId: task.classId ?? null,
          className: taskClassName,
        })
      } catch {
        setOptimisticSharedInKanban(false)
      }
      return
    }
    addKanbanCard(boardId, {
      columnId: todoColumnId,
      sourceTaskId: task.id,
      order: todoOrder,
      checklist: [],
    })
  }

  const toggleDone = async () => {
    if (isSharedRemote) {
      await toggleSharedTask({ teamId: sharedTeamId, sharedTaskId })
      return
    }
    if (task.isRecurringOccurrence) {
      toggleRecurringOccurrence(task.templateId, task.occurrenceDate)
      return
    }
    toggleTask(task.id)
  }

  const handleEditSubmit = async data => {
    if (isSharedRemote) {
      await updateSharedTask({ teamId: sharedTeamId, sharedTaskId, patch: data })
      return
    }
    updateTask(task.isRecurringOccurrence ? task.templateId : task.id, data)
  }

  const handleDelete = async () => {
    if (isSharedRemote) {
      await deleteSharedTask({ teamId: sharedTeamId, sharedTaskId })
      return
    }
    deleteTask(task.isRecurringOccurrence ? task.templateId : task.id)
  }

  const handleShare = async () => {
    if (!shareTeamId) return
    await shareTaskToTeam({
      task,
      teamId: shareTeamId,
      localBoard: board,
    })
    setShareOpen(false)
    setShareTeamId('')
  }

  const openShare = async () => {
    if (!teams.length) return
    if (teams.length === 1) {
      await shareTaskToTeam({
        task,
        teamId: teams[0].teamId,
        localBoard: board,
      })
      return
    }
    setShareOpen(true)
  }

  return (
    <>
      <div className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-secondary">
        <TaskCheckbox checked={isDoneShared} label={task.title} onToggle={toggleDone} />
        <div className="grid min-w-0 flex-1 gap-1">
          <span className={cn('text-sm leading-snug', isDoneShared ? 'text-ink-subtle line-through decoration-1' : 'font-semibold')}>
            {task.title}
          </span>
          {hasMeta && (
            <div className="flex flex-wrap items-center gap-1.5">
              {task.priority && (
                <span className={cn('h-2 w-2 shrink-0 rounded-full', PRIORITY_COLORS[task.priority])} />
              )}
              {task.carriedOver && !isDoneShared && (
                <TaskPill tone="danger">{t.taskOverduePill}</TaskPill>
              )}
              {task.dueDate && (
                <TaskPill>{formatDueDate(task.dueDate)}</TaskPill>
              )}
              {task.weekStart !== task.weekEnd && (
                <TaskPill tone="outline">{t.weekLabel(`${task.weekStart}–${task.weekEnd}`)}</TaskPill>
              )}
              {isShared && (
                <TaskPill tone="outline">{taskTeamName ?? 'shared'}</TaskPill>
              )}
              {assigneeBadge && (
                <TaskPill>
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: assigneeBadge.color }} />
                  {assigneeBadge.alias}
                </TaskPill>
              )}
            </div>
          )}
        </div>

        {compactActions ? (
          <div ref={menuRef} className="-my-1 flex shrink-0 items-center">
            {menuOpen ? (
              <>
                {!alreadyInKanban && (
                  <Button variant="ghost" size="icon" className={ACTION_BUTTON}
                    title={t.addToKanban}
                    onClick={() => { addToKanban(); setMenuOpen(false) }}>
                    <Kanban className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button variant="ghost" size="icon" className={ACTION_BUTTON}
                  onClick={() => { setEditOpen(true); setMenuOpen(false) }}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                {!isShared && teams.length > 0 && (
                  <Button variant="ghost" size="icon" className={ACTION_BUTTON}
                    onClick={() => { openShare(); setMenuOpen(false) }}>
                    <Share2 className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button variant="ghost" size="icon" className={cn(ACTION_BUTTON, 'hover:text-destructive')}
                  onClick={() => { handleDelete(); setMenuOpen(false) }}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="icon" className={ACTION_BUTTON}
                onClick={() => setMenuOpen(true)}>
                <Menu className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ) : (
          <div className="-my-1 flex shrink-0 items-center">
            {!alreadyInKanban && (
              <Button variant="ghost" size="icon" className={cn(ACTION_BUTTON, 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100')}
                title={t.addToKanban}
                onClick={addToKanban}>
                <Kanban className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button variant="ghost" size="icon" className={cn(ACTION_BUTTON, 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100')}
              onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            {!isShared && teams.length > 0 && (
              <Button variant="ghost" size="icon" className={cn(ACTION_BUTTON, 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100')}
                onClick={openShare}>
                <Share2 className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button variant="ghost" size="icon" className={cn(ACTION_BUTTON, 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-destructive')}
              onClick={handleDelete}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t.editTask}</DialogTitle>
          </DialogHeader>
          {editOpen && (
            <TaskForm
              semesterId={task.semesterId}
              classes={classes}
              weekCount={weekCount}
              defaultWeek={task.weekStart ?? 1}
              startDate={noneMode ? null : (semester?.startDate ?? null)}
              rangeFor={noneMode ? weekCtx.weekDateRange : null}
              dateToWeekFn={noneMode ? weekCtx.dateToWeek : null}
              initialData={task}
              submitLabel={t.save}
              onSubmitTask={handleEditSubmit}
              onDone={() => setEditOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      <ShareToTeamDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        title={t.collabShareTask}
        teams={teams}
        value={shareTeamId}
        onValueChange={setShareTeamId}
        onConfirm={handleShare}
      />
    </>
  )
}
