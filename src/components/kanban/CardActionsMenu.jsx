import { ArrowLeft, ArrowRight, CheckSquare, MoreHorizontal, Pencil, Share2, Trash2 } from "lucide-react";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { cn } from "@/lib/utils";

export function CardActionsMenu({ t, open, onOpenChange, alwaysVisible, onEdit, onMoveLeft, onMoveRight, onAddToTasks, onShare, onDelete }) {
  return (
    <Menu open={open} onOpenChange={onOpenChange}>
      <MenuTrigger
        aria-label={t.moreActions}
        className={cn(
          "-my-1 -mr-1.5 grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-[opacity,background-color] hover:bg-secondary hover:text-foreground data-popup-open:bg-secondary data-popup-open:opacity-100",
          alwaysVisible ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
        )}
      >
        <MoreHorizontal className="h-4 w-4" />
      </MenuTrigger>
      <MenuContent>
        <MenuItem icon={Pencil} onClick={onEdit}>{t.editCard}</MenuItem>
        {onMoveLeft && <MenuItem icon={ArrowLeft} onClick={onMoveLeft}>{t.moveLeft}</MenuItem>}
        {onMoveRight && <MenuItem icon={ArrowRight} onClick={onMoveRight}>{t.moveRight}</MenuItem>}
        {onAddToTasks && <MenuItem icon={CheckSquare} onClick={onAddToTasks}>{t.addToTasks}</MenuItem>}
        {onShare && <MenuItem icon={Share2} onClick={onShare}>{t.collabShareCard}</MenuItem>}
        <MenuSeparator />
        <MenuItem icon={Trash2} danger onClick={onDelete}>{t.delete}</MenuItem>
      </MenuContent>
    </Menu>
  );
}
