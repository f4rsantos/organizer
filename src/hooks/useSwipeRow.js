import { useRef, useState } from 'react'
import { swipeAction, swipeOffset } from '@/lib/motion/swipeAction'

const CLAIM_DISTANCE = 10
const IDLE = { offset: 0, dragging: false, side: null, armed: false }
const DISABLED = { ...IDLE, handlers: {}, style: undefined, swiped: () => false }

export function useSwipeRow({ onComplete, onMore, enabled }) {
  const drag = useRef(null)
  const [view, setView] = useState(IDLE)

  if (!enabled) return DISABLED

  const release = () => {
    drag.current = null
    setView(current => ({ ...current, offset: 0, dragging: false }))
  }

  const actionAt = (state, event) => {
    const action = swipeAction({ dx: event.clientX - state.x, dy: event.clientY - state.y, width: state.width })
    return action === 'complete' && !onComplete ? null : action
  }

  const handlers = {
    onPointerDown: e => {
      if (e.pointerType !== 'touch') return
      drag.current = { x: e.clientX, y: e.clientY, claimed: false, width: e.currentTarget.clientWidth }
    },
    onPointerMove: e => {
      const state = drag.current
      if (!state?.width) return
      const dx = e.clientX - state.x
      const dy = e.clientY - state.y
      if (!state.claimed) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < CLAIM_DISTANCE) return
        if (Math.abs(dy) > Math.abs(dx) || (dx > 0 && !onComplete)) { drag.current = null; return }
        state.claimed = true
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }
      const reach = dx > 0 && !onComplete ? 0 : dx
      setView({
        offset: swipeOffset(reach, state.width),
        dragging: true,
        side: reach > 0 ? 'complete' : 'more',
        armed: actionAt(state, e) !== null,
      })
    },
    onPointerUp: e => {
      const state = drag.current
      if (!state?.claimed) { drag.current = null; return }
      const action = actionAt(state, e)
      release()
      if (action === 'complete') onComplete()
      if (action === 'more') onMore()
      drag.current = { swallowClick: true }
    },
    onPointerCancel: release,
    onTransitionEnd: e => {
      if (e.target === e.currentTarget && e.propertyName === 'transform' && !view.dragging) setView(IDLE)
    },
  }

  const swiped = () => {
    const swallow = Boolean(drag.current?.swallowClick)
    if (swallow) drag.current = null
    return swallow
  }

  const style = { touchAction: 'pan-y', transform: view.offset ? `translateX(${view.offset}px)` : undefined }
  return { ...view, handlers, style, swiped }
}
