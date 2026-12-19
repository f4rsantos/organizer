import { useEffect, useRef } from 'react'
import { useEditorState } from '@tiptap/react'
import {
  Bold, Italic, Underline, Strikethrough, Code, Heading1, Heading2, Heading3, Pilcrow, Quote, SquareCode,
  List, ListOrdered, ListChecks, Table as TableIcon, Link2, Link2Off, Minus, Undo2, Redo2, Mic,
  Baseline, Highlighter, AlignLeft, AlignCenter, AlignRight, AlignJustify, RemoveFormatting,
} from 'lucide-react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { PRESET_COLORS } from '@/lib/constants'
import { useSpeechInput } from '@/hooks/useSpeechInput'
import { formatShortcut } from '@/lib/shortcuts'
import { fontSizeInPx } from '@/lib/notes/fontSize'
import { BODY_SIZE_PX } from '@/lib/notes/ruling'
import { ToolButton, ToolbarDivider, ToolMenu, ToolMenuOption } from './toolbar/ToolbarControls'
import { ColorPopover } from './toolbar/ColorPopover'

const FONT_SIZES_PX = [12, 13, 15, 18, 20, 24, 30, 36]
const HIGHLIGHT_ALPHA = '40'
const HEX_LENGTH = 7
const TABLE_SIZE = { rows: 3, cols: 3, withHeaderRow: true }

const FONT_FAMILIES = [
  { id: 'sans', value: null, labelKey: 'notesFontSans' },
  { id: 'serif', value: 'ui-serif, Georgia, Cambria, serif', labelKey: 'notesFontSerif' },
  { id: 'mono', value: 'ui-monospace, SFMono-Regular, Menlo, monospace', labelKey: 'notesFontMono' },
]

const BLOCK_STYLES = [
  { id: 'paragraph', labelKey: 'notesText', icon: Pilcrow, isActive: e => e.isActive('paragraph'), apply: c => c.setParagraph() },
  { id: 'h1', labelKey: 'notesHeading1', icon: Heading1, isActive: e => e.isActive('heading', { level: 1 }), apply: c => c.setHeading({ level: 1 }) },
  { id: 'h2', labelKey: 'notesHeading2', icon: Heading2, isActive: e => e.isActive('heading', { level: 2 }), apply: c => c.setHeading({ level: 2 }) },
  { id: 'h3', labelKey: 'notesHeading3', icon: Heading3, isActive: e => e.isActive('heading', { level: 3 }), apply: c => c.setHeading({ level: 3 }) },
  { id: 'quote', labelKey: 'notesQuote', icon: Quote, isActive: e => e.isActive('blockquote'), apply: c => c.toggleBlockquote() },
  { id: 'code', labelKey: 'notesCodeBlock', icon: SquareCode, isActive: e => e.isActive('codeBlock'), apply: c => c.toggleCodeBlock() },
]

const ALIGNMENTS = [
  { id: 'left', labelKey: 'notesAlignLeft', icon: AlignLeft },
  { id: 'center', labelKey: 'notesAlignCenter', icon: AlignCenter },
  { id: 'right', labelKey: 'notesAlignRight', icon: AlignRight },
  { id: 'justify', labelKey: 'notesAlignJustify', icon: AlignJustify },
]

const TOOL_SHORTCUTS = {
  bold: { key: 'b', ctrl: true },
  italic: { key: 'i', ctrl: true },
  underline: { key: 'u', ctrl: true },
  strike: { key: 's', ctrl: true, shift: true },
  bulletList: { key: '8', ctrl: true, shift: true },
  orderedList: { key: '7', ctrl: true, shift: true },
  taskList: { key: '9', ctrl: true, shift: true },
  undo: { key: 'z', ctrl: true },
  redo: { key: 'z', ctrl: true, shift: true },
}

const shortcutLabel = id => formatShortcut(TOOL_SHORTCUTS[id])

