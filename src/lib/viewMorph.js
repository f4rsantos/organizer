export function morphView(update, { doc, reducedMotion }) {
  if (reducedMotion || typeof doc?.startViewTransition !== 'function') {
    update()
    return null
  }
  return doc.startViewTransition(update)
}
