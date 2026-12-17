const SINGLE_WORD_LENGTH = 2

export function initialsOf(name) {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase()
  return (words[0] ?? '').slice(0, SINGLE_WORD_LENGTH).toUpperCase()
}
