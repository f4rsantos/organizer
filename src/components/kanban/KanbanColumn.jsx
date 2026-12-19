import { useMemo, useState } from 'react'
import { useDroppable, useDndContext } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { useIsDesktopLayout } from '@/hooks/useIsDesktopLayout'
import { KanbanCard } from './KanbanCard'
import { AddCardButton } from './AddCardButton'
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
  const [collapsed, setCollapsed] = useState(false)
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

  return (
    <div ref={setNodeRef}
      className={cn('relative flex w-full md:min-w-60 shrink-0 flex-col gap-2 rounded-3xl p-2.5 transition-colors',
        isBanded ? 'md:grid md:[grid-row:1/-1] md:[grid-template-rows:subgrid] md:gap-0' : 'md:flex-1 md:h-full',
        isOverColumn ? 'bg-accent/60 ring-2 ring-inset ring-primary' : 'bg-board')}>
      <div className={cn('flex items-center justify-between px-1 shrink-0', isBanded && 'md:pb-1')}
        style={isBanded ? { gridRow: 1 } : undefined}>
        <button type="button" onClick={() => setCollapsed(v => !v)} className="flex items-center gap-1.5 md:cursor-default">
          <span className="md:hidden text-muted-foreground">
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
          <h3 className="text-sm font-semibold">{col.title}</h3>
        </button>
        <span className="flex items-center gap-1">
          <span className="min-w-5 text-center text-xs font-medium tabular-nums text-muted-foreground">{cards.length}</span>
          <AddCardButton semId={semId} columnId={col.id} order={cards.length} columnTitle={col.title} />
        </span>
      </div>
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
        </>
      )}
    </div>
  )
}
