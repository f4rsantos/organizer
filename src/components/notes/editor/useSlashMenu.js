import { useCallback, useMemo, useState } from 'react'
import { findSlashQuery, rankSlashCommands } from '@/lib/notes/slashCommands'

function menuCoords(editor, pos) {
  try {
    const anchor = editor.view.dom.offsetParent ?? editor.view.dom
    const box = anchor.getBoundingClientRect()
    const at = editor.view.coordsAtPos(pos)
    return { left: at.left - box.left, top: at.bottom - box.top }
  } catch {
    return null
  }
}

export function useSlashMenu(editor, commands) {
  const [slash, setSlash] = useState(null)
  const [activeIndex, setActiveIndex] = useState(0)

  const matches = useMemo(() => (slash ? rankSlashCommands(commands, slash.query) : []), [slash, commands])

  const refresh = useCallback(() => {
    if (!editor) return
    const { $from, empty, from } = editor.state.selection
    if (!empty || !$from.parent.isTextblock || $from.parent.type.name === 'codeBlock') return setSlash(null)
    const found = findSlashQuery($from.parent.textBetween(0, $from.parentOffset, '\n', '\n'))
    setSlash(found && { ...found, coords: menuCoords(editor, from - found.length) })
    setActiveIndex(0)
  }, [editor])

  const select = useCallback(command => {
    if (!editor || !slash) return
    const to = editor.state.selection.from
    command.run(editor.chain().focus().deleteRange({ from: to - slash.length, to })).run()
    setSlash(null)
  }, [editor, slash])

  const handleKeyDown = useCallback(event => {
    if (!slash) return false
    if (event.key === 'Escape') {
      event.preventDefault()
      setSlash(null)
      return true
    }
    if (matches.length === 0) return false
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex(i => (i + 1) % matches.length)
      return true
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex(i => (i - 1 + matches.length) % matches.length)
      return true
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      select(matches[activeIndex])
      return true
    }
    return false
  }, [slash, matches, activeIndex, select])

  return { slash, matches, activeIndex, setActiveIndex, refresh, select, handleKeyDown }
}
