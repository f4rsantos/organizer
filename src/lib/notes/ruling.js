const LINE_RATIO = 1.7
const BODY_BASELINE_SHIFT = 0.35
const RULE_BELOW_BASELINE = 0.2

export const BODY_SIZE_PX = 15

export function dominantFontSize(runs, baseSize = BODY_SIZE_PX) {
  const lengthBySize = new Map()
  runs.forEach(({ size, length }) => lengthBySize.set(size, (lengthBySize.get(size) ?? 0) + length))
  let dominant = baseSize
  let longest = 0
  lengthBySize.forEach((length, size) => {
    if (length <= longest) return
    dominant = size
    longest = length
  })
  return dominant
}

export function ruledLine(size) {
  const spacing = Math.round(size * LINE_RATIO)
  const baseline = spacing / 2 + BODY_SIZE_PX * BODY_BASELINE_SHIFT
  return { spacing, offset: Math.round(baseline + size * RULE_BELOW_BASELINE) }
}
