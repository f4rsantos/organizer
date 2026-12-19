const CAPTURE = { capture: true }
const CENTER_X = '50vw'
const CENTER_Y = '50vh'

export function installPressOrigin(target, root) {
  const setOrigin = (x, y) => {
    root.style.setProperty('--press-x', x)
    root.style.setProperty('--press-y', y)
  }
  const onPointerDown = event => setOrigin(`${event.clientX}px`, `${event.clientY}px`)
  const onKeyDown = () => setOrigin(CENTER_X, CENTER_Y)
  setOrigin(CENTER_X, CENTER_Y)
  target.addEventListener('pointerdown', onPointerDown, CAPTURE)
  target.addEventListener('keydown', onKeyDown, CAPTURE)
  return () => {
    target.removeEventListener('pointerdown', onPointerDown, CAPTURE)
    target.removeEventListener('keydown', onKeyDown, CAPTURE)
  }
}
