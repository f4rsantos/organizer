import { describe, it, expect } from 'vitest'
import { installPressOrigin } from '../../src/lib/pressOrigin'

function fakeRoot() {
  const props = {}
  return { props, style: { setProperty: (name, value) => { props[name] = value } } }
}

function press(target, type, init) {
  const event = new Event(type)
  Object.assign(event, init)
  target.dispatchEvent(event)
}

describe('installPressOrigin', () => {
  it('records where the pointer went down so dialogs can grow from it', () => {
    const target = new EventTarget()
    const root = fakeRoot()
    installPressOrigin(target, root)
    press(target, 'pointerdown', { clientX: 120, clientY: 48 })
    expect(root.props['--press-x']).toBe('120px')
    expect(root.props['--press-y']).toBe('48px')
  })

  it('falls back to the screen centre after a key press, so shortcuts open from the middle', () => {
    const target = new EventTarget()
    const root = fakeRoot()
    installPressOrigin(target, root)
    press(target, 'pointerdown', { clientX: 120, clientY: 48 })
    press(target, 'keydown', { key: 'k' })
    expect(root.props['--press-x']).toBe('50vw')
    expect(root.props['--press-y']).toBe('50vh')
  })

  it('stops listening once uninstalled', () => {
    const target = new EventTarget()
    const root = fakeRoot()
    const uninstall = installPressOrigin(target, root)
    uninstall()
    press(target, 'pointerdown', { clientX: 5, clientY: 5 })
    expect(root.props['--press-x']).toBe('50vw')
  })
})
