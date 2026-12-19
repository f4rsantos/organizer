const SIZE_PATTERN = /^(\d+(?:\.\d+)?)(px|em|rem)$/

export function fontSizeInPx(value, basePx) {
  const match = SIZE_PATTERN.exec(String(value ?? '').trim())
  if (!match) return basePx
  const amount = Number(match[1])
  return Math.round(match[2] === 'px' ? amount : amount * basePx)
}
