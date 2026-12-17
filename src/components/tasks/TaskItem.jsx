import { useMemo, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ShareToTeamDialog } from '@/components/collab/ShareToTeamDialog'
import { useStore } from '@/store/useStore'
import { cn, sortByOrder } from '@/lib/utils'
import { useStrings } from '@/lib/strings'
import { computeWeekCount } from '@/lib/semesterUtils'
import { undoToasts } from '@/lib/undoToast'
import { TaskForm } from './TaskForm'
import { TaskActionsMenu, TaskBadge, TaskCheckbox, TaskMetaLine } from './TaskRowParts'
import { useSwipeRow } from './useSwipeRow'
import { useCollabActions } from '@/hooks/useCollabActions'
import { useMergedKanbanBoard } from '@/hooks/useMergedKanbanBoard'
import { useWeekContext } from '@/hooks/useWeekContext'
import { useCompactActions } from '@/hooks/useCompactActions'
import { dueStatus, formatDueDate } from '@/lib/dueDate'
import { getMemberColor } from '@/lib/collab/teamColors'
import { useTeamUserId, entityTeamId } from '@/hooks/useTeamIdentity'

const FREE_BOARD_ID = '__free__'
const PRIORITY_LABEL_KEYS = { high: 'high', medium: 'medium', low: 'low' }

function rowBadge(task, done, t) {
  if (done) return null
  const status = task.carriedOver ? 'overdue' : dueStatus(task.dueDate, new Date())
  if (status === 'overdue') return { tone: 'danger', label: t.taskOverduePill }
  if (status === 'soon') return { tone: 'due', label: t.taskDueSoonPill }
  const key = PRIORITY_LABEL_KEYS[task.priority]
  if (key) return { tone: 'neutral', label: t[key] }
  return null
}

export function TaskItem({ task }) {
  const [editOpen, setEditOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [shareTeamId, setShareTeamId] = useState('')
  const [optimisticSharedInKanban, setOptimisticSharedInKanban] = useState(false)
  const restoreTask = useStore(s => s.restoreTask)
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
    const targetId = task.isRecurringOccurrence ? task.templateId : task.id
    const tasks = useStore.getState().tasks
    const index = tasks.findIndex(item => item.id === targetId)
    const snapshot = tasks[index]
    deleteTask(targetId)
    if (snapshot) undoToasts.show({ message: t.taskDeleted, undo: () => restoreTask(snapshot, index) })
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

  const swipe = useSwipeRow({ onComplete: toggleDone, onMore: () => setMenuOpen(true), enabled: compactActions })
  const badge = rowBadge(task, isDoneShared, t)
  const facts = [
    task.dueDate && formatDueDate(task.dueDate),
    task.weekStart !== task.weekEnd && t.weekLabel(`${task.weekStart}–${task.weekEnd}`),
    isShared && (taskTeamName ?? t.collabShared),
  ].filter(Boolean)
  const openEdit = () => { if (!swipe.swiped()) setEditOpen(true) }

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl" data-swipe-ignore={compactActions ? '' : undefined}>
        {swipe.dragging && (
          <div aria-hidden="true" className={cn('absolute inset-0 flex items-center px-5',
            swipe.offset > 0 ? 'justify-start bg-primary text-primary-foreground' : 'justify-end bg-secondary text-muted-foreground')} />
        )}
        <div role="button" tabIndex={0} onClick={openEdit}
          onKeyDown={e => { if (e.key === 'Enter') setEditOpen(true) }}
          {...swipe.handlers}
          style={{ transform: swipe.offset ? `translateX(${swipe.offset}px)` : undefined }}
          className={cn('group relative flex cursor-pointer items-center gap-3 rounded-2xl bg-card px-3 py-2.5 hover:bg-secondary',
            swipe.dragging ? 'transition-none' : 'transition-[background-color,transform] duration-(--dur-spring) ease-(--spring)')}>
          <TaskCheckbox checked={isDoneShared} label={task.title} onToggle={toggleDone} />
          <div className="grid min-w-0 flex-1 gap-0.5">
            <span className={cn('truncate text-sm leading-snug', isDoneShared ? 'text-ink-subtle line-through decoration-1' : 'font-semibold')}>
              {task.title}
            </span>
            {(facts.length > 0 || assigneeBadge || badge) && (
              <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <TaskMetaLine facts={facts} assignee={assigneeBadge} />
                {badge && <TaskBadge tone={badge.tone}>{badge.label}</TaskBadge>}
              </span>
            )}
          </div>
          <TaskActionsMenu
            t={t}
            onEdit={() => setEditOpen(true)}
            open={menuOpen}
            onOpenChange={setMenuOpen}
            alwaysVisible={compactActions}
            onAddToBoard={alreadyInKanban ? null : addToKanban}
            onShare={!isShared && teams.length > 0 ? openShare : null}
            onDelete={handleDelete}
          />
        </div>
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
