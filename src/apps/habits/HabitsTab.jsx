import { useMemo, useState } from 'react'
import { PageHeading } from '@/components/common/PageHeading'
import { Target } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { useIsDesktopLayout } from '@/hooks/useIsDesktopLayout'
import { EmptyState } from '@/components/common/EmptyState'
import { FloatingAddButton } from '@/components/common/FloatingAddButton'
import { fireConfetti } from '@/lib/confetti'
import { useExitingValue } from '@/hooks/useExitingValue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import {
  currentPeriodKey,
  habitCompletion,
  habitPeriods,
  habitStreak,
  habitStrip,
  isCheckedIn,
  isRescue,
} from '@/lib/habits'
import { habitMessage, messageSeed } from '@/lib/habitMessages'
import { HabitCard } from './HabitCard'
import { HabitFormDialog } from './HabitFormDialog'
import { HabitNoteDialog } from './HabitNoteDialog'
import { HabitHistory } from './HabitHistory'
import { HeaderBell } from '@/components/notifications/ConnectedNotificationBell'

function celebrationFor(habit, t, now) {
  const periodKey = currentPeriodKey(habit, now)
  const streak = habitStreak(habit, now)
  return habitMessage({
    t,
    tone: habit.tone ?? 'warm',
    customMessage: habit.customMessage,
    streak: streak.current,
    total: streak.total,
    rescued: isRescue(habit, now),
    seed: messageSeed(habit.id, periodKey),
  })
}

function HistoryPanel({ habit, t, now }) {
  return (
    <HabitHistory habit={habit} periods={habitPeriods(habit, now)} completion={habitCompletion(habit, now)} t={t} />
  )
}

export function HabitsTab() {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const habits = useStore(s => s.habits ?? [])
  const addHabit = useStore(s => s.addHabit)
  const updateHabit = useStore(s => s.updateHabit)
  const deleteHabit = useStore(s => s.deleteHabit)
  const checkInHabit = useStore(s => s.checkInHabit)
  const undoHabitCheckIn = useStore(s => s.undoHabitCheckIn)
  const isDesktop = useIsDesktopLayout()

  const [selectedId, setSelectedId] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState(null)
  const [noteFor, setNoteFor] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const formSession = useMemo(
    () => (formOpen ? { key: editingHabit?.id ?? 'new', habit: editingHabit } : null),
    [formOpen, editingHabit],
  )
  const shownForm = useExitingValue(formSession)
  const shownNote = useExitingValue(noteFor)
  const [celebratedId, setCelebratedId] = useState(null)

  const now = new Date()
  const selected = habits.find(h => h.id === selectedId) ?? habits[0] ?? null

  const commitCheckIn = (habit, note) => {
    const periodKey = currentPeriodKey(habit, now)
    if (!periodKey) return
    checkInHabit(habit.id, periodKey, note)
    setCelebratedId(habit.id)
    void fireConfetti()
  }

  const toggle = habit => {
    const periodKey = currentPeriodKey(habit, now)
    if (!periodKey) return
    if (isCheckedIn(habit, periodKey)) {
      undoHabitCheckIn(habit.id, periodKey)
      if (celebratedId === habit.id) setCelebratedId(null)
      return
    }
    if (habit.requireNote) { setNoteFor(habit); return }
    commitCheckIn(habit, '')
  }

  const showHistory = habit => {
    setSelectedId(habit.id)
    if (!isDesktop) setHistoryOpen(true)
  }

  const handleSubmit = data => {
    if (editingHabit) {
      updateHabit(editingHabit.id, data)
      return
    }
    addHabit(data)
  }

  const openAdd = () => { setEditingHabit(null); setFormOpen(true) }
  const openEdit = habit => { setEditingHabit(habit); setFormOpen(true) }

  const messageFor = habit => {
    if (habit.id !== celebratedId) return ''
    if (!isCheckedIn(habit, currentPeriodKey(habit, now))) return ''
    return celebrationFor(habit, t, now)
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-6 pb-4 md:px-8 md:pt-10">
        <PageHeading title={t.habits} />
        <HeaderBell />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-24 md:px-8 md:pb-8">
        {habits.length === 0 ? (
          <EmptyState icon={Target} title={t.habitsEmpty} className="h-full"
            action={<Button size="sm" onClick={openAdd}>{t.habitAdd}</Button>} />
        ) : (
          <div className="grid items-start gap-4 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
            <div className="grid gap-3">
              {habits.map(habit => (
                <HabitCard key={habit.id} habit={habit} t={t}
                  strip={habitStrip(habit, now)}
                  streak={habitStreak(habit, now).current}
                  message={messageFor(habit)}
                  selected={isDesktop && habit.id === selected?.id}
                  onToggle={() => toggle(habit)}
                  onHistory={() => showHistory(habit)}
                  onEdit={() => openEdit(habit)}
                  onDelete={() => setDeletingId(habit.id)} />
              ))}
            </div>
            {isDesktop && selected && (
              <section className="rounded-3xl bg-card p-5">
                <h2 className="text-sm font-semibold">{selected.title}</h2>
                <HistoryPanel habit={selected} t={t} now={now} />
              </section>
            )}
          </div>
        )}
      </div>

      {habits.length > 0 && (
        <FloatingAddButton label={t.habitAdd} dockFor="habits" onClick={openAdd}
          className="absolute right-4 bottom-4 z-20 md:right-6 md:bottom-6" />
      )}

      {!isDesktop && selected && (
        <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>{selected.title}</DialogTitle></DialogHeader>
            <HistoryPanel habit={selected} t={t} now={now} />
          </DialogContent>
        </Dialog>
      )}
      {shownForm.value && (
        <HabitFormDialog key={shownForm.value.key} open={shownForm.open} onOpenChange={setFormOpen}
          onOpenChangeComplete={shownForm.onExitComplete}
          habit={shownForm.value.habit} onSubmit={handleSubmit} t={t} />
      )}
      {shownNote.value && (
        <HabitNoteDialog open={shownNote.open} onOpenChange={open => { if (!open) setNoteFor(null) }}
          onOpenChangeComplete={shownNote.onExitComplete}
          onSubmit={note => { commitCheckIn(shownNote.value, note); setNoteFor(null) }} t={t} />
      )}
      <ConfirmDialog open={deletingId !== null} onOpenChange={open => { if (!open) setDeletingId(null) }}
        title={t.habitDeleteTitle} description={t.habitDeleteDesc}
        onConfirm={() => deletingId && deleteHabit(deletingId)} />
    </div>
  )
}
