const STEP_ARROW = ' → '
const SENTENCE_GAP = /(?<=\.)\s+/

function asStep(text) {
  const trimmed = text.trim().replace(/\.$/, '')
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

export function instructionSteps(text) {
  const sentences = text.split(SENTENCE_GAP)
  return {
    steps: sentences.filter(s => s.includes(STEP_ARROW)).flatMap(s => s.split(STEP_ARROW).map(asStep)),
    notes: sentences.filter(s => !s.includes(STEP_ARROW)),
  }
}
