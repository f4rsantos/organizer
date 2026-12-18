import { useLayoutEffect, useState } from 'react'

function measure(element) {
  if (!element) return null
  return { top: element.offsetTop, left: element.offsetLeft, width: element.offsetWidth, height: element.offsetHeight }
}

export function useActiveRect(containerRef, selector, activeKey) {
  const [rect, setRect] = useState(null)
  const [settled, setSettled] = useState(false)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return undefined
    const update = () => setRect(measure(container.querySelector(selector)))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(container)
    return () => observer.disconnect()
  }, [containerRef, selector, activeKey])

  useLayoutEffect(() => {
    if (!rect || settled) return undefined
    const frame = requestAnimationFrame(() => setSettled(true))
    return () => cancelAnimationFrame(frame)
  }, [rect, settled])

  return { rect, animate: settled }
}
