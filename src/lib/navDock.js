export function createNavDock() {
  const actions = new Map()
  const listeners = new Set()
  const emit = () => listeners.forEach(listener => listener())

  return {
    get: tabId => actions.get(tabId) ?? null,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    register(tabId, action) {
      actions.set(tabId, action)
      emit()
      return () => {
        if (actions.get(tabId) !== action) return
        actions.delete(tabId)
        emit()
      }
    },
  }
}

export const navDock = createNavDock()
