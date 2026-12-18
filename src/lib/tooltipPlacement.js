const GAP_PX = 8
const EDGE_PX = 8

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

export function placeTooltip(anchor, tip, viewport) {
  const x = clamp(anchor.left + anchor.width / 2 - tip.width / 2, EDGE_PX, viewport.width - tip.width - EDGE_PX)
  const below = anchor.top + anchor.height + GAP_PX
  if (below + tip.height <= viewport.height - EDGE_PX) return { x, y: below, side: 'bottom' }
  return { x, y: anchor.top - GAP_PX - tip.height, side: 'top' }
}
