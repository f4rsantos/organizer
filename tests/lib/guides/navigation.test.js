import { describe, it, expect } from 'vitest'
import { filterGuideSections, adjacentGuides, flatGuideIds } from '../../../src/lib/guides/navigation'

const SECTIONS = [
  { id: 'core', entries: ['tasks', 'kanban'] },
  { id: 'sharing', entries: ['collab'] },
]
const ENTRIES = {
  tasks: { title: 'Tasks', summary: 'Everything due this week', body: ['Grouped by class.'] },
  kanban: { title: 'Kanban', summary: 'Drag work across columns', body: ['Checklists show on the card.'] },
  collab: { title: 'Collab', summary: 'Share with a team', body: ['Invites expire.'] },
}

describe('filterGuideSections', () => {
  it('keeps every section when the query is blank', () => {
    expect(filterGuideSections(SECTIONS, ENTRIES, '  ')).toEqual(SECTIONS)
  })

  it('matches title, summary and body case-insensitively and drops empty sections', () => {
    expect(filterGuideSections(SECTIONS, ENTRIES, 'CHECKLIST')).toEqual([{ id: 'core', entries: ['kanban'] }])
    expect(filterGuideSections(SECTIONS, ENTRIES, 'team')).toEqual([{ id: 'sharing', entries: ['collab'] }])
  })

  it('ignores entries the locale has no text for', () => {
    expect(filterGuideSections([{ id: 'x', entries: ['missing'] }], ENTRIES, 'a')).toEqual([])
  })
})

describe('adjacentGuides', () => {
  it('steps across section boundaries in reading order', () => {
    expect(flatGuideIds(SECTIONS)).toEqual(['tasks', 'kanban', 'collab'])
    expect(adjacentGuides(SECTIONS, 'kanban')).toEqual({ previous: 'tasks', next: 'collab' })
  })

  it('has no previous on the first guide and no next on the last', () => {
    expect(adjacentGuides(SECTIONS, 'tasks')).toEqual({ previous: null, next: 'kanban' })
    expect(adjacentGuides(SECTIONS, 'collab')).toEqual({ previous: 'kanban', next: null })
  })
})
