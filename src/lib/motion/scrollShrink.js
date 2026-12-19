const TOP_ZONE = 64
const MIN_DELTA = 12

export function nextShrunk(shrunk, { top, delta }) {
  if (top <= TOP_ZONE) return false
  if (delta >= MIN_DELTA) return true
  if (delta <= -MIN_DELTA) return false
  return shrunk
}
