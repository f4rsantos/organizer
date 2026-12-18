import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { placeTooltip } from '@/lib/tooltipPlacement'

const OPEN_DELAY_MS = 400
const WARM_WINDOW_MS = 300
const TIP_SELECTOR = '[title], [data-tip]'

function adoptTitle(element) {
  const title = element.getAttribute('title')
  if (title) {
    element.dataset.tip = title
    element.removeAttribute('title')
    if (!element.getAttribute('aria-label') && !element.textContent.trim()) element.setAttribute('aria-label', title)
  }
  return element.dataset.tip || null
}

function useTooltipTarget() {
  const [target, setTarget] = useState(null)

  useEffect(() => {
    let timer = null
    let current = null
    let lastHiddenAt = 0

    const hide = () => {
      clearTimeout(timer)
      if (current) lastHiddenAt = performance.now()
      current = null
      setTarget(null)
    }

    const onOver = event => {
      if (event.pointerType === 'touch') return
      const element = event.target?.closest?.(TIP_SELECTOR)
      if (!element || element === current) return
      const text = adoptTitle(element)
      if (!text) return
      clearTimeout(timer)
      const warm = performance.now() - lastHiddenAt < WARM_WINDOW_MS
      current = element
      const show = () => { if (current === element) setTarget({ element, text }) }
      if (warm) show()
      else timer = setTimeout(show, OPEN_DELAY_MS)
    }

    const onOut = event => {
      if (!current) return
      if (event.relatedTarget && current.contains(event.relatedTarget)) return
      hide()
    }

    const options = { capture: true, passive: true }
    document.addEventListener('pointerover', onOver, options)
    document.addEventListener('pointerout', onOut, options)
    document.addEventListener('pointerdown', hide, options)
    document.addEventListener('keydown', hide, options)
    window.addEventListener('scroll', hide, options)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('pointerover', onOver, options)
      document.removeEventListener('pointerout', onOut, options)
      document.removeEventListener('pointerdown', hide, options)
      document.removeEventListener('keydown', hide, options)
      window.removeEventListener('scroll', hide, options)
    }
  }, [])

  return target
}

function positionTip(tipElement, anchorElement) {
  const placement = placeTooltip(
    anchorElement.getBoundingClientRect(),
    tipElement.getBoundingClientRect(),
    { width: window.innerWidth, height: window.innerHeight },
  )
  tipElement.style.translate = `${placement.x}px ${placement.y}px`
  tipElement.style.transformOrigin = placement.side === 'top' ? 'bottom center' : 'top center'
  tipElement.style.visibility = 'visible'
}

export function GlobalTooltips() {
  const target = useTooltipTarget()
  const tipRef = useRef(null)

  useLayoutEffect(() => {
    if (target && tipRef.current) positionTip(tipRef.current, target.element)
  }, [target])

  if (!target) return null
  return createPortal(
    <div ref={tipRef} role="tooltip" style={{ visibility: 'hidden' }}
      className="pointer-events-none fixed top-0 left-0 z-[80] max-w-64 rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-lg transition-[opacity,scale] duration-(--dur-snappy) ease-(--spring-snappy) starting:scale-95 starting:opacity-0">
      {target.text}
    </div>,
    document.body,
  )
}
