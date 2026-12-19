import { useMemo, useState } from 'react'
import { PageHeading } from '@/components/common/PageHeading'
import { DndContext, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors, closestCenter, useDroppable, useDraggable } from '@dnd-kit/core'
import { Check, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { TaskCheckbox } from '@/components/tasks/TaskRowParts'
import { formatDueDate } from '@/lib/dueDate'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { useMergedTasks } from '@/hooks/useMergedTasks'
import { useWeekContext } from '@/hooks/useWeekContext'
import { useCollabActions } from '@/hooks/useCollabActions'
import { TaskForm } from '@/components/tasks/TaskForm'
import { EISENHOWER_DISMISSED, isTaskDone } from '@/lib/taskUtils'
import { fireConfetti } from '@/lib/confetti'
import { cn } from '@/lib/utils'
import { useTeamUserId } from '@/hooks/useTeamIdentity'
import { HeaderBell } from '@/components/notifications/ConnectedNotificationBell'

const PRIORITY_DOT = {
  high: 'bg-destructive',
  medium: 'bg-due',
}

const DEFAULT_QUADRANTS = [
  { id: 'urgent-important', urgent: true, important: true, labelKey: 'eisenhowerDoNow', tint: 'bg-muted/60 border-border', dotColor: 'bg-foreground/70' },
  { id: 'important', urgent: false, important: true, labelKey: 'eisenhowerSchedule', tint: 'bg-muted/40 border-border', dotColor: 'bg-foreground/50' },
  { id: 'urgent', urgent: true, important: false, labelKey: 'eisenhowerDelegate', tint: 'bg-muted/40 border-border', dotColor: 'bg-foreground/50' },
  { id: 'neither', urgent: false, important: false, labelKey: 'eisenhowerEliminate', tint: 'bg-muted/20 border-border', dotColor: 'bg-foreground/30' },
]
const UNSORTED_ID = 'unsorted'
const PAST_DAYS_CUTOFF = 7
const EMPTY_ARR = []
const EMPTY_OBJ = {}

function quadrantOf(task) {
  if (!task.eisenhower) return UNSORTED_ID
  const { urgent, important } = task.eisenhower
  return DEFAULT_QUADRANTS.find(q => q.urgent === !!urgent && q.important === !!important)?.id ?? UNSORTED_ID
}

function isPastTask(task) {
  if (!task.dueDate) return false
  const due = new Date(task.dueDate)
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - PAST_DAYS_CUTOFF)
  return due < cutoff
}

function stopDrag(e) {
  e.stopPropagation()
}

function CardMenu({ t, onEdit, onDelete }) {
  return (
    <Menu>
      <MenuTrigger aria-label={t.moreActions} onPointerDown={stopDrag}
        className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-popup-open:bg-secondary">
        <MoreHorizontal className="h-3.5 w-3.5" />
      </MenuTrigger>
      <MenuContent>
        {onEdit && <MenuItem icon={Pencil} onClick={onEdit}>{t.editTask}</MenuItem>}
        {onEdit && onDelete && <MenuSeparator />}
        {onDelete && <MenuItem icon={Trash2} danger onClick={onDelete}>{t.delete}</MenuItem>}
      </MenuContent>
    </Menu>
  )
}

function EisenhowerCard({ task, classColor, t, onEdit, onDelete, onToggleDone }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id })
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined
  const teamUserId = useTeamUserId()
  const isDone = isTaskDone(task, teamUserId)

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} onDoubleClick={onEdit}
      className={cn(
        'flex h-9 max-w-full cursor-grab touch-none select-none items-center gap-2 rounded-full bg-background pr-1 pl-1.5 text-sm ring-1 ring-inset ring-border active:cursor-grabbing',
        isDragging && 'opacity-40',
      )}>
      {onToggleDone && (
        <span onPointerDown={stopDrag} className="flex">
          <TaskCheckbox checked={isDone} label={task.title} onToggle={onToggleDone} />
        </span>
      )}
      {PRIORITY_DOT[task.priority] && <span className={cn('h-2 w-2 shrink-0 rounded-full', PRIORITY_DOT[task.priority])} />}
      {classColor && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: classColor }} />}
      <span className={cn('min-w-0 truncate', isDone ? 'text-ink-subtle line-through' : 'font-medium')}>{task.title}</span>
      {task.dueDate && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{formatDueDate(task.dueDate)}</span>}
      {t && (onEdit || onDelete) ? <CardMenu t={t} onEdit={onEdit} onDelete={onDelete} /> : <span className="w-1" />}
    </div>
  )
}

