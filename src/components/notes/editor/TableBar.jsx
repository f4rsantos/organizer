import {
  BetweenHorizontalStart, BetweenHorizontalEnd, BetweenVerticalStart, BetweenVerticalEnd,
  PanelTop, TableCellsMerge, TableCellsSplit, MoreHorizontal, Rows3, Columns3, Trash2,
} from 'lucide-react'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ToolButton } from './toolbar/ToolbarControls'

const BAR_HEIGHT = 40
const BAR_GAP = 8

function Divider() {
  return <span className="mx-0.5 h-4 w-px bg-border" />
}

export function TableBar({ editor, t, top, left }) {
  const chain = () => editor.chain().focus()
  const canMerge = editor.can().mergeCells()
  const canSplit = editor.can().splitCell()
  const headerRow = editor.isActive('tableHeader')

  return (
    <div
      className="pointer-events-auto absolute z-20 flex items-center gap-0.5 rounded-full bg-popover p-1 shadow-xl ring-1 ring-foreground/5 animate-in fade-in-0 zoom-in-95 duration-(--dur-snappy) ease-(--spring-snappy)"
      style={{ top: Math.max(0, top - BAR_HEIGHT - BAR_GAP), left }}>
      <TooltipProvider>
      <ToolButton icon={BetweenHorizontalStart} label={t.notesTableRowAbove} onClick={() => chain().addRowBefore().run()} />
      <ToolButton icon={BetweenHorizontalEnd} label={t.notesTableRowBelow} onClick={() => chain().addRowAfter().run()} />
      <Divider />
      <ToolButton icon={BetweenVerticalStart} label={t.notesTableColumnLeft} onClick={() => chain().addColumnBefore().run()} />
      <ToolButton icon={BetweenVerticalEnd} label={t.notesTableColumnRight} onClick={() => chain().addColumnAfter().run()} />
      <Divider />
      <ToolButton icon={PanelTop} label={t.notesTableHeaderRow} active={headerRow} onClick={() => chain().toggleHeaderRow().run()} />
      {canSplit
        ? <ToolButton icon={TableCellsSplit} label={t.notesTableSplit} onClick={() => chain().splitCell().run()} />
        : <ToolButton icon={TableCellsMerge} label={t.notesTableMerge} disabled={!canMerge} onClick={() => chain().mergeCells().run()} />}
      <Menu>
        <MenuTrigger render={
          <button type="button" aria-label={t.moreActions}
            onMouseDown={event => event.preventDefault()}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground" />
        }>
          <MoreHorizontal className="h-4 w-4" />
        </MenuTrigger>
        <MenuContent>
          <MenuItem icon={Rows3} onClick={() => chain().deleteRow().run()}>{t.notesTableDeleteRow}</MenuItem>
          <MenuItem icon={Columns3} onClick={() => chain().deleteColumn().run()}>{t.notesTableDeleteColumn}</MenuItem>
          <MenuSeparator />
          <MenuItem icon={Trash2} danger onClick={() => chain().deleteTable().run()}>{t.notesTableDelete}</MenuItem>
        </MenuContent>
      </Menu>
      </TooltipProvider>
    </div>
  )
}
