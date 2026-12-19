export const LENS_SPRING = { stiffness: 420, dampingRatio: 0.74 }
export const LIFT_SPRING = { stiffness: 520, dampingRatio: 0.7 }

const SUBSTEP_SECONDS = 1 / 240
const MAX_FRAME_SECONDS = 0.1
const MAX_STRETCH = 0.18
const FLATTEN_RATIO = 0.5
const STRETCH_FULL_SPEED = 1400
const SETTLE_DISTANCE = 0.5
const SETTLE_SPEED = 5
const SETTLE_LIMIT_SECONDS = 3

function integrate({ position, velocity }, target, { stiffness, dampingRatio }, dt) {
  const damping = 2 * dampingRatio * Math.sqrt(stiffness)
  const acceleration = -stiffness * (position - target) - damping * velocity
  const nextVelocity = velocity + acceleration * dt
  return { position: position + nextVelocity * dt, velocity: nextVelocity }
}

export function stepSpring(state, target, config, frameSeconds) {
  const elapsed = Math.min(Math.max(frameSeconds, 0), MAX_FRAME_SECONDS)
  const steps = Math.max(1, Math.round(elapsed / SUBSTEP_SECONDS))
  const dt = elapsed / steps
  let next = state
  for (let i = 0; i < steps; i++) next = integrate(next, target, config, dt)
  return next
}

export function isSettled({ position, velocity }, target) {
  return Math.abs(position - target) < SETTLE_DISTANCE && Math.abs(velocity) < SETTLE_SPEED
}

export function settleTime(config, distance) {
  let state = { position: 0, velocity: 0 }
  for (let t = 0; t < SETTLE_LIMIT_SECONDS; t += SUBSTEP_SECONDS) {
    state = integrate(state, distance, config, SUBSTEP_SECONDS)
    if (isSettled(state, distance)) return t
  }
  return SETTLE_LIMIT_SECONDS
}

export function lensScale(velocity, lift) {
  const speed = Math.min(Math.abs(velocity) / STRETCH_FULL_SPEED, 1)
  const stretch = MAX_STRETCH * speed
  return { x: (1 + stretch) * lift, y: (1 - stretch * FLATTEN_RATIO) * lift }
}
