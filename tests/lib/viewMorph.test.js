import { describe, it, expect } from 'vitest'
import { morphView } from '../../src/lib/viewMorph'

describe('morphView', () => {
  it('runs the update inside a view transition when the browser has one', () => {
    const calls = []
    const doc = { startViewTransition: update => { calls.push('transition'); update() } }
    morphView(() => calls.push('update'), { doc, reducedMotion: false })
    expect(calls).toEqual(['transition', 'update'])
  })

  it('applies the update straight away without view transitions', () => {
    const calls = []
    morphView(() => calls.push('update'), { doc: {}, reducedMotion: false })
    expect(calls).toEqual(['update'])
  })

  it('skips the morph for people who asked for reduced motion', () => {
    const calls = []
    const doc = { startViewTransition: update => { calls.push('transition'); update() } }
    morphView(() => calls.push('update'), { doc, reducedMotion: true })
    expect(calls).toEqual(['update'])
  })
})
