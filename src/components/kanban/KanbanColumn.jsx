import { useMemo, useState } from 'react'
import { useDroppable, useDndContext } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ChevronDown, ChevronRight, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { useIsDesktopLayout } from '@/hooks/useIsDesktopLayout'
import { KanbanCard } from './KanbanCard'
import { CardDetailDialog } from './CardDetailDialog'
import { computeCardGroups, cardsInGroup } from '@/lib/kanbanGrouping'

function DividerLine({ label }) {
  return (
    <div className="flex items-center gap-2 py-1">
      <div className="flex-1 h-px bg-border" />
      {label && <span className="text-[10px] text-muted-foreground shrink-0">{label}</span>}
      <div className="flex-1 h-px bg-border" />
    </div>
  )
}

export function KanbanColumn({ col, cards, semId, prevColumnId = null, nextColumnId = null, doneColumnId = null, localBoard, boardGroups = null }) {
  const [draft, setDraft] = useState(null)
  const [collapsed, setCollapsed] = useState(false)
  const addCard = useStore(s => s.addKanbanCard)
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const separateByTeam = useStore(s => s.settings?.kanbanSeparateByTeam ?? true)
  const separateByClass = useStore(s => s.settings?.kanbanSeparateByClass ?? false)
  const runtimeTeams = useStore(s => s.collabRuntime?.teams ?? {})
  const { setNodeRef, isOver } = useDroppable({ id: col.id })
  const isDesktop = useIsDesktopLayout()
  const { over } = useDndContext()
  const isOverColumn = isOver || (over?.id != null && cards.some(c => c.id === over.id))

  const personalLabel = t.collabPersonal ?? 'Personal'

  const ownGroupDescriptors = useMemo(
    () => computeCardGroups(cards, separateByTeam, separateByClass, runtimeTeams, personalLabel),
    [cards, separateByTeam, separateByClass, runtimeTeams, personalLabel],
  )
  const isBanded = isDesktop && Boolean(boardGroups) && boardGroups.length > 1
  const groupDescriptors = isBanded ? boardGroups : ownGroupDescriptors
  const groups = useMemo(
    () => groupDescriptors.map(group => ({ ...group, cards: cardsInGroup(cards, group) })),
    [groupDescriptors, cards],
  )

  const openDraft = () => setDraft({ title: '', columnId: col.id, order: cards.length, checklist: [] })
  const saveDraft = card => {
    const title = card.title?.trim()
    if (!title) return
    addCard(semId, { ...card, title, columnId: col.id, order: cards.length })
  }

  return (
    <div ref={setNodeRef}
      className={cn('relative flex w-full md:min-w-60 shrink-0 flex-col gap-2 rounded-3xl p-2.5 transition-colors',
        isBanded ? 'md:grid md:[grid-row:1/-1] md:[grid-template-rows:subgrid] md:gap-0' : 'md:flex-1 md:h-full',
        isOverColumn ? 'bg-accent/60 ring-2 ring-inset ring-primary' : 'bg-board')}>
      <button type="button" onClick={() => setCollapsed(v => !v)}
        className={cn('flex items-center justify-between px-1 shrink-0 md:cursor-default', isBanded && 'md:pb-1')}
        style={isBanded ? { gridRow: 1 } : undefined}>
        <span className="flex items-center gap-1.5">
          <span className="md:hidden text-muted-foreground">
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
          <h3 className="text-sm font-semibold">{col.title}</h3>
        </span>
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-card px-1.5 text-[11px] font-medium tabular-nums text-muted-foreground">{cards.length}</span>
      </button>
      {!collapsed && (
        <>
          <div
            className={isBanded ? 'contents' : 'flex flex-col gap-2 md:flex-1 md:overflow-y-auto'}
          >
            <SortableContext items={cards.map(c => c.id)} strategy={verticalListSortingStrategy}>
              {groups.map((group, gi) => (
                isBanded
                  ? (
                    <div key={group.key} className="contents">
                      <div style={{ gridRow: gi * 2 + 2 }}>
                        <DividerLine label={group.label} />
                      </div>
                      <div style={{ gridRow: gi * 2 + 3 }} className="flex flex-col gap-2 min-h-2 pb-2">
                        {group.cards.map(card => (
                          <KanbanCard
                            key={card.id}
                            card={card}
                            semId={semId}
                            prevColumnId={prevColumnId}
                            nextColumnId={nextColumnId}
                            doneColumnId={doneColumnId}
                            localBoard={localBoard}
                          />
                        ))}
                      </div>
                    </div>
                  )
                  : (
                    <div key={group.key}>
                      {(gi > 0 || group.label) && <DividerLine label={group.label} />}
                      <div className="flex flex-col gap-2">
                        {group.cards.map(card => (
                          <KanbanCard
                            key={card.id}
                            card={card}
                            semId={semId}
                            prevColumnId={prevColumnId}
                            nextColumnId={nextColumnId}
                            doneColumnId={doneColumnId}
                            localBoard={localBoard}
                          />
                        ))}
                      </div>
                    </div>
                  )
              ))}
            </SortableContext>
          </div>
          <button type="button" onClick={openDraft} style={isBanded ? { gridRow: -1 } : undefined}
            className={cn('flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-2xl text-sm font-medium text-muted-foreground transition-[background-color,color,transform] duration-(--dur-snappy) ease-(--spring-snappy) hover:bg-card hover:text-foreground active:scale-[0.98]', isBanded && 'md:self-end')}>
            <Plus className="h-4 w-4" /> {t.addCard}
          </button>
        </>
      )}
      <CardDetailDialog open={Boolean(draft)} onOpenChange={open => { if (!open) setDraft(null) }}
        card={draft} semId={semId} title={t.addCard} onSave={saveDraft} />
    </div>
  )
}
