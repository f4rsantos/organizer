import { describe, it, expect } from 'vitest'
import { initialsOf } from '../../src/lib/initials'

describe('initialsOf', () => {
  it('takes the first letter of the first two words', () => {
    expect(initialsOf('ana maria silva')).toBe('AM')
  })

  it('takes the first two letters of a single word', () => {
    expect(initialsOf('you')).toBe('YO')
  })

  it('returns an empty string for a missing name', () => {
    expect(initialsOf(undefined)).toBe('')
  })
})
