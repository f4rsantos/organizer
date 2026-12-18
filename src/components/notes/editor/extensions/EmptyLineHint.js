import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

const HINT_CLASS = 'is-empty-line'

function hintFor(node, pos, text) {
  return Decoration.node(pos, pos + node.nodeSize, { class: HINT_CLASS, 'data-placeholder': text })
}

export const EmptyLineHint = Extension.create({
  name: 'emptyLineHint',

  addOptions() {
    return { documentHint: '', lineHint: '' }
  },

  addProseMirrorPlugins() {
    const { documentHint, lineHint } = this.options
    const editor = this.editor
    return [
      new Plugin({
        key: new PluginKey('emptyLineHint'),
        props: {
          decorations: state => {
            const { doc, selection } = state
            const first = doc.firstChild
            if (doc.childCount === 1 && first?.isTextblock && first.content.size === 0) {
              return DecorationSet.create(doc, [hintFor(first, 0, documentHint)])
            }
            if (!editor.isEditable || !selection.empty) return null
            const { $from } = selection
            if ($from.depth !== 1 || $from.parent.type.name !== 'paragraph' || $from.parent.content.size) return null
            return DecorationSet.create(doc, [hintFor($from.parent, $from.before(), lineHint)])
          },
        },
      }),
    ]
  },
})
