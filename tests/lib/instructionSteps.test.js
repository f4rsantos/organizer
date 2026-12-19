import { describe, it, expect } from 'vitest'
import { instructionSteps } from '../../src/lib/instructionSteps'

describe('instructionSteps', () => {
  it('turns an arrow chain into steps and keeps the rest as notes', () => {
    expect(instructionSteps('Go to Build → Firestore Database → keep the ID. Then open the Rules tab, and click Publish.')).toEqual({
      steps: ['Go to Build', 'Firestore Database', 'Keep the ID'],
      notes: ['Then open the Rules tab, and click Publish.'],
    })
  })

  it('does not break a web address into sentences', () => {
    expect(instructionSteps('Open console.firebase.google.com → Create a project.').steps)
      .toEqual(['Open console.firebase.google.com', 'Create a project'])
  })

  it('has no steps for plain prose', () => {
    expect(instructionSteps('Paste the snippet below. Both forms work.')).toEqual({
      steps: [],
      notes: ['Paste the snippet below.', 'Both forms work.'],
    })
  })
})