function readToolbarState(editor) {
  const textStyle = editor.getAttributes('textStyle')
  const align = editor.getAttributes('paragraph').textAlign ?? editor.getAttributes('heading').textAlign ?? 'left'
  return {
    bold: editor.isActive('bold'),
    italic: editor.isActive('italic'),
    underline: editor.isActive('underline'),
    strike: editor.isActive('strike'),
    code: editor.isActive('code'),
    link: editor.isActive('link'),
    bulletList: editor.isActive('bulletList'),
    orderedList: editor.isActive('orderedList'),
    taskList: editor.isActive('taskList'),
    blockStyle: BLOCK_STYLES.find(style => style.isActive(editor))?.id ?? 'paragraph',
    fontFamily: FONT_FAMILIES.find(font => font.value && font.value === textStyle.fontFamily)?.id ?? 'sans',
    fontSize: fontSizeInPx(textStyle.fontSize, BODY_SIZE_PX),
    color: textStyle.color ?? null,
    highlight: textStyle.backgroundColor ? textStyle.backgroundColor.slice(0, HEX_LENGTH) : null,
    align,
    canUndo: editor.can().undo(),
    canRedo: editor.can().redo(),
  }
}

function useDictation(editor, lang) {
  const dictationRef = useRef(null)
  const speech = useSpeechInput({
    lang,
    onResult: text => {
      if (!text) return
      const start = dictationRef.current ?? editor.state.selection.from
      dictationRef.current = start
      editor.chain().focus()
        .insertContentAt({ from: start, to: editor.state.selection.to }, text)
        .run()
    },
  })

  useEffect(() => {
    if (!speech.isListening) dictationRef.current = null
  }, [speech.isListening])

  return speech
}

