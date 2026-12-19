export function createUndoToasts() {
  let active = null
  let nextId = 1
  const listeners = new Set()
  const emit = () => listeners.forEach(listener => listener())

  return {
    current: () => active,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    show({ message, undo }) {
      active = { id: nextId++, message, undo }
      emit()
      return active.id
    },
    dismiss(id) {
      if (!active || (id !== undefined && active.id !== id)) return
      active = null
      emit()
    },
    undo() {
      if (!active) return
      const { undo } = active
      active = null
      emit()
      undo()
    },
  }
}

export const undoToasts = createUndoToasts()
