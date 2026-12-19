export function revealCircle({ left, top, width, height }, viewport) {
  const x = left + width / 2
  const y = top + height / 2
  const radius = Math.hypot(Math.max(x, viewport.width - x), Math.max(y, viewport.height - y))
  return { x, y, radius }
}

export function isDarkTheme(theme, systemPrefersDark) {
  return theme === 'system' ? systemPrefersDark : theme === 'dark'
}

let revealCount = 0

export async function playThemeReveal({ root, circle, morph, update }) {
  revealCount += 1
  const reveal = String(revealCount)
  root.style.setProperty('--reveal-x', `${circle.x}px`)
  root.style.setProperty('--reveal-y', `${circle.y}px`)
  root.style.setProperty('--reveal-radius', `${circle.radius}px`)
  root.dataset.themeReveal = reveal
  await morph(update)?.finished
  if (root.dataset.themeReveal === reveal) delete root.dataset.themeReveal
}
