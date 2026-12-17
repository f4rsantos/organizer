const TRIGGER_FRACTION = 0.3
const MIN_TRIGGER_PX = 72
const HORIZONTAL_RATIO = 1.5
const RESISTANCE = 0.35

function triggerDistance(width) {
  return Math.max(MIN_TRIGGER_PX, width * TRIGGER_FRACTION)
}

export function swipeAction({ dx, dy, width }) {
  if (Math.abs(dx) < Math.abs(dy) * HORIZONTAL_RATIO) return null
  if (Math.abs(dx) < triggerDistance(width)) return null
  return dx > 0 ? 'complete' : 'more'
}

export function swipeOffset(dx, width) {
  const limit = triggerDistance(width)
  const distance = Math.abs(dx)
  if (distance <= limit) return dx
  return Math.sign(dx) * (limit + (distance - limit) * RESISTANCE)
}
