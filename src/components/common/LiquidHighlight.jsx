import { useLayoutEffect, useRef } from 'react'
import { liquidEdgeTransition } from '@/lib/motion/liquidEdges'
import { cn } from '@/lib/utils'

const EDGES = ['left', 'top', 'right', 'bottom']

function edgesWithin(container, element) {
  const { offsetLeft: left, offsetTop: top, offsetWidth, offsetHeight } = element
  return {
    left,
    top,
    right: container.clientWidth - left - offsetWidth,
    bottom: container.clientHeight - top - offsetHeight,
  }
}

function isSamePlace(a, b) {
  return Boolean(a) && EDGES.every(edge => a[edge] === b[edge])
}

export function LiquidHighlight({ selector, activeKey, className }) {
  const dropRef = useRef(null)
  const placeRef = useRef(null)

  useLayoutEffect(() => {
    const drop = dropRef.current
    const container = drop.parentElement

    const settle = glide => {
      const active = container.querySelector(selector)
      drop.style.opacity = active ? '1' : '0'
      if (!active) { placeRef.current = null; return }
      const previous = placeRef.current
      const next = edgesWithin(container, active)
      if (isSamePlace(previous, next)) return
      drop.style.transition = glide && previous ? liquidEdgeTransition(previous, next) : 'none'
      EDGES.forEach(edge => { drop.style[edge] = `${next[edge]}px` })
      placeRef.current = next
    }

    settle(true)
    const observer = new ResizeObserver(() => settle(false))
    observer.observe(container)
    return () => observer.disconnect()
  }, [selector, activeKey])

  return (
    <span ref={dropRef} aria-hidden="true" className="pointer-events-none absolute motion-reduce:transition-none!">
      <span className={cn('absolute inset-0 bg-accent transition-opacity duration-(--dur-spring) ease-(--spring) motion-reduce:transition-none', className)} />
    </span>
  )
}
