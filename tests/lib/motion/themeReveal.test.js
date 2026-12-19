import { describe, it, expect } from 'vitest'
import { revealCircle, isDarkTheme, playThemeReveal } from '../../../src/lib/motion/themeReveal'

const VIEWPORT = { width: 400, height: 800 }

function fakeRoot() {
  const style = new Map()
  return { dataset: {}, style: { setProperty: (key, value) => style.set(key, value) }, vars: style }
}

function deferredTransitions() {
  const finishers = []
  return {
    finishers,
    morph: update => {
      update()
      return { finished: new Promise(resolve => finishers.push(resolve)) }
    },
  }
}

describe('revealCircle', () => {
  it('starts at the centre of the button', () => {
    expect(revealCircle({ left: 340, top: 20, width: 40, height: 40 }, VIEWPORT)).toMatchObject({ x: 360, y: 40 })
  })

  it('reaches the farthest corner so no strip keeps the old theme', () => {
    const { radius } = revealCircle({ left: 300, top: 0, width: 0, height: 0 }, { width: 300, height: 400 })
    expect(radius).toBe(500)
  })
})

describe('isDarkTheme', () => {
  it('follows the device only for the system theme', () => {
    expect(isDarkTheme('system', true)).toBe(true)
    expect(isDarkTheme('system', false)).toBe(false)
    expect(isDarkTheme('light', true)).toBe(false)
    expect(isDarkTheme('dark', false)).toBe(true)
  })
})

describe('playThemeReveal', () => {
  const circle = { x: 1, y: 2, radius: 3 }

  it('marks the page only while the circle is growing', async () => {
    const root = fakeRoot()
    const { finishers, morph } = deferredTransitions()
    const done = playThemeReveal({ root, circle, morph, update: () => {} })
    expect(root.dataset.themeReveal).toBeDefined()
    finishers[0]()
    await done
    expect(root.dataset.themeReveal).toBeUndefined()
  })

  it('keeps a second reveal marked when the interrupted first one ends', async () => {
    const root = fakeRoot()
    const { finishers, morph } = deferredTransitions()
    const first = playThemeReveal({ root, circle, morph, update: () => {} })
    const second = playThemeReveal({ root, circle, morph, update: () => {} })
    finishers[0]()
    await first
    expect(root.dataset.themeReveal).toBeDefined()
    finishers[1]()
    await second
    expect(root.dataset.themeReveal).toBeUndefined()
  })

  it('switches and leaves no mark when the browser cannot animate', async () => {
    const root = fakeRoot()
    let switched = false
    await playThemeReveal({ root, circle, morph: update => { update(); return null }, update: () => { switched = true } })
    expect(switched).toBe(true)
    expect(root.dataset.themeReveal).toBeUndefined()
  })
})
