import { useEffect, useMemo, useRef, useState } from 'react'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { SelectItem } from '@/components/ui/select'
import { BookOpen, CalendarDays, Eye, Flag, ListChecks, Plus, Users } from 'lucide-react'
import { DateChip, SelectChip, ToggleChip } from '@/components/tasks/TaskFormChips'
import { formatDueDate } from '@/lib/dueDate'
import { useStore } from '@/store/useStore'
import { nanoid } from '@/lib/ids'
import { useStrings } from '@/lib/strings'
import { parseTaskText } from '@/lib/parser/nlpParse'
import { ChecklistItem } from './ChecklistItem'
import { getMemberList, getMemberDisplayName } from '@/lib/collab/teamColors'
import { isSubmitEnter } from '@/lib/enterToSubmit'
import { useTeamUserId, entityTeamId } from '@/hooks/useTeamIdentity'

export function CardDetailDialog({ open, onOpenChange, card, semId, title, onSave }) {
  const [local, setLocal] = useState(card)
  const updateCard = useStore(s => s.updateKanbanCard)
  const workMode = useStore(s => s.settings?.workMode ?? false)
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const allClasses = useStore(s => s.classes ?? [])
  const classes = useMemo(
    () => allClasses.filter(cls => cls.semesterId === semId),
    [allClasses, semId],
  )
  const checklistPreviewMode = useStore(s => s.settings?.kanbanChecklistPreviewMode
    ?? (s.settings?.kanbanShowChecklistInline ? 'all' : 'none'))
  const classById = useMemo(() => new Map(classes.map(cls => [cls.id, cls])), [classes])
  const classLabel = workMode ? (lang === 'pt' ? 'Grupo' : 'Group') : t.class
  const noneClassLabel = workMode ? (lang === 'pt' ? 'Sem grupo' : 'No group') : (lang === 'pt' ? 'Sem disciplina' : 'No class')
  const selectedClassLabel = useMemo(() => {
    if (!local?.classId) return noneClassLabel
    return classById.get(local.classId)?.name ?? local.className ?? noneClassLabel
  }, [local?.classId, local?.className, classById, noneClassLabel])

  const runtimeTeams = useStore(s => s.collabRuntime?.teams ?? {})
  const sharedTeamId = card?.sharedMeta?.teamId ?? card?.sharedRef?.teamId ?? null
  const teamMembers = useMemo(() => {
    if (!sharedTeamId) return []
    const team = runtimeTeams[sharedTeamId]
    return getMemberList(team)
  }, [sharedTeamId, runtimeTeams])
  const teamUserId = useTeamUserId()
  const userId = teamUserId(entityTeamId(card))

  const [touched, setTouched] = useState({ classId: Boolean(card?.classId), dueDate: Boolean(card?.dueDate) })
  const [rawTitle, setRawTitle] = useState('')
  const debouncedTitle = useDebouncedValue(rawTitle, 200)
  const touchedRef = useRef(touched)
  touchedRef.current = touched

  useEffect(() => {
    if (card) {
      setLocal(card)
      setTouched({ classId: Boolean(card.classId), dueDate: Boolean(card.dueDate) })
      setRawTitle('')
    }
  }, [card])

  const handleTitleChange = e => {
    const title = e.target.value
    setRawTitle(title)
    setLocal(c => ({ ...c, title }))
  }

  useEffect(() => {
    if (!debouncedTitle) return
    const parsed = parseTaskText(debouncedTitle, { classes, t, lang })
    const touchedNow = touchedRef.current
    setLocal(c => {
      let next = { ...c, title: debouncedTitle }
      if (!touchedNow.classId && parsed.classId) {
        next.classId = parsed.classId
        next.className = classById.get(parsed.classId)?.name ?? null
      }
      if (!touchedNow.dueDate && parsed.date) next.dueDate = parsed.date
      return next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedTitle])

  const save = () => {
    if (typeof onSave === 'function') {
      onSave(local)
    } else {
      updateCard(semId, card.id, local)
    }
    onOpenChange(false)
  }

  const addChecklistItem = () => setLocal(c => ({ ...c, checklist: [...(c.checklist ?? []), { id: nanoid(), text: '', done: false }] }))
  const updateItem = item => setLocal(c => ({ ...c, checklist: c.checklist.map(i => i.id === item.id ? item : i) }))
  const deleteItem = id => setLocal(c => ({ ...c, checklist: c.checklist.filter(i => i.id !== id) }))

  if (!local) return null

  const selectedClass = classById.get(local.classId) ?? null
  const assignee = teamMembers.find(m => m.userId === local.assigneeUserId) ?? null
  const priorityLabels = { high: t.high, medium: t.medium, low: t.low }
  const showOnTasks = local.views?.list ?? true

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) save(); onOpenChange(v) }}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader><DialogTitle>{title ?? t.editCard}</DialogTitle></DialogHeader>
        <div className="grid gap-4" onKeyDown={e => { if (isSubmitEnter(e)) { e.preventDefault(); save() } }}>
          <div className="border-b border-border transition-colors focus-within:border-primary">
            <input autoFocus={!card?.title} value={local.title} onChange={handleTitleChange} aria-label={t.editCard} data-own-focus=""
              className="w-full min-w-0 bg-transparent pt-2 pb-3 text-xl font-semibold tracking-tight outline-none md:text-[22px]" />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <SelectChip icon={BookOpen} dot={selectedClass?.color} isSet={Boolean(local.classId)} label={classLabel}
              value={local.classId ?? '__none__'}
              display={local.classId ? selectedClassLabel : classLabel}
              onValueChange={value => {
                setTouched(x => ({ ...x, classId: true }))
                if (value === '__none__') {
                  setLocal(c => ({ ...c, classId: null, className: null }))
                  return
                }
                setLocal(c => ({ ...c, classId: value, className: classById.get(value)?.name ?? null }))
              }}>
              <SelectItem value="__none__">{noneClassLabel}</SelectItem>
              {classes.map(cls => <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>)}
            </SelectChip>

            <DateChip icon={CalendarDays} value={local.dueDate ?? ''} display={formatDueDate(local.dueDate)} placeholder={t.dueDate}
              clearLabel={t.remove}
              onChange={e => { setTouched(x => ({ ...x, dueDate: true })); setLocal(c => ({ ...c, dueDate: e.target.value || null })) }} />

            <SelectChip icon={Flag} isSet={Boolean(local.priority)} label={t.priority}
              value={local.priority ?? '__none__'}
              display={priorityLabels[local.priority] ?? t.priority}
              onValueChange={v => setLocal(c => ({ ...c, priority: v === '__none__' ? null : v }))}>
              <SelectItem value="__none__">{t.none}</SelectItem>
              <SelectItem value="high">{t.high}</SelectItem>
              <SelectItem value="medium">{t.medium}</SelectItem>
              <SelectItem value="low">{t.low}</SelectItem>
            </SelectChip>

            {teamMembers.length > 0 && (
              <SelectChip icon={Users} dot={assignee?.color} isSet={Boolean(assignee)} label={t.collabAssignee}
                value={local.assigneeUserId ?? '__none__'}
                display={assignee ? getMemberDisplayName(assignee, userId, t) : t.collabUnassigned}
                onValueChange={value => setLocal(c => ({ ...c, assigneeUserId: value === '__none__' ? null : value }))}>
                <SelectItem value="__none__">{t.collabUnassigned}</SelectItem>
                {teamMembers.map(member => (
                  <SelectItem key={member.userId} value={member.userId}>
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: member.color }} />
                      {getMemberDisplayName(member, userId, t)}
                    </span>
                  </SelectItem>
                ))}
              </SelectChip>
            )}

            {!local?.sharedMeta?.remote && (
              <ToggleChip icon={ListChecks} on={showOnTasks} label={t.showOnTasks}
                onToggle={() => setLocal(c => ({ ...c, views: { ...(c.views ?? { list: true, kanban: true, calendar: false }), list: !showOnTasks } }))}>
                {t.tasks}
              </ToggleChip>
            )}

            {checklistPreviewMode === 'card' && (
              <ToggleChip icon={Eye} on={Boolean(local.checklistPreview)} label={t.kanbanChecklistOnCard}
                onToggle={() => setLocal(c => ({ ...c, checklistPreview: !c.checklistPreview }))}>
                {t.kanbanChecklistOnCard}
              </ToggleChip>
            )}
          </div>

          <div className="grid gap-1.5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t.checklist}</p>
            {(local.checklist ?? []).map(item => (
              <ChecklistItem key={item.id} item={item} onChange={updateItem} onDelete={() => deleteItem(item.id)} />
            ))}
            <button type="button" onClick={addChecklistItem}
              className="flex h-9 w-fit items-center gap-1.5 rounded-full px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
              <Plus className="h-4 w-4" /> {t.addItem}
            </button>
          </div>

          <div className="flex justify-end pt-1">
            <Button onClick={save}>{t.save}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
