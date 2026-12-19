import { useEditorState } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import { CellSelection } from '@tiptap/pm/tables'
import { Bold, Italic, Strikethrough, Code, Link2, Link2Off } from 'lucide-react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ToolButton } from './toolbar/ToolbarControls'

function shouldShowBubble({ editor, state }) {
  const { selection } = state
  if (selection.empty || selection instanceof CellSelection) return false
  if (!editor.isEditable || editor.isActive('codeBlock')) return false
  return state.doc.textBetween(selection.from, selection.to).trim().length > 0
}

export function SelectionBubble({ editor, t, onOpenLink }) {
  const marks = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      bold: instance.isActive('bold'),
      italic: instance.isActive('italic'),
      strike: instance.isActive('strike'),
      code: instance.isActive('code'),
      link: instance.isActive('link'),
    }),
  })
  const chain = () => editor.chain().focus()

  return (
    <BubbleMenu editor={editor} shouldShow={shouldShowBubble} options={{ placement: 'top', offset: 8 }}
      className="z-30 flex items-center gap-0.5 rounded-full bg-popover p-1 shadow-xl ring-1 ring-foreground/5">
      <TooltipProvider>
      <ToolButton icon={Bold} label={t.notesBold} active={marks.bold} onClick={() => chain().toggleBold().run()} />
      <ToolButton icon={Italic} label={t.notesItalic} active={marks.italic} onClick={() => chain().toggleItalic().run()} />
      <ToolButton icon={Strikethrough} label={t.notesStrike} active={marks.strike} onClick={() => chain().toggleStrike().run()} />
      <ToolButton icon={Code} label={t.notesInlineCode} active={marks.code} onClick={() => chain().toggleCode().run()} />
      <span className="mx-0.5 h-4 w-px bg-border" />
      {marks.link
        ? <ToolButton icon={Link2Off} label={t.notesRemoveLink} active onClick={() => chain().unsetLink().run()} />
        : <ToolButton icon={Link2} label={t.notesAddLink} onClick={onOpenLink} />}
      </TooltipProvider>
    </BubbleMenu>
  )
}