export function EditorToolbar({ editor, t, lang, onOpenLink }) {
  const state = useEditorState({ editor, selector: ({ editor: instance }) => readToolbarState(instance) })
  const speech = useDictation(editor, lang)
  const chain = () => editor.chain().focus()

  const blockStyle = BLOCK_STYLES.find(style => style.id === state.blockStyle) ?? BLOCK_STYLES[0]
  const fontFamily = FONT_FAMILIES.find(font => font.id === state.fontFamily) ?? FONT_FAMILIES[0]
  const alignment = ALIGNMENTS.find(entry => entry.id === state.align) ?? ALIGNMENTS[0]

  const setFontSize = px => {
    if (px === BODY_SIZE_PX) chain().unsetFontSize().run()
    else chain().setFontSize(`${px}px`).run()
  }

  const setFontFamily = font => {
    if (font.value) chain().setFontFamily(font.value).run()
    else chain().unsetFontFamily().run()
  }

  return (
    <TooltipProvider>
      <div role="toolbar" aria-label={t.notesFormatting}
        className="flex items-center gap-0.5 overflow-x-auto rounded-full bg-card p-1 shadow-[inset_0_0_0_1px_var(--border)] [scrollbar-width:none]">
        <ToolButton icon={Undo2} label={t.notesUndo} shortcut={shortcutLabel('undo')} disabled={!state.canUndo}
          onClick={() => chain().undo().run()} />
        <ToolButton icon={Redo2} label={t.notesRedo} shortcut={shortcutLabel('redo')} disabled={!state.canRedo}
          onClick={() => chain().redo().run()} />

        <ToolbarDivider />

        <ToolMenu label={t.notesBlockStyle} icon={blockStyle.icon} value={t[blockStyle.labelKey]} width="w-52">
          {BLOCK_STYLES.map(style => (
            <ToolMenuOption key={style.id} icon={style.icon} selected={style.id === state.blockStyle}
              onSelect={() => style.apply(chain()).run()}>
              {t[style.labelKey]}
            </ToolMenuOption>
          ))}
        </ToolMenu>
        <ToolMenu label={t.notesFont} value={t[fontFamily.labelKey]}>
          {FONT_FAMILIES.map(font => (
            <ToolMenuOption key={font.id} selected={font.id === state.fontFamily} style={{ fontFamily: font.value ?? undefined }}
              onSelect={() => setFontFamily(font)}>
              {t[font.labelKey]}
            </ToolMenuOption>
          ))}
        </ToolMenu>
        <ToolMenu label={t.notesTextSize} value={String(state.fontSize)} width="w-28">
          {FONT_SIZES_PX.map(px => (
            <ToolMenuOption key={px} selected={px === state.fontSize} onSelect={() => setFontSize(px)}>
              <span className="tabular-nums">{px}</span>
            </ToolMenuOption>
          ))}
        </ToolMenu>

        <ToolbarDivider />

        <ToolButton icon={Bold} label={t.notesBold} shortcut={shortcutLabel('bold')} active={state.bold}
          onClick={() => chain().toggleBold().run()} />
        <ToolButton icon={Italic} label={t.notesItalic} shortcut={shortcutLabel('italic')} active={state.italic}
          onClick={() => chain().toggleItalic().run()} />
        <ToolButton icon={Underline} label={t.notesUnderline} shortcut={shortcutLabel('underline')} active={state.underline}
          onClick={() => chain().toggleUnderline().run()} />
        <ToolButton icon={Strikethrough} label={t.notesStrike} shortcut={shortcutLabel('strike')} active={state.strike}
          onClick={() => chain().toggleStrike().run()} />
        <ToolButton icon={Code} label={t.notesInlineCode} active={state.code}
          onClick={() => chain().toggleCode().run()} />
        <ColorPopover icon={Baseline} label={t.notesTextColor} resetLabel={t.notesColorReset}
          customLabel={t.notesColorCustom} applyLabel={t.notesColorApply}
          colors={PRESET_COLORS} current={state.color}
          swatchStyle={color => ({ backgroundColor: color })}
          onPick={color => chain().setColor(color).run()}
          onReset={() => chain().unsetColor().run()} />
        <ColorPopover icon={Highlighter} label={t.notesHighlight} resetLabel={t.notesHighlightNone}
          customLabel={t.notesColorCustom} applyLabel={t.notesColorApply}
          colors={PRESET_COLORS} current={state.highlight}
          swatchStyle={color => ({ backgroundColor: `${color}${HIGHLIGHT_ALPHA}`, boxShadow: `inset 0 0 0 1.5px ${color}` })}
          onPick={color => chain().setBackgroundColor(`${color.slice(0, HEX_LENGTH)}${HIGHLIGHT_ALPHA}`).run()}
          onReset={() => chain().unsetBackgroundColor().run()} />

        <ToolbarDivider />

        <ToolMenu label={t.notesAlign} icon={alignment.icon} width="w-48">
          {ALIGNMENTS.map(entry => (
            <ToolMenuOption key={entry.id} icon={entry.icon} selected={entry.id === state.align}
              onSelect={() => chain().setTextAlign(entry.id).run()}>
              {t[entry.labelKey]}
            </ToolMenuOption>
          ))}
        </ToolMenu>
        <ToolButton icon={List} label={t.notesBulletList} shortcut={shortcutLabel('bulletList')} active={state.bulletList}
          onClick={() => chain().toggleBulletList().run()} />
        <ToolButton icon={ListOrdered} label={t.notesOrderedList} shortcut={shortcutLabel('orderedList')} active={state.orderedList}
          onClick={() => chain().toggleOrderedList().run()} />
        <ToolButton icon={ListChecks} label={t.notesTaskList} shortcut={shortcutLabel('taskList')} active={state.taskList}
          onClick={() => chain().toggleTaskList().run()} />

        <ToolbarDivider />

        {state.link
          ? <ToolButton icon={Link2Off} label={t.notesRemoveLink} active onClick={() => chain().unsetLink().run()} />
          : <ToolButton icon={Link2} label={t.notesAddLink} onClick={onOpenLink} />}
        <ToolButton icon={TableIcon} label={t.notesInsertTable} onClick={() => chain().insertTable(TABLE_SIZE).run()} />
        <ToolButton icon={Minus} label={t.notesDivider} onClick={() => chain().setHorizontalRule().run()} />
        <ToolButton icon={RemoveFormatting} label={t.notesClearFormatting}
          onClick={() => chain().unsetAllMarks().setTextAlign('left').run()} />

        {speech.isSupported && (
          <>
            <ToolbarDivider />
            <ToolButton icon={Mic} label={speech.isListening ? t.voiceInputStopAria : t.voiceInputAria} active={speech.isListening}
              onClick={() => (speech.isListening ? speech.stop() : speech.start())} />
          </>
        )}
      </div>
    </TooltipProvider>
  )
}
