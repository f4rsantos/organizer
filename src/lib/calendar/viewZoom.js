const DEPTH = { year: 0, month: 1, week: 2, day: 3 }

const round = value => Number(value.toFixed(6))

function matrix(scaleX, scaleY, x, y) {
  return `matrix(${[scaleX, 0, 0, scaleY, x, y].map(round).join(', ')})`
}

export function zoomPlan(from, to) {
  if (from === to) return null
  const zoomingIn = DEPTH[to] > DEPTH[from]
  return { direction: zoomingIn ? 'in' : 'out', unit: zoomingIn ? to : from }
}

export function zoomTransforms(surface, focus) {
  if (!surface?.width || !surface.height || !focus?.width || !focus.height) return null
  const scaleX = surface.width / focus.width
  const scaleY = surface.height / focus.height
  const x = focus.left - surface.left
  const y = focus.top - surface.top
  return {
    enlarge: matrix(scaleX, scaleY, -x * scaleX || 0, -y * scaleY || 0),
    shrink: matrix(1 / scaleX, 1 / scaleY, x, y),
  }
}
