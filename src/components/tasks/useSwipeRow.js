import { useRef, useState } from 'react'
import { swipeAction, swipeOffset } from '@/lib/motion/swipeAction'

const CLAIM_DISTANCE = 10

export function useSwipeRow({ onComplete, onMore, enabled }) {
  const drag = useRef(null)
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)

  if (!enabled) return { handlers: {}, offset: 0, dragging: false, swiped: () => false }

  const finish = () => {
    drag.current = null
    setDragging(false)
    setOffset(0)
  }

  const handlers = {
    onPointerDown: e => {
      if (e.pointerType !== 'touch') return
      drag.current = { x: e.clientX, y: e.clientY, claimed: false, width: e.currentTarget.clientWidth, moved: false }
    },
    onPointerMove: e => {
      const state = drag.current
      if (!state) return
      const dx = e.clientX - state.x
      const dy = e.clientY - state.y
      if (!state.claimed) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < CLAIM_DISTANCE) return
        if (Math.abs(dy) > Math.abs(dx)) { drag.current = null; return }
        state.claimed = true
        e.currentTarget.setPointerCapture?.(e.pointerId)
        setDragging(true)
      }
      state.moved = true
      setOffset(swipeOffset(dx, state.width))
    },
    onPointerUp: e => {
      const state = drag.current
      if (!state?.claimed) { drag.current = null; return }
      const action = swipeAction({ dx: e.clientX - state.x, dy: e.clientY - state.y, width: state.width })
      finish()
      if (action === 'complete') onComplete()
      if (action === 'more') onMore()
      drag.current = { swallowClick: true }
    },
    onPointerCancel: finish,
  }

  const swiped = () => {
    const swallow = Boolean(drag.current?.swallowClick)
    if (swallow) drag.current = null
    return swallow
  }

  return { handlers, offset, dragging, swiped }
}
