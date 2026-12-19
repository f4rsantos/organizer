const LEADING = 'var(--dur-snappy) var(--spring-snappy)'
const TRAILING = 'var(--dur-liquid) var(--spring-liquid)'

function axisTransition(distance, startEdge, endEdge) {
  const movingForward = distance > 0
  return [
    `${startEdge} ${movingForward ? TRAILING : LEADING}`,
    `${endEdge} ${movingForward ? LEADING : TRAILING}`,
  ]
}

export function liquidEdgeTransition(from, to) {
  return [
    ...axisTransition(to.left - from.left, 'left', 'right'),
    ...axisTransition(to.top - from.top, 'top', 'bottom'),
  ].join(', ')
}
