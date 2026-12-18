import { Extension } from '@tiptap/core'

export const TEXT_ALIGNMENTS = ['left', 'center', 'right', 'justify']
const ALIGNABLE_TYPES = ['paragraph', 'heading']

export const TextAlign = Extension.create({
  name: 'textAlign',

  addGlobalAttributes() {
    return [
      {
        types: ALIGNABLE_TYPES,
        attributes: {
          textAlign: {
            default: null,
            parseHTML: element => {
              const value = element.style.textAlign
              return TEXT_ALIGNMENTS.includes(value) ? value : null
            },
            renderHTML: attributes => (
              attributes.textAlign && attributes.textAlign !== 'left'
                ? { style: `text-align: ${attributes.textAlign}` }
                : {}
            ),
          },
        },
      },
    ]
  },

  addCommands() {
    return {
      setTextAlign: alignment => ({ commands }) => {
        if (!TEXT_ALIGNMENTS.includes(alignment)) return false
        const value = alignment === 'left' ? null : alignment
        return ALIGNABLE_TYPES
          .map(type => commands.updateAttributes(type, { textAlign: value }))
          .some(Boolean)
      },
    }
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-l': () => this.editor.commands.setTextAlign('left'),
      'Mod-Shift-e': () => this.editor.commands.setTextAlign('center'),
      'Mod-Shift-r': () => this.editor.commands.setTextAlign('right'),
      'Mod-Shift-j': () => this.editor.commands.setTextAlign('justify'),
    }
  },
})
