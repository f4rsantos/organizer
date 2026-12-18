import { useEffect, useMemo, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { NoteTableKit } from './extensions/NoteTable'
import { TaskList } from '@tiptap/extension-task-list'
import { TaskItem } from '@tiptap/extension-task-item'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import { useStore } from '@/store/useStore'
import { useStrings } from '@/lib/strings'
import { lowlight } from './lowlight'
import { MathSolve } from './extensions/MathSolve'
import { MathGraph } from './extensions/MathGraph'
import { TaskMention } from './extensions/TaskMention'
import { CollabPlugins } from './extensions/CollabPlugins'
import { EditorToolbar } from './EditorToolbar'
import { TableControls } from './TableControls'
import { useTaskMention } from './useTaskMention'
import { TaskMentionPopup } from '../TaskMentionPopup'
import { EmptyLineHint } from './extensions/EmptyLineHint'
import { TextAlign } from './extensions/TextAlign'
import { useSlashMenu } from './useSlashMenu'
import { SlashMenu } from './SlashMenu'
import { buildSlashCommands } from './slashCommandItems'
import { SelectionBubble } from './SelectionBubble'
import { LinkDialog } from './LinkDialog'
import { BlockFontSize, fontSizeRuns } from './extensions/BlockFontSize'
import { paperTileImage } from '@/lib/notes/paper'
import { dominantFontSize, ruledLine } from '@/lib/notes/ruling'
import { cn } from '@/lib/utils'

const CODE_TAB_SIZE = 2

const SAVE_DEBOUNCE_MS = 400
const EMPTY = []

function paperStyle(image, writingSize) {
  const { spacing, offset } = ruledLine(writingSize)
  return { '--note-paper': image, '--note-line': `${spacing}px`, '--note-rule-offset': `${offset}px` }
}

export function RichNoteEditor({ note, collabPlugins = null, editable = true, lead = null }) {
  if (note.sharedMeta?.remote && !collabPlugins) return lead
  return <NoteEditorSurface note={note} collabPlugins={collabPlugins} editable={editable} lead={lead} />
}

function NoteEditorSurface({ note, collabPlugins, editable, lead }) {
  const lang = useStore(s => s.lang ?? 'en')
  const t = useStrings(lang)
  const updateNote = useStore(s => s.updateNote)
  const mathEnabled = useStore(s => s.settings?.notesMathEnabled ?? false)
  const solveEquations = useStore(s => s.settings?.notesMathSolveEquations ?? true)
  const selectionGraph = useStore(s => s.settings?.notesMathSelectionGraph ?? true)
  const stepByStep = useStore(s => s.settings?.notesMathStepByStep ?? true)
  const tasks = useStore(s => s.tasks ?? EMPTY)
  const saveTimer = useRef(null)
  const pendingSave = useRef(false)
  const savedDocRef = useRef(note.doc)
  const scrollRef = useRef(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const slashCommands = useMemo(() => buildSlashCommands(t), [t])

  const collaborative = Boolean(collabPlugins)

  const extensions = useMemo(() => [
    StarterKit.configure({
      codeBlock: false,
      ...(collaborative ? { undoRedo: false } : {}),
      link: { openOnClick: false, autolink: true, HTMLAttributes: { class: 'text-primary underline' } },
    }),
    TextStyleKit,
    BlockFontSize,
    TextAlign,
    NoteTableKit,
    TaskList,
    TaskItem.configure({ nested: true }),
    CodeBlockLowlight.configure({ lowlight, enableTabIndentation: true, tabSize: CODE_TAB_SIZE }),
    TaskMention,
    MathGraph,
    EmptyLineHint.configure({ documentHint: t.notesBody, lineHint: t.notesSlashHint }),
    ...(mathEnabled ? [MathSolve.configure({ solveEquations, selectionGraph, stepByStep })] : []),
    ...(collabPlugins ? [CollabPlugins.configure({ plugins: collabPlugins })] : []),
  ], [mathEnabled, solveEquations, selectionGraph, stepByStep, collaborative, collabPlugins, t.notesBody, t.notesSlashHint])

  const mentionRef = useRef(null)
  const slashRef = useRef(null)

  const editor = useEditor({
    extensions,
    editable,
    ...(collaborative ? {} : { content: note.doc ?? undefined }),
    editorProps: {
      attributes: {
        class: 'tiptap-note focus:outline-none min-h-full',
        'aria-label': t.notesBody,
      },
      handleKeyDown: (_view, event) => Boolean(mentionRef.current?.handleKeyDown(event) || slashRef.current?.handleKeyDown(event)),
    },
    onUpdate: ({ editor: instance }) => {
      mentionRef.current?.refresh()
      slashRef.current?.refresh()
      if (collaborative) return
      pendingSave.current = true
      clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        pendingSave.current = false
        const doc = instance.getJSON()
        savedDocRef.current = doc
        updateNote(note.id, { doc, body: instance.getText() })
      }, SAVE_DEBOUNCE_MS)
    },
  }, [note.id, extensions])

  const mention = useTaskMention(editor, tasks)
  const slashMenu = useSlashMenu(editor, slashCommands)

  useEffect(() => {
    mentionRef.current = mention
  }, [mention])

  useEffect(() => {
    slashRef.current = slashMenu
  }, [slashMenu])

  useEffect(() => () => clearTimeout(saveTimer.current), [])

  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    editor.setEditable(editable)
  }, [editor, editable])

  useEffect(() => {
    if (!editor || editor.isDestroyed || collaborative) return
    if (note.doc === savedDocRef.current || pendingSave.current) return
    savedDocRef.current = note.doc
    if (JSON.stringify(note.doc ?? null) === JSON.stringify(editor.getJSON())) return
    editor.commands.setContent(note.doc ?? '', { emitUpdate: false })
  }, [editor, note.doc, collaborative])

  useEffect(() => {
    if (!editor || collaborative) return
    return () => {
      clearTimeout(saveTimer.current)
      if (!pendingSave.current || editor.isDestroyed) return
      pendingSave.current = false
      const doc = editor.getJSON()
      savedDocRef.current = doc
      updateNote(note.id, { doc, body: editor.getText() })
    }
  }, [editor, note.id, updateNote, collaborative])

  const paperImage = paperTileImage(note.paper)
  const writingSize = useEditorState({
    editor,
    selector: ({ editor: instance }) => (instance ? dominantFontSize(fontSizeRuns(instance.state.doc)) : null),
  })

  if (!editor) return null

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <EditorToolbar editor={editor} t={t} lang={lang} onOpenLink={() => setLinkOpen(true)} />
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          className="h-full overflow-x-hidden overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-1 pb-24 md:px-6">
            {lead}
            <EditorContent editor={editor} style={paperImage ? paperStyle(paperImage, writingSize) : undefined}
              className={cn('flex-1 text-[15px] leading-relaxed', paperImage && 'note-ruled')} />
          </div>
        </div>
        <TableControls editor={editor} scrollRef={scrollRef} t={t} />
        {mention.mention && (
          <TaskMentionPopup
            tasks={mention.matches}
            activeIndex={mention.activeIndex}
            onSelect={mention.select}
            onHover={mention.setActiveIndex}
            emptyLabel={t.notesMentionNoResults}
            coords={mention.mention.coords}
          />
        )}
        {slashMenu.slash && (
          <SlashMenu
            commands={slashMenu.matches}
            activeIndex={slashMenu.activeIndex}
            onSelect={slashMenu.select}
            onHover={slashMenu.setActiveIndex}
            emptyLabel={t.notesSlashEmpty}
            coords={slashMenu.slash.coords}
          />
        )}
        <SelectionBubble editor={editor} t={t} onOpenLink={() => setLinkOpen(true)} />
        <LinkDialog editor={editor} open={linkOpen} onOpenChange={setLinkOpen} t={t} />
      </div>
    </div>
  )
}
