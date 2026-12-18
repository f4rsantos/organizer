import { useState } from 'react'
import { Plus } from 'lucide-react'
import { FloatingAddButton } from '@/components/common/FloatingAddButton'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { CardDetailDialog } from './CardDetailDialog'

function InlinePlus({ label, onClick }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}
      className="grid h-6 w-6 place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-(--dur-snappy) ease-(--spring-snappy) hover:bg-card hover:text-foreground active:scale-90">
      <Plus className="h-4 w-4" />
    </button>
  )
}

export function AddCardButton({ semId, columnId, order, columnTitle = null, floating = false, className }) {
  const [draft, setDraft] = useState(null)
  const addCard = useStore(s => s.addKanbanCard)
  const t = useStrings(useStore(s => s.lang ?? 'en'))
  const label = columnTitle ? `${t.addCard} · ${columnTitle}` : t.addCard

  const open = () => {
    if (!columnId) return
    setDraft({ title: '', columnId, order, checklist: [] })
  }
  const save = card => {
    const title = card.title?.trim()
    if (!title) return
    addCard(semId, { ...card, title, columnId, order })
  }

  return (
    <>
      {floating
        ? <FloatingAddButton label={t.addCard} className={className} dockFor="kanban" onClick={open} />
        : <InlinePlus label={label} onClick={open} />}
      <CardDetailDialog open={Boolean(draft)} onOpenChange={next => { if (!next) setDraft(null) }}
        card={draft} semId={semId} title={t.addCard} onSave={save} />
    </>
  )
}
