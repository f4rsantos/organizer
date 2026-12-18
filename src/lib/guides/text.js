const PATH_MARKER = /\[\[(.+?)\]\]/
const PATH_SEPARATOR = '>'

function pathSteps(marked) {
  return marked.split(PATH_SEPARATOR).map(step => step.trim())
}

export function splitGuideText(text) {
  return text
    .split(PATH_MARKER)
    .map((piece, index) => (index % 2 === 1 ? { path: pathSteps(piece) } : { text: piece }))
    .filter(piece => piece.path || piece.text)
}

export function plainGuideText(text) {
  return splitGuideText(text).map(piece => piece.path?.join(' ') ?? piece.text).join('')
}
