import { describe, it, expect } from 'vitest'
import { splitGuideText, plainGuideText } from '../../../src/lib/guides/text'
import { GUIDE_STRINGS } from '../../../src/lib/guides/index'

describe('splitGuideText', () => {
  it('pulls a settings path out of a sentence', () => {
    expect(splitGuideText('Change it in [[Settings > Focus > After break]], any time.')).toEqual([
      { text: 'Change it in ' },
      { path: ['Settings', 'Focus', 'After break'] },
      { text: ', any time.' },
    ])
  })

  it('leaves plain prose as one piece', () => {
    expect(splitGuideText('No path here.')).toEqual([{ text: 'No path here.' }])
  })
})

describe('plainGuideText', () => {
  it('drops the path markers so search and reading see words only', () => {
    expect(plainGuideText('See [[Settings > Apps]].')).toBe('See Settings Apps.')
  })
})

describe('guide paths', () => {
  it('are closed and never empty in every locale', () => {
    const broken = Object.entries(GUIDE_STRINGS).flatMap(([name, strings]) =>
      Object.values(strings.entries).flatMap(entry => entry.body)
        .filter(text => /\[\[|\]\]/.test(plainGuideText(text)) || splitGuideText(text).some(part => part.path?.some(step => !step)))
        .map(text => `${name}: ${text.slice(0, 60)}`))
    expect(broken).toEqual([])
  })
})
