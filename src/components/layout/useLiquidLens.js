import { useEffect, useLayoutEffect, useRef } from 'react'
import { LENS_SPRING, LIFT_SPRING, isSettled, lensScale, stepSpring } from '@/lib/motion/spring'

const LIFTED = 1.12
const RESTING = 1
const LIFT_HOLD_MS = 90
const VISIBLE_CLASS = 'liquid-lens--on'

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function paint(el, offset, scale) {
  el.style.transform = `translateX(${offset}px) scale(${scale.x}, ${scale.y})`
}

export function useLiquidLens(index, count) {
  const lensRef = useRef(null)
  const motion = useRef({ offset: null, velocity: 0, lift: RESTING, liftVelocity: 0, liftTarget: RESTING, frame: 0, liftTimer: 0 })

  useLayoutEffect(() => {
    const el = lensRef.current
    const state = motion.current
    if (!el || index < 0 || count < 1) return undefined
    const slot = el.parentElement.clientWidth / count
    const target = index * slot

    if (state.offset === null || prefersReducedMotion()) {
      state.offset = target
      paint(el, target, lensScale(0, RESTING))
      return undefined
    }
    if (Math.abs(state.offset - target) < 0.5) return undefined

    cancelAnimationFrame(state.frame)
    clearTimeout(state.liftTimer)
    state.lift = 0.9
    state.liftTarget = LIFTED
    state.liftTimer = setTimeout(() => { state.liftTarget = RESTING }, LIFT_HOLD_MS)
    el.classList.add(VISIBLE_CLASS)

    let last = performance.now()
    const tick = now => {
      const seconds = (now - last) / 1000
      last = now
      const moved = stepSpring({ position: state.offset, velocity: state.velocity }, target, LENS_SPRING, seconds)
      const lifted = stepSpring({ position: state.lift, velocity: state.liftVelocity }, state.liftTarget, LIFT_SPRING, seconds)
      state.offset = moved.position
      state.velocity = moved.velocity
      state.lift = lifted.position
      state.liftVelocity = lifted.velocity
      paint(el, state.offset, lensScale(state.velocity, state.lift))
      const done = isSettled(moved, target) && state.liftTarget === RESTING && Math.abs(state.lift - RESTING) < 0.002
      if (done) {
        state.offset = target
        paint(el, target, lensScale(0, RESTING))
        el.classList.remove(VISIBLE_CLASS)
        return
      }
      state.frame = requestAnimationFrame(tick)
    }
    state.frame = requestAnimationFrame(tick)
    return undefined
  }, [index, count])

  useEffect(() => () => {
    cancelAnimationFrame(motion.current.frame)
    clearTimeout(motion.current.liftTimer)
  }, [])

  return lensRef
}
