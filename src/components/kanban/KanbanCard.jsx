import { useMemo, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowRight, ListChecks, MoreHorizontal } from "lucide-react";
import { useSwipeRow } from "@/hooks/useSwipeRow";
import { SwipeReveal } from "@/components/common/SwipeReveal";
import { initialsOf } from "@/lib/initials";
import { CardActionsMenu } from "./CardActionsMenu";
import { undoToasts } from "@/lib/undoToast";
import { useCompactActions } from "@/hooks/useCompactActions";
import { useStore } from "@/store/useStore";
import { CardDetailDialog } from "./CardDetailDialog";
import { cn } from "@/lib/utils";
import { fireConfetti } from "@/lib/confetti";
import { Checkbox } from "@/components/ui/checkbox";
import { useStrings } from "@/lib/strings";
import { useCollabActions } from "@/hooks/useCollabActions";
import { ShareToTeamDialog } from "@/components/collab/ShareToTeamDialog";
import { formatDueDate } from "@/lib/dueDate";
import { getMemberColor, getMemberList, getMemberDisplayName } from "@/lib/collab/teamColors";
import { useTeamUserId, entityTeamId } from "@/hooks/useTeamIdentity";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

export function KanbanCard({
  card,
  semId,
  prevColumnId = null,
  nextColumnId = null,
  doneColumnId = null,
  localBoard,
}) {
  const [detailOpen, setDetailOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareTeamId, setShareTeamId] = useState("");
  const restoreTask = useStore((s) => s.restoreTask);
  const compactActions = useCompactActions();
  const deleteCard = useStore((s) => s.deleteKanbanCard);
  const moveCard = useStore((s) => s.moveKanbanCard);
  const updateCard = useStore((s) => s.updateKanbanCard);
  const checklistPreviewMode = useStore(
    (s) =>
      s.settings?.kanbanChecklistPreviewMode ??
      (s.settings?.kanbanShowChecklistInline ? "all" : "none"),
  );
  const classes = useStore((s) => s.classes ?? []);
  const lang = useStore((s) => s.lang ?? "en");
  const t = useStrings(lang);
  const teamUserId = useTeamUserId();
  const userId = teamUserId(entityTeamId(card));
  const {
    teams,
    getTeamName,
    shareKanbanCardToTeam,
    moveSharedCard,
    updateSharedCard,
    deleteSharedCard,
  } = useCollabActions();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id });

  const isSharedRemote = !!card?.sharedMeta?.remote;
  const sharedTeamId = card?.sharedMeta?.teamId;
  const sharedCardId = card?.sharedMeta?.sharedCardId;
  const isBackedBySharedTask = !isSharedRemote && !!card?.sharedRef?.teamId;
  const sharedBadgeText = useMemo(() => {
    const teamId = card?.sharedMeta?.teamId ?? card?.sharedRef?.teamId;
    if (!teamId) return null;
    return getTeamName(teamId) ?? "shared";
  }, [card?.sharedMeta?.teamId, card?.sharedRef?.teamId, getTeamName]);

  const runtimeTeams = useStore((s) => s.collabRuntime?.teams ?? {});
  const assigneeBadge = useMemo(() => {
    if (!card.assigneeUserId) return null;
    const teamId = card.sharedMeta?.teamId ?? card.sharedRef?.teamId;
    if (!teamId) return null;
    const team = runtimeTeams[teamId];
    const members = team?.members ?? {};
    const member = members[card.assigneeUserId];
    if (!member) return null;
    return {
      alias: getMemberDisplayName({ ...member, userId: card.assigneeUserId }, userId, t),
      color: getMemberColor(members, card.assigneeUserId),
    };
  }, [card.assigneeUserId, card.sharedMeta?.teamId, card.sharedRef?.teamId, runtimeTeams, userId, t]);

  const cardTeamId = card?.sharedMeta?.teamId ?? card?.sharedRef?.teamId ?? null;
  const assignableMembers = useMemo(() => {
    if (!cardTeamId) return [];
    return getMemberList(runtimeTeams[cardTeamId]);
  }, [cardTeamId, runtimeTeams]);
  const showUnassignedPill =
    !card.assigneeUserId && !!cardTeamId && assignableMembers.length > 0;

  const canShareCard =
    !isSharedRemote && !isBackedBySharedTask && teams.length > 0;

  const style = { transform: CSS.Transform.toString(transform), transition };
  const checklist = card.checklist ?? [];
  const showChecklistInline =
    card?.checklistPreview === true ||
    checklistPreviewMode === "all" ||
    (checklistPreviewMode === "card" && card?.checklistPreview === true);

  const classBadgeText = useMemo(() => {
    const fallback =
      typeof card?.className === "string" ? card.className.trim() : "";
    if (fallback) return fallback;
    if (!card?.classId) return null;
    const semClasses = classes.filter((cls) => cls?.semesterId === semId);
    return semClasses.find((cls) => cls.id === card.classId)?.name ?? null;
  }, [card, classes, semId]);

  const toggleChecklistItem = async (itemId, done) => {
    const patch = {
      checklist: checklist.map((item) =>
        item.id === itemId ? { ...item, done } : item,
      ),
    };
    if (isSharedRemote) {
      await updateSharedCard({ teamId: sharedTeamId, sharedCardId, patch });
      return;
    }
    updateCard(semId, card.id, patch);
  };

  const handleMoveLeft = async () => {
    if (!prevColumnId) return;
    if (isSharedRemote) {
      await moveSharedCard({
        teamId: sharedTeamId,
        sharedCardId,
        targetColumnId: prevColumnId,
      });
      return;
    }
    moveCard(semId, card.id, prevColumnId);
  };

  const handleMoveRight = async () => {
    if (!nextColumnId) return;
    if (nextColumnId === doneColumnId && card.columnId !== doneColumnId)
      fireConfetti();
    if (isSharedRemote) {
      await moveSharedCard({
        teamId: sharedTeamId,
        sharedCardId,
        targetColumnId: nextColumnId,
      });
      return;
    }
    moveCard(semId, card.id, nextColumnId);
  };

  const handleDelete = async () => {
    if (isSharedRemote) {
      await deleteSharedCard({ teamId: sharedTeamId, sharedCardId });
      return;
    }
    const tasks = useStore.getState().tasks;
    const index = tasks.findIndex((item) => item.id === card.id);
    const snapshot = tasks[index];
    deleteCard(semId, card.id);
    if (snapshot) undoToasts.show({ message: t.cardDeleted, undo: () => restoreTask(snapshot, index) });
  };

  const handleSave = async (patch) => {
    if (isSharedRemote) {
      await updateSharedCard({ teamId: sharedTeamId, sharedCardId, patch });
      return;
    }
    updateCard(semId, card.id, patch);
  };

  const handleShare = async () => {
    if (!shareTeamId) return;
    await shareKanbanCardToTeam({
      card,
      teamId: shareTeamId,
      semId,
      localBoard,
    });
    setShareOpen(false);
    setShareTeamId("");
  };

  const openShare = async () => {
    if (!canShareCard) return;
    if (teams.length === 1) {
      await shareKanbanCardToTeam({
        card,
        teamId: teams[0].teamId,
        semId,
        localBoard,
      });
      return;
    }
    setShareOpen(true);
  };

  const swipe = useSwipeRow({
    onComplete: nextColumnId ? handleMoveRight : null,
    onMore: () => setMenuOpen(true),
    enabled: compactActions && !isDragging,
  });

  const handleCardClick = (e) => {
    if (swipe.swiped()) return;
    if (e.target.closest?.("button, input, textarea, a, select, [role='checkbox'], [role='menuitem'], [contenteditable]")) return;
    setDetailOpen(true);
  };

  const isDone = card.done || (doneColumnId && card.columnId === doneColumnId);
  const checklistDone = checklist.filter((i) => i.done).length;
  const classLabel = [classBadgeText, sharedBadgeText].filter(Boolean).join(" · ");
  const dueLabel = card.dueDate ? formatDueDate(card.dueDate) : null;
  const classColor = classes.find((cls) => cls.id === card.classId)?.color ?? null;

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        data-swipe-ignore={compactActions ? "" : undefined}
        className={cn(
          "relative overflow-hidden rounded-2xl outline-offset-2 has-[[data-own-focus]:focus-visible]:outline-2 has-[[data-own-focus]:focus-visible]:outline-(--focus-ring)",
          isDragging && "opacity-40",
        )}
      >
      <SwipeReveal swipe={swipe} completeIcon={ArrowRight} moreIcon={MoreHorizontal} />
      <div
        onClick={handleCardClick}
        {...swipe.handlers}
        style={swipe.style}
        className={cn(
          "group relative cursor-pointer space-y-1.5 rounded-2xl bg-card p-3.5 select-none",
          swipe.dragging
            ? "transition-none"
            : "transition-[background-color,transform] duration-(--dur-liquid) ease-(--spring-liquid) motion-reduce:transition-none",
          !swipe.side && "hover:bg-card/70",
        )}
      >
        <div
          {...attributes}
          {...listeners}
          aria-hidden="true"
          data-own-focus=""
          className="absolute left-1/4 top-0 z-0 h-full w-1/2 cursor-grab touch-pan-y outline-none active:cursor-grabbing"
        />
        <div className="flex items-start gap-2">
          <p className={cn("flex-1 text-sm font-semibold leading-snug", isDone && "font-normal text-ink-subtle line-through")}>
            {card.title || "Untitled"}
          </p>
          <div className="relative z-10" onPointerDown={(e) => e.stopPropagation()}>
            <CardActionsMenu
              t={t}
              onEdit={() => setDetailOpen(true)}
              alwaysVisible={compactActions}
              open={menuOpen}
              onOpenChange={setMenuOpen}
              onMoveLeft={prevColumnId ? handleMoveLeft : null}
              onMoveRight={nextColumnId ? handleMoveRight : null}
              onAddToTasks={!isSharedRemote && card.views?.list !== true
                ? () => updateCard(semId, card.id, { views: { ...card.views, list: true } })
                : null}
              onShare={canShareCard ? openShare : null}
              onDelete={handleDelete}
            />
          </div>
        </div>
        {checklist.length > 0 && !showChecklistInline && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ListChecks className="h-3.5 w-3.5 shrink-0" />
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
              <span className="block h-full rounded-full bg-primary transition-[width] duration-(--dur-spring) ease-(--spring)"
                style={{ width: `${(checklistDone / checklist.length) * 100}%` }} />
            </span>
            <span className="tabular-nums">{checklistDone}/{checklist.length}</span>
          </div>
        )}
        {(classLabel || dueLabel || assigneeBadge) && (
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            {classBadgeText && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: classColor ?? 'var(--muted-foreground)' }} />}
            <span className="min-w-0 truncate">{classLabel}</span>
            {assigneeBadge && (
              <span title={assigneeBadge.alias}
                className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full px-1 text-[10px] font-semibold text-foreground"
                style={{ backgroundColor: `color-mix(in oklch, ${assigneeBadge.color} 22%, transparent)` }}>
                {initialsOf(assigneeBadge.alias)}
              </span>
            )}
            {dueLabel && <span className="ml-auto shrink-0 tabular-nums">{dueLabel}</span>}
          </div>
        )}
        {showUnassignedPill && (
          <div className="flex">
            {showUnassignedPill && (
              <Select
                value="__none__"
                onValueChange={(value) => {
                  if (value === "__none__") return;
                  handleSave({ assigneeUserId: value });
                }}
              >
                <SelectTrigger
                  className="relative z-10 !h-5 rounded-full border border-dashed border-foreground/40 !bg-transparent px-2 py-0 text-xs font-medium text-foreground/70 gap-1 hover:text-foreground hover:border-foreground/60"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <span className="h-2 w-2 rounded-full border border-dashed border-current shrink-0" />
                  <span className="truncate">
                    {t.collabUnassigned ?? "Unassigned"}
                  </span>
                </SelectTrigger>
                <SelectContent onPointerDown={(e) => e.stopPropagation()}>
                  {assignableMembers.map((member) => (
                    <SelectItem key={member.userId} value={member.userId}>
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: member.color }}
                        />
                        {getMemberDisplayName(member, userId, t)}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        )}
        {showChecklistInline && checklist.length > 0 && (
          <div
            className="space-y-1.5 pt-1"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {checklist.map((item) => (
              <div key={item.id} className="flex items-center gap-2">
                <Checkbox
                  checked={item.done}
                  onCheckedChange={(done) =>
                    toggleChecklistItem(item.id, done === true)
                  }
                />
                <span
                  className={cn(
                    "text-xs leading-snug",
                    item.done && "line-through text-muted-foreground",
                  )}
                >
                  {item.text || "-"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
      <CardDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        card={card}
        semId={semId}
        onSave={handleSave}
      />
      <ShareToTeamDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        title={t.collabShareCard}
        teams={teams}
        value={shareTeamId}
        onValueChange={setShareTeamId}
        onConfirm={handleShare}
      />
    </>
  );
}
