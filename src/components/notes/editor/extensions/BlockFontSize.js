import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { fontSizeInPx } from '@/lib/notes/fontSize'
import { BODY_SIZE_PX } from '@/lib/notes/ruling'

const PLUGIN_KEY = new PluginKey('blockFontSize')

function markedSize(node) {
  return node.marks.find(mark => mark.type.name === 'textStyle')?.attrs.fontSize ?? null
}

export function fontSizeRuns(doc) {
  const runs = []
  doc.descendants((node, _pos, parent) => {
    if (!node.isText || parent.type.name === 'heading') return
    runs.push({ size: fontSizeInPx(markedSize(node), BODY_SIZE_PX), length: node.text.length })
  })
  return runs
}

function largestMarkedSize(block) {
  let largest = 0
  block.forEach(child => {
    const marked = child.isText && markedSize(child)
    if (marked) largest = Math.max(largest, fontSizeInPx(marked, BODY_SIZE_PX))
  })
  return largest
}

function sizedBlocks(doc) {
  const decorations = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return
    const size = largestMarkedSize(node)
    if (size) decorations.push(Decoration.node(pos, pos + node.nodeSize, { class: 'note-sized', style: `--block-size: ${size}px` }))
  })
  return DecorationSet.create(doc, decorations)
}

export const BlockFontSize = Extension.create({
  name: 'blockFontSize',

  addProseMirrorPlugins() {
    return [new Plugin({
      key: PLUGIN_KEY,
      state: {
        init: (_config, state) => sizedBlocks(state.doc),
        apply: (tr, previous) => (tr.docChanged ? sizedBlocks(tr.doc) : previous),
      },
      props: { decorations: state => PLUGIN_KEY.getState(state) },
    })]
  },
})