function QuadrantHeader({ label, count, caption, dot, dotStyle, onAdd, addLabel }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      {dot && <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', dot)} style={dotStyle} />}
      <p className="text-sm font-semibold tracking-tight">{label}</p>
      {count > 0 && <span className="text-xs tabular-nums text-muted-foreground">{count}</span>}
      {caption && <span className="truncate text-xs text-muted-foreground">{caption}</span>}
      {onAdd && (
        <Button variant="ghost" size="icon" aria-label={addLabel} className="ml-auto h-8 w-8 rounded-full text-muted-foreground" onClick={onAdd}>
          <Plus className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}

function Quadrant({ quadrant, tasks, classById, t, customLabel, onAddTask, onEditTask, onDeleteTask, onToggleDone }) {
  const { setNodeRef, isOver } = useDroppable({ id: quadrant.id })
  const label = customLabel || t[quadrant.labelKey]
  const isCustom = quadrant.tint?.startsWith('#')
  const style = isCustom ? { backgroundColor: quadrant.tint + '1a' } : undefined

  return (
    <div ref={setNodeRef} style={style}
      className={cn('flex min-h-40 flex-col overflow-hidden rounded-3xl p-4 transition-[box-shadow]', !isCustom && 'bg-card',
        isOver && 'ring-2 ring-inset ring-primary')}>
      <QuadrantHeader label={label} count={tasks.length}
        dot={isCustom ? 'shrink-0' : null} dotStyle={isCustom ? { backgroundColor: quadrant.dotColor } : undefined}
        onAdd={onAddTask} addLabel={t.eisenhowerAddTask} />
      <div className="flex-1 overflow-y-auto">
        <div className="flex flex-wrap items-start gap-2">
          {tasks.map(task => (
            <EisenhowerCard key={task.id} task={task} classColor={classById[task.classId]?.color} t={t}
              onEdit={() => onEditTask(task)}
              onDelete={() => onDeleteTask(task.id)}
              onToggleDone={() => onToggleDone(task)} />
          ))}
        </div>
        {tasks.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">{t.eisenhowerEmpty}</p>}
      </div>
    </div>
  )
}

function UnsortedTray({ tasks, classById, t, onEditTask, onDeleteTask, onToggleDone }) {
  const { setNodeRef, isOver } = useDroppable({ id: UNSORTED_ID })
  return (
    <div ref={setNodeRef}
      className={cn('flex flex-col rounded-3xl bg-card p-4 transition-[box-shadow]', isOver && 'ring-2 ring-inset ring-primary')}>
      <QuadrantHeader label={t.eisenhowerUnsorted} count={tasks.length} caption={tasks.length > 0 ? t.eisenhowerDragHint : null} />
      <div className={cn('flex-1', tasks.length > 0 && 'max-h-40 overflow-y-auto')}>
        <div className="flex flex-wrap gap-2">
          {tasks.map(task => (
            <EisenhowerCard key={task.id} task={task} classColor={classById[task.classId]?.color} t={t}
              onEdit={() => onEditTask(task)}
              onDelete={() => onDeleteTask(task.id)}
              onToggleDone={() => onToggleDone(task)} />
          ))}
        </div>
        {tasks.length === 0 && <p className="py-2 text-sm text-muted-foreground">{t.eisenhowerUnsortedEmpty}</p>}
      </div>
    </div>
  )
}

function AxisLabel({ children, vertical }) {
  return (
    <span className={cn('text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground',
      vertical && '[writing-mode:vertical-rl] rotate-180 self-center')}>
      {children}
    </span>
  )
}

export function EisenhowerTab() {
  const [activeTask, setActiveTask] = useState(null)
  const [addingQuadrant, setAddingQuadrant] = useState(null)
  const [editingTask, setEditingTask] = useState(null)
  const activeSemesterId = useStore(s => s.activeSemesterId)
  const allClasses = useStore(s => s.classes) || EMPTY_ARR
  const setTaskEisenhower = useStore(s => s.setTaskEisenhower)
  const updateTask = useStore(s => s.updateTask)
  const deleteTask = useStore(s => s.deleteTask)
  const toggleTask = useStore(s => s.toggleTask)
  const toggleRecurringOccurrence = useStore(s => s.toggleRecurringOccurrence)
  const clearEisenhowerDone = useStore(s => s.clearEisenhowerDone)
  const { toggleSharedTask } = useCollabActions()
  const [confirmClear, setConfirmClear] = useState(false)
  const customQuadrants = useStore(s => s.settings?.apps?.eisenhowerQuadrants) || EMPTY_OBJ
  const teamUserId = useTeamUserId()
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const tasks = useMergedTasks(activeSemesterId)
  const { semester, mode, currentWeek, weekCount, weekDateRange, dateToWeek } = useWeekContext()
  const noneMode = mode === 'none'
  const scopeId = noneMode ? null : (semester?.id ?? null)
  const classes = allClasses.filter(c => c.semesterId === scopeId)

  const classById = useMemo(() => allClasses.reduce((acc, cls) => {
    acc[cls.id] = cls
    return acc
  }, {}), [allClasses])

  const visibleTasks = useMemo(
    () => tasks.filter(task => task.eisenhower !== EISENHOWER_DISMISSED && !isPastTask(task)),
    [tasks],
  )
  const hasDoneTasks = useMemo(() => visibleTasks.some(task => task.done), [visibleTasks])

  const handleToggleDone = async task => {
    const isDone = isTaskDone(task, teamUserId)
    if (!isDone) fireConfetti()
    if (task?.sharedMeta?.remote) {
      await toggleSharedTask({ teamId: task.sharedMeta.teamId, sharedTaskId: task.sharedMeta.sharedTaskId })
      return
    }
    if (task.isRecurringOccurrence) {
      toggleRecurringOccurrence(task.templateId, task.occurrenceDate)
      return
    }
    toggleTask(task.id)
  }

  const grouped = useMemo(() => {
    const map = { [UNSORTED_ID]: [], ...Object.fromEntries(DEFAULT_QUADRANTS.map(q => [q.id, []])) }
    for (const task of visibleTasks) map[quadrantOf(task)].push(task)
    return map
  }, [visibleTasks])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  )

  const onDragStart = ({ active }) => {
    setActiveTask(visibleTasks.find(task => task.id === active.id) ?? null)
  }

  const onDragEnd = ({ active, over }) => {
    setActiveTask(null)
    if (!over) return
    const targetId = over.id
    if (targetId === UNSORTED_ID) {
      setTaskEisenhower(active.id, null)
      return
    }
    const quadrant = DEFAULT_QUADRANTS.find(q => q.id === targetId)
    if (!quadrant) return
    setTaskEisenhower(active.id, { urgent: quadrant.urgent, important: quadrant.important })
  }

  const handleAddTaskDone = () => {
    setAddingQuadrant(null)
  }

  const handleEditSubmit = data => {
    if (!editingTask) return
    updateTask(editingTask.id, data)
    setEditingTask(null)
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-6 pb-3 md:px-8 md:pt-10">
        <PageHeading title={t.eisenhower} />
        <Button variant="outline" size="sm" className="rounded-full" disabled={!hasDoneTasks} onClick={() => setConfirmClear(true)}>
          <Check className="h-4 w-4" />{t.eisenhowerCleanDone}
        </Button>
        <HeaderBell />
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto px-4 md:grid-cols-[auto_1fr_1fr] md:grid-rows-[auto_1fr_1fr] md:overflow-hidden md:px-8">
          <span className="hidden md:block" />
          <span className="hidden text-center md:block"><AxisLabel>{t.eisenhowerAxisUrgent}</AxisLabel></span>
          <span className="hidden text-center md:block"><AxisLabel>{t.eisenhowerAxisNotUrgent}</AxisLabel></span>
          <span className="hidden md:row-start-2 md:flex"><AxisLabel vertical>{t.eisenhowerAxisImportant}</AxisLabel></span>
          <span className="hidden md:row-start-3 md:flex"><AxisLabel vertical>{t.eisenhowerAxisNotImportant}</AxisLabel></span>
          {DEFAULT_QUADRANTS.map(quadrant => {
            const custom = customQuadrants[quadrant.id]
            const mergedQuadrant = custom?.tint
              ? { ...quadrant, tint: custom.tint, dotColor: custom.dotColor ?? custom.tint }
              : quadrant
            return (
              <Quadrant key={quadrant.id} quadrant={mergedQuadrant} tasks={grouped[quadrant.id]} classById={classById} t={t}
                customLabel={custom?.name}
                onAddTask={() => setAddingQuadrant(quadrant)}
                onEditTask={setEditingTask}
                onDeleteTask={deleteTask}
                onToggleDone={handleToggleDone} />
            )
          })}
        </div>
        <div className="shrink-0 px-4 py-3 md:pr-8 md:pl-14">
          <UnsortedTray tasks={grouped[UNSORTED_ID]} classById={classById} t={t}
            onEditTask={setEditingTask}
            onDeleteTask={deleteTask}
            onToggleDone={handleToggleDone} />
        </div>
        <DragOverlay>
          {activeTask && (
            <div className="rotate-2 rounded-full shadow-2xl">
              <EisenhowerCard task={activeTask} classColor={classById[activeTask.classId]?.color} />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <ConfirmDialog open={confirmClear} onOpenChange={setConfirmClear}
        title={t.eisenhowerCleanDoneTitle} description={t.eisenhowerCleanDoneDesc}
        onConfirm={clearEisenhowerDone} />

      <Dialog open={!!addingQuadrant} onOpenChange={v => !v && setAddingQuadrant(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t.eisenhowerAddTask}</DialogTitle>
          </DialogHeader>
          {addingQuadrant && (
            <TaskForm
              semesterId={scopeId}
              classes={classes}
              weekCount={weekCount}
              defaultWeek={currentWeek}
              startDate={semester?.startDate}
              rangeFor={noneMode ? weekDateRange : null}
              dateToWeekFn={noneMode ? dateToWeek : null}
              defaultEisenhower={{ urgent: addingQuadrant.urgent, important: addingQuadrant.important }}
              onDone={() => handleAddTaskDone(addingQuadrant)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingTask} onOpenChange={v => !v && setEditingTask(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t.editTask}</DialogTitle>
          </DialogHeader>
          {editingTask && (
            <TaskForm
              semesterId={scopeId}
              classes={classes}
              weekCount={weekCount}
              defaultWeek={editingTask.weekStart ?? currentWeek}
              startDate={semester?.startDate}
              rangeFor={noneMode ? weekDateRange : null}
              dateToWeekFn={noneMode ? dateToWeek : null}
              initialData={editingTask}
              submitLabel={t.save}
              onSubmitTask={handleEditSubmit}
              onDone={() => setEditingTask(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
